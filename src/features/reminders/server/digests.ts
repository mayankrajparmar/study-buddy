import "server-only";
import { and, eq, exists, gte, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { composeMessage } from "@/features/messages/compose";
import type { MessageKind } from "@/features/messages/types";
import { deliverNotification, lastNotificationBody } from "@/features/notifications/server/push";
import { dayCounts, HISTORY_DAYS } from "@/features/progress/server/queries";
import { computeStreak } from "@/features/progress/stats";
import { rowToSettings } from "@/features/settings/server/queries";
import type { Settings } from "@/features/settings/types";
import { toReminderSettings } from "@/features/tasks/server/schedule";
import { db, schema } from "@/lib/db/client";
import { addDays, todayIn } from "@/lib/time";
import { digestDue, toneLevel } from "../rules";

const { tasks, subjects, userSettings } = schema;

type Digest = "briefing" | "checkin";

const LAST_SENT = {
  briefing: userSettings.lastBriefingOn,
  checkin: userSettings.lastCheckinOn,
} as const;

/**
 * Mark the digest as sent for today before sending, so two overlapping cron
 * runs can't both send it. Returns false if another run got there first.
 */
async function claimDigest(userId: string, digest: Digest, today: string): Promise<boolean> {
  const column = LAST_SENT[digest];
  const rows = await db()
    .update(userSettings)
    .set(digest === "briefing" ? { lastBriefingOn: today } : { lastCheckinOn: today })
    .where(and(eq(userSettings.userId, userId), or(isNull(column), lt(column, today))))
    .returning({ userId: userSettings.userId });
  return rows.length > 0;
}

async function openTasksOn(userId: string, date: string) {
  return db()
    .select({ title: tasks.title, subject: subjects.name })
    .from(tasks)
    .leftJoin(subjects, eq(subjects.id, tasks.subjectId))
    .where(
      and(
        eq(tasks.userId, userId),
        eq(tasks.date, date),
        inArray(tasks.status, ["upcoming", "reminding"]),
      ),
    )
    .orderBy(sql`${tasks.startTime} nulls last`, tasks.createdAt);
}

async function unresolvedMissedCount(userId: string, today: string): Promise<number> {
  const [row] = await db()
    .select({ n: sql<number>`count(*)::int` })
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, userId),
        eq(tasks.status, "missed"),
        isNull(tasks.resolvedAt),
        gte(tasks.date, addDays(today, -7)),
      ),
    );
  return row?.n ?? 0;
}

async function firstNameOf(userId: string): Promise<string> {
  const [row] = await db()
    .select({ name: schema.user.name })
    .from(schema.user)
    .where(eq(schema.user.id, userId))
    .limit(1);
  return row?.name.split(/\s+/)[0] || "there";
}

/** Build and send one user's briefing or check-in. Returns false when there was nothing to say. */
async function sendDigest(
  userId: string,
  settings: Settings,
  digest: Digest,
  now: Date,
): Promise<boolean> {
  const today = todayIn(settings.timezone, now);
  const from = addDays(today, -HISTORY_DAYS);
  const [open, days] = await Promise.all([
    openTasksOn(userId, today),
    dayCounts(userId, from, today),
  ]);
  const todayCounts = days.get(today) ?? { total: 0, done: 0, unexplainedMissed: 0 };
  const streak = computeStreak(days, today, from).current;

  let kind: MessageKind;
  let url: string;
  let tone: number;
  let missedYesterday = 0;

  if (digest === "briefing") {
    // Missed without a reason; "Can't today" doesn't count against them.
    missedYesterday = days.get(addDays(today, -1))?.unexplainedMissed ?? 0;
    const unresolved = await unresolvedMissedCount(userId, today);
    kind = open.length > 0 ? "briefing" : "briefing_empty";
    url = unresolved > 0 ? "/today?review=missed" : open.length > 0 ? "/today" : "/plan";
    tone = toneLevel(1, settings.intensity);
  } else {
    // Nothing was planned today: no report card to give.
    if (todayCounts.total === 0) return false;
    kind = "checkin";
    url = "/plan";
    tone = toneLevel(todayCounts.done < todayCounts.total ? 2 : 1, settings.intensity);
  }

  const message = await composeMessage(
    {
      persona: settings.persona,
      language: settings.language,
      intensity: settings.intensity,
      kind,
      tone,
      firstName: await firstNameOf(userId),
      tasks: open.map((t) => ({ title: t.title, subject: t.subject })),
      recentSkips: 0,
      day: {
        done: todayCounts.done,
        total: todayCounts.total,
        missedYesterday,
        streak,
      },
    },
    { avoidBody: await lastNotificationBody(userId) },
  );

  await deliverNotification({
    userId,
    taskIds: [],
    kind,
    level: tone,
    message,
    url,
    tag: `${digest}-${today}`,
  });
  return true;
}

export type DigestSummary = { briefings: number; checkins: number; errors: number };

/**
 * Send each user's morning briefing and evening check-in once a day at their
 * chosen times. Only users who finished onboarding and have a device get one.
 */
export async function runDigests(now: Date, deadline: number): Promise<DigestSummary> {
  const summary: DigestSummary = { briefings: 0, checkins: 0, errors: 0 };
  const rows = await db()
    .select()
    .from(userSettings)
    .where(
      and(
        isNotNull(userSettings.onboardedAt),
        or(isNotNull(userSettings.briefingTime), isNotNull(userSettings.checkinTime)),
        exists(
          db()
            .select({ one: sql`1` })
            .from(schema.pushSubscriptions)
            .where(eq(schema.pushSubscriptions.userId, userSettings.userId)),
        ),
      ),
    );

  for (const row of rows) {
    if (Date.now() > deadline) break;
    const settings = rowToSettings(row);
    const rs = toReminderSettings(settings);
    const today = todayIn(settings.timezone, now);

    const due: Digest[] = [];
    if (digestDue(now, rs, settings.briefingTime, row.lastBriefingOn)) due.push("briefing");
    if (digestDue(now, rs, settings.checkinTime, row.lastCheckinOn)) due.push("checkin");

    for (const digest of due) {
      try {
        if (!(await claimDigest(row.userId, digest, today))) continue;
        if (await sendDigest(row.userId, settings, digest, now)) {
          if (digest === "briefing") summary.briefings++;
          else summary.checkins++;
        }
      } catch (error) {
        summary.errors++;
        console.error(`[digest] ${digest} for user ${row.userId} failed`, error);
      }
    }
  }
  return summary;
}
