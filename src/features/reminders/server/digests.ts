import "server-only";
import { firstNameOf } from "@/features/auth/server/users";
import { and, eq, exists, gte, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { composeMessage } from "@/features/messages/compose";
import { renderTemplate } from "@/features/messages/render";
import { REPORT_WEEKDAY } from "@/features/reports/week";
import { createWeeklyReport } from "@/features/reports/server/service";
import { dueTopics } from "@/features/revision/server/service";
import type { MessageKind } from "@/features/messages/types";
import { deliverNotification, lastNotificationBody } from "@/features/notifications/server/push";
import { dayCounts, HISTORY_DAYS } from "@/features/progress/server/queries";
import { computeStreak } from "@/features/progress/stats";
import { rowToSettings } from "@/features/settings/server/queries";
import { DEFAULT_REPORT_TIME, type Settings } from "@/features/settings/types";
import { toReminderSettings } from "@/features/tasks/server/schedule";
import { db, schema } from "@/lib/db/client";
import { addDays, isoWeekdayOf, todayIn } from "@/lib/time";
import { digestDue, toneLevel } from "../rules";

const { tasks, subjects, userSettings } = schema;

type Digest = "briefing" | "checkin" | "report";

const LAST_SENT = {
  briefing: userSettings.lastBriefingOn,
  checkin: userSettings.lastCheckinOn,
  report: userSettings.lastReportOn,
} as const;

const LAST_SENT_FIELD = {
  briefing: "lastBriefingOn",
  checkin: "lastCheckinOn",
  report: "lastReportOn",
} as const;

/** Room for a briefing plus the revision line on one notification. */
const BRIEFING_WITH_REVISION_MAX = 230;

/**
 * Mark the digest as sent for today before sending, so two overlapping cron
 * runs can't both send it. Returns false if another run got there first.
 */
async function claimDigest(userId: string, digest: Digest, today: string): Promise<boolean> {
  const column = LAST_SENT[digest];
  const rows = await db()
    .update(userSettings)
    .set({ [LAST_SENT_FIELD[digest]]: today })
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

  const name = await firstNameOf(userId);
  const message = await composeMessage(
    {
      persona: settings.persona,
      language: settings.language,
      intensity: settings.intensity,
      kind,
      tone,
      firstName: name,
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

  // Topics due for revision ride along on the morning briefing as one extra line.
  if (digest === "briefing") {
    const topics = await dueTopics(userId, today);
    if (topics.length > 0) {
      const line = renderTemplate({
        persona: settings.persona,
        language: settings.language,
        intensity: settings.intensity,
        kind: "revision",
        tone: 1,
        firstName: name,
        tasks: topics.map((t) => ({ title: t.topic, subject: t.subject })),
        recentSkips: 0,
      });
      const body = `${message.body} ${line.body}`;
      message.body =
        body.length <= BRIEFING_WITH_REVISION_MAX
          ? body
          : `${body.slice(0, BRIEFING_WITH_REVISION_MAX - 1).trimEnd()}…`;
    }
  }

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

/** The Sunday report card: stats for the week, a persona message, kept for the Reports page. */
async function sendReport(userId: string, settings: Settings, now: Date): Promise<boolean> {
  const today = todayIn(settings.timezone, now);
  const { stats, message } = await createWeeklyReport(
    userId,
    settings,
    await firstNameOf(userId),
    today,
    now,
  );
  await deliverNotification({
    userId,
    taskIds: [],
    kind: "report",
    level: 1,
    message,
    url: "/reports",
    tag: `report-${stats.weekStart}`,
  });
  return true;
}

export type DigestSummary = {
  briefings: number;
  checkins: number;
  reports: number;
  errors: number;
};

/**
 * Send each user's morning briefing and evening check-in once a day at their
 * chosen times. Only users who finished onboarding and have a device get one.
 */
export async function runDigests(now: Date, deadline: number): Promise<DigestSummary> {
  const summary: DigestSummary = { briefings: 0, checkins: 0, reports: 0, errors: 0 };
  const rows = await db()
    .select()
    .from(userSettings)
    .where(
      and(
        isNotNull(userSettings.onboardedAt),
        or(
          isNotNull(userSettings.briefingTime),
          isNotNull(userSettings.checkinTime),
          eq(userSettings.weeklyReport, true),
        ),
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
    // On Sunday the report card takes the check-in's place (and its time).
    const reportDay = settings.weeklyReport && isoWeekdayOf(today) === REPORT_WEEKDAY;
    if (reportDay) {
      const at = settings.checkinTime ?? DEFAULT_REPORT_TIME;
      if (digestDue(now, rs, at, row.lastReportOn)) due.push("report");
    } else if (digestDue(now, rs, settings.checkinTime, row.lastCheckinOn)) {
      due.push("checkin");
    }

    for (const digest of due) {
      try {
        if (!(await claimDigest(row.userId, digest, today))) continue;
        if (digest === "report") {
          if (await sendReport(row.userId, settings, now)) summary.reports++;
        } else if (await sendDigest(row.userId, settings, digest, now)) {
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
