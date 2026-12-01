import "server-only";
import { firstNameOf } from "@/features/auth/server/users";
import { and, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { composeMessage } from "@/features/messages/compose";
import type { MessageKind } from "@/features/messages/types";
import {
  countRemindersSince,
  deliverNotification,
  lastNotificationBody,
} from "@/features/notifications/server/push";
import { getSettings } from "@/features/settings/server/queries";
import type { Settings } from "@/features/settings/types";
import { timingOf, toReminderSettings } from "@/features/tasks/server/schedule";
import { materializeDueRules } from "@/features/tasks/server/service";
import { db, schema } from "@/lib/db/client";
import { addDays, todayIn, zonedToUtc } from "@/lib/time";
import { sendFocusUpdates } from "@/features/focus/server/notify";
import { runDigests } from "./digests";
import {
  capBlocks,
  isInQuietHours,
  kindForTone,
  levelForSend,
  moveOutOfQuietHours,
  nextReminderAfter,
  toneLevel,
} from "../rules";

const { tasks, subjects, focusSessions } = schema;

/** Stop starting new users when a run gets close to the cron timeout. */
const TIME_BUDGET_MS = 20_000;
/** A claim older than this belongs to a crashed run and can be taken over. */
const STALE_CLAIM = sql`interval '5 minutes'`;
const BATCH_SIZE = 200;

export type DispatchSummary = {
  missed: number;
  materialized: number;
  claimed: number;
  notificationsSent: number;
  devicesReached: number;
  deferred: number;
  focusUpdates: number;
  briefings: number;
  checkins: number;
  reports: number;
  errors: number;
  durationMs: number;
};

type ClaimedTask = typeof tasks.$inferSelect & { subject: string | null };

/** Unfinished tasks whose day has ended become missed. */
async function sweepEndOfDay(now: Date): Promise<number> {
  const rows = await db()
    .update(tasks)
    .set({ status: "missed", nextReminderAt: null, claimedAt: null })
    .where(and(inArray(tasks.status, ["upcoming", "reminding"]), lte(tasks.dayEndsAt, now)))
    .returning({ id: tasks.id });
  return rows.length;
}

/** Atomically claim due tasks so overlapping runs never send twice. */
async function claimDueTasks(now: Date): Promise<ClaimedTask[]> {
  const at = now.toISOString();
  const claimed = await db().execute<{ id: string }>(sql`
    update ${tasks} set claimed_at = ${at}::timestamptz
    where id in (
      select id from ${tasks}
      where status in ('upcoming', 'reminding')
        and next_reminder_at <= ${at}::timestamptz
        and (claimed_at is null or claimed_at < ${at}::timestamptz - ${STALE_CLAIM})
        -- Reminders wait while a focus block (or the break after it) is running.
        and not exists (
          select 1 from ${focusSessions} f
          where f.task_id = ${tasks}.id
            and coalesce(f.ended_at, f.started_at + f.planned_minutes * interval '1 minute')
                + f.break_minutes * interval '1 minute' > ${at}::timestamptz
        )
      order by next_reminder_at
      limit ${BATCH_SIZE}
      for update skip locked
    )
    returning id
  `);
  const ids = claimed.rows.map((r) => r.id);
  if (ids.length === 0) return [];

  const rows = await db()
    .select({ task: tasks, subject: subjects.name })
    .from(tasks)
    .leftJoin(subjects, eq(subjects.id, tasks.subjectId))
    .where(inArray(tasks.id, ids));
  return rows.map((r) => ({ ...r.task, subject: r.subject }));
}

async function release(taskIds: string[]) {
  if (taskIds.length === 0) return;
  await db().update(tasks).set({ claimedAt: null }).where(inArray(tasks.id, taskIds));
}

/** Skips and misses of the same task (same series, or same title) in the last 7 days. */
async function recentSkips(userId: string, task: ClaimedTask, today: string): Promise<number> {
  const sameTask = task.recurrenceRuleId
    ? eq(tasks.recurrenceRuleId, task.recurrenceRuleId)
    : sql`lower(${tasks.title}) = lower(${task.title})`;
  const [row] = await db()
    .select({ n: sql<number>`count(*)::int` })
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, userId),
        sameTask,
        inArray(tasks.status, ["skipped", "missed"]),
        gte(tasks.date, addDays(today, -7)),
      ),
    );
  return row?.n ?? 0;
}

/** Send (or defer) the reminders for one user's claimed tasks. */
async function dispatchForUser(userId: string, due: ClaimedTask[], now: Date) {
  const settings: Settings = await getSettings(userId);
  const rs = toReminderSettings(settings);

  // Inside quiet hours (e.g. the time zone changed): push everything to the end of them.
  if (isInQuietHours(now, rs)) {
    const resume = moveOutOfQuietHours(now, rs);
    for (const task of due) {
      const next = resume < task.dayEndsAt ? resume : null;
      await db()
        .update(tasks)
        .set({ nextReminderAt: next, claimedAt: null })
        .where(eq(tasks.id, task.id));
    }
    return { sent: false, devices: 0, deferred: due.length };
  }

  const today = todayIn(settings.timezone, now);
  const sentToday = settings.dailyCap
    ? await countRemindersSince(userId, zonedToUtc(today, "00:00", settings.timezone))
    : 0;

  const blocked = due.filter((t) => capBlocks(settings.dailyCap, sentToday, t.remindersSent));
  const sendable = due.filter((t) => !blocked.includes(t));

  // Over the cap: no message, but keep the repeat schedule moving.
  for (const task of blocked) {
    await db()
      .update(tasks)
      .set({ nextReminderAt: nextReminderAfter(now, timingOf(task), rs), claimedAt: null })
      .where(eq(tasks.id, task.id));
  }
  if (sendable.length === 0) return { sent: false, devices: 0, deferred: blocked.length };

  const levels = new Map(sendable.map((t) => [t.id, levelForSend(t.remindersSent)]));
  const topLevel = Math.max(...levels.values());
  const tone = toneLevel(topLevel, settings.intensity);
  const kind: MessageKind = sendable.length > 1 ? "grouped" : kindForTone(tone);

  const message = await composeMessage(
    {
      persona: settings.persona,
      language: settings.language,
      intensity: settings.intensity,
      kind,
      tone,
      firstName: await firstNameOf(userId),
      tasks: sendable.map((t) => ({ title: t.title, subject: t.subject })),
      recentSkips: sendable.length === 1 ? await recentSkips(userId, sendable[0], today) : 0,
    },
    { avoidBody: await lastNotificationBody(userId) },
  );

  const { delivered } = await deliverNotification({
    userId,
    taskIds: sendable.map((t) => t.id),
    kind,
    level: topLevel,
    message,
  });

  for (const task of sendable) {
    await db()
      .update(tasks)
      .set({
        status: "reminding",
        remindersSent: task.remindersSent + 1,
        reminderLevel: levels.get(task.id)!,
        lastRemindedAt: now,
        nextReminderAt: nextReminderAfter(now, timingOf(task), rs),
        claimedAt: null,
      })
      .where(eq(tasks.id, task.id));
  }
  return { sent: true, devices: delivered, deferred: blocked.length };
}

/**
 * One dispatcher run: end-of-day sweep, keep repeating tasks materialized,
 * then claim due tasks and send one notification per user.
 */
export async function runDispatch(now = new Date()): Promise<DispatchSummary> {
  const started = Date.now();
  const summary: DispatchSummary = {
    missed: 0,
    materialized: 0,
    claimed: 0,
    notificationsSent: 0,
    devicesReached: 0,
    deferred: 0,
    focusUpdates: 0,
    briefings: 0,
    checkins: 0,
    reports: 0,
    errors: 0,
    durationMs: 0,
  };

  summary.focusUpdates = await sendFocusUpdates(now);
  summary.missed = await sweepEndOfDay(now);
  summary.materialized = await materializeDueRules(now);

  const due = await claimDueTasks(now);
  summary.claimed = due.length;

  const byUser = new Map<string, ClaimedTask[]>();
  for (const task of due) byUser.set(task.userId, [...(byUser.get(task.userId) ?? []), task]);

  for (const [userId, userTasks] of byUser) {
    if (Date.now() - started > TIME_BUDGET_MS) {
      // Out of time: hand these back for the next run.
      await release(userTasks.map((t) => t.id));
      continue;
    }
    try {
      const result = await dispatchForUser(userId, userTasks, now);
      if (result.sent) summary.notificationsSent++;
      summary.devicesReached += result.devices;
      summary.deferred += result.deferred;
    } catch (error) {
      summary.errors++;
      console.error(`[dispatch] user ${userId} failed`, error);
      await release(userTasks.map((t) => t.id));
    }
  }

  // Once-a-day messages go last: task reminders matter more if time runs short.
  const digests = await runDigests(now, started + TIME_BUDGET_MS);
  summary.briefings = digests.briefings;
  summary.checkins = digests.checkins;
  summary.reports = digests.reports;
  summary.errors += digests.errors;

  summary.durationMs = Date.now() - started;
  return summary;
}
