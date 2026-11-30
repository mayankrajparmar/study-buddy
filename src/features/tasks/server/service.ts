import "server-only";
import { and, eq, gte, inArray, isNull, lte, ne, or, sql } from "drizzle-orm";
import { snoozeUntil } from "@/features/reminders/rules";
import { getSettings } from "@/features/settings/server/queries";
import type { Settings } from "@/features/settings/types";
import { db, schema } from "@/lib/db/client";
import { addDays, isoWeekdayOf, todayIn } from "@/lib/time";
import { datesToMaterialize } from "../recurrence";
import type { TaskAction } from "../types";
import type { TaskInput } from "../validation";
import { freshSchedule, rescheduleActive, timingOf, toReminderSettings } from "./schedule";
import { ensureSubjectId } from "./subjects";

type RuleRow = typeof schema.recurrenceRules.$inferSelect;
type TaskRow = typeof schema.tasks.$inferSelect;

const ACTIVE = ["upcoming", "reminding"] as const;

export class TaskNotFoundError extends Error {
  constructor() {
    super("Task not found");
  }
}

async function getOwnedTask(userId: string, taskId: string): Promise<TaskRow> {
  const [task] = await db()
    .select()
    .from(schema.tasks)
    .where(and(eq(schema.tasks.id, taskId), eq(schema.tasks.userId, userId)))
    .limit(1);
  if (!task) throw new TaskNotFoundError();
  return task;
}

function ruleDays(input: TaskInput): number[] {
  if (input.repeat === "weekdays") return [...new Set(input.daysOfWeek)].sort();
  if (input.repeat === "weekly") return [isoWeekdayOf(input.date)];
  return [];
}

/** Create task rows for a repeating rule up to the materialization horizon. */
export async function materializeRule(
  rule: RuleRow,
  settings: Settings,
  now: Date,
): Promise<number> {
  const today = todayIn(settings.timezone, now);
  const { dates, horizon } = datesToMaterialize(rule, today);
  let created = 0;
  if (dates.length > 0) {
    const rows = dates.map((date) => {
      const timing = { date, startTime: rule.startTime, intervalHours: rule.intervalHours };
      return {
        userId: rule.userId,
        recurrenceRuleId: rule.id,
        subjectId: rule.subjectId,
        title: rule.title,
        notes: rule.notes,
        date,
        startTime: rule.startTime,
        durationMinutes: rule.durationMinutes,
        intervalHours: rule.intervalHours,
        ...freshSchedule(timingOf(timing), settings, now),
      };
    });
    const inserted = await db()
      .insert(schema.tasks)
      .values(rows)
      .onConflictDoNothing()
      .returning({ id: schema.tasks.id });
    created = inserted.length;
  }
  if (rule.materializedUntil === null || rule.materializedUntil < horizon) {
    await db()
      .update(schema.recurrenceRules)
      .set({ materializedUntil: horizon })
      .where(eq(schema.recurrenceRules.id, rule.id));
  }
  return created;
}

/** Called by the dispatcher: keep every active rule materialized ahead. */
export async function materializeDueRules(now: Date, limit = 50): Promise<number> {
  const rules = await db()
    .select()
    .from(schema.recurrenceRules)
    .where(
      or(
        isNull(schema.recurrenceRules.materializedUntil),
        // Cheap pre-filter; the exact horizon depends on each user's time zone.
        lte(schema.recurrenceRules.materializedUntil, sql`(now() + interval '12 days')::date`),
      ),
    )
    .limit(limit);

  const settingsByUser = new Map<string, Settings>();
  let created = 0;
  for (const rule of rules) {
    if (rule.endsOn && rule.materializedUntil && rule.materializedUntil >= rule.endsOn) continue;
    let settings = settingsByUser.get(rule.userId);
    if (!settings) {
      settings = await getSettings(rule.userId);
      settingsByUser.set(rule.userId, settings);
    }
    created += await materializeRule(rule, settings, now);
  }
  return created;
}

export async function createTask(
  userId: string,
  input: TaskInput,
  now = new Date(),
): Promise<void> {
  const settings = await getSettings(userId);
  const subjectId = await ensureSubjectId(userId, input.subject);

  if (input.repeat !== "none") {
    const [rule] = await db()
      .insert(schema.recurrenceRules)
      .values({
        userId,
        title: input.title,
        notes: input.notes,
        subjectId,
        startTime: input.startTime,
        durationMinutes: input.durationMinutes,
        intervalHours: input.intervalHours,
        pattern: input.repeat,
        daysOfWeek: ruleDays(input),
        startsOn: input.date,
      })
      .returning();
    await materializeRule(rule, settings, now);
    return;
  }

  await db()
    .insert(schema.tasks)
    .values({
      userId,
      subjectId,
      title: input.title,
      notes: input.notes,
      date: input.date,
      startTime: input.startTime,
      durationMinutes: input.durationMinutes,
      intervalHours: input.intervalHours,
      ...freshSchedule(timingOf(input), settings, now),
    });
}

/** Remove a rule's not-yet-started occurrences from a date onward (except one task). */
async function deleteFutureOccurrences(ruleId: string, fromDate: string, exceptTaskId?: string) {
  await db()
    .delete(schema.tasks)
    .where(
      and(
        eq(schema.tasks.recurrenceRuleId, ruleId),
        gte(schema.tasks.date, fromDate),
        eq(schema.tasks.status, "upcoming"),
        eq(schema.tasks.remindersSent, 0),
        exceptTaskId ? ne(schema.tasks.id, exceptTaskId) : undefined,
      ),
    );
}

export async function updateTask(
  userId: string,
  taskId: string,
  input: TaskInput,
  now = new Date(),
): Promise<void> {
  const task = await getOwnedTask(userId, taskId);
  const settings = await getSettings(userId);
  const subjectId = await ensureSubjectId(userId, input.subject);

  const timingChanged =
    task.date !== input.date ||
    (task.startTime?.slice(0, 5) ?? null) !== input.startTime ||
    task.intervalHours !== input.intervalHours;
  const isActive = (ACTIVE as readonly string[]).includes(task.status);

  await db()
    .update(schema.tasks)
    .set({
      title: input.title,
      notes: input.notes,
      subjectId,
      date: input.date,
      startTime: input.startTime,
      durationMinutes: input.durationMinutes,
      intervalHours: input.intervalHours,
      ...(isActive && timingChanged ? freshSchedule(timingOf(input), settings, now) : {}),
    })
    .where(eq(schema.tasks.id, task.id));

  // Repeating tasks: change the series from this date on.
  if (task.recurrenceRuleId && input.applyToFuture) {
    if (input.repeat === "none") {
      await db()
        .update(schema.recurrenceRules)
        .set({ endsOn: input.date })
        .where(eq(schema.recurrenceRules.id, task.recurrenceRuleId));
      await deleteFutureOccurrences(task.recurrenceRuleId, addDays(input.date, 1));
      return;
    }
    const [rule] = await db()
      .update(schema.recurrenceRules)
      .set({
        title: input.title,
        notes: input.notes,
        subjectId,
        startTime: input.startTime,
        durationMinutes: input.durationMinutes,
        intervalHours: input.intervalHours,
        pattern: input.repeat,
        daysOfWeek: ruleDays(input),
        startsOn: input.date,
        endsOn: null,
        materializedUntil: input.date,
      })
      .where(eq(schema.recurrenceRules.id, task.recurrenceRuleId))
      .returning();
    await deleteFutureOccurrences(rule.id, addDays(input.date, 1));
    await materializeRule(rule, settings, now);
    return;
  }

  // A one-off task that should start repeating.
  if (!task.recurrenceRuleId && input.repeat !== "none") {
    const [rule] = await db()
      .insert(schema.recurrenceRules)
      .values({
        userId,
        title: input.title,
        notes: input.notes,
        subjectId,
        startTime: input.startTime,
        durationMinutes: input.durationMinutes,
        intervalHours: input.intervalHours,
        pattern: input.repeat,
        daysOfWeek: ruleDays(input),
        startsOn: input.date,
        materializedUntil: input.date,
      })
      .returning();
    await db()
      .update(schema.tasks)
      .set({ recurrenceRuleId: rule.id })
      .where(eq(schema.tasks.id, task.id));
    await materializeRule(rule, settings, now);
  }
}

export async function deleteTask(
  userId: string,
  taskId: string,
  applyToFuture: boolean,
): Promise<void> {
  const task = await getOwnedTask(userId, taskId);
  if (task.recurrenceRuleId && applyToFuture) {
    await db()
      .update(schema.recurrenceRules)
      .set({ endsOn: addDays(task.date, -1) })
      .where(eq(schema.recurrenceRules.id, task.recurrenceRuleId));
    await deleteFutureOccurrences(task.recurrenceRuleId, task.date, task.id);
  }
  await db().delete(schema.tasks).where(eq(schema.tasks.id, task.id));
}

/** Delete every task on one local date (occurrences only; repeating rules stay). */
export async function deleteTasksOnDate(userId: string, date: string): Promise<number> {
  const rows = await db()
    .delete(schema.tasks)
    .where(and(eq(schema.tasks.userId, userId), eq(schema.tasks.date, date)))
    .returning({ id: schema.tasks.id });
  return rows.length;
}

/**
 * Done, Snooze, Can't today (skip) or Reopen, for one or more tasks.
 * Returns how many tasks changed.
 */
export async function applyTaskAction(
  userId: string,
  taskIds: string[],
  action: TaskAction,
  now = new Date(),
): Promise<number> {
  if (taskIds.length === 0) return 0;
  const owned = and(eq(schema.tasks.userId, userId), inArray(schema.tasks.id, taskIds));
  const clear = { nextReminderAt: null, claimedAt: null };

  if (action === "done") {
    const rows = await db()
      .update(schema.tasks)
      .set({ status: "done", completedAt: now, ...clear })
      .where(and(owned, ne(schema.tasks.status, "done")))
      .returning({ id: schema.tasks.id });
    return rows.length;
  }

  if (action === "skip") {
    const rows = await db()
      .update(schema.tasks)
      .set({ status: "skipped", missReason: "cant_today", ...clear })
      .where(and(owned, inArray(schema.tasks.status, [...ACTIVE])))
      .returning({ id: schema.tasks.id });
    return rows.length;
  }

  const settings = await getSettings(userId);
  const tasks = await db().select().from(schema.tasks).where(owned);
  let changed = 0;

  for (const task of tasks) {
    if (action === "snooze") {
      if (!(ACTIVE as readonly string[]).includes(task.status)) continue;
      const next = snoozeUntil(now, timingOf(task), toReminderSettings(settings));
      await db()
        .update(schema.tasks)
        .set({ nextReminderAt: next, claimedAt: null })
        .where(eq(schema.tasks.id, task.id));
      changed++;
    } else if (action === "reopen") {
      if ((ACTIVE as readonly string[]).includes(task.status)) continue;
      const schedule = freshSchedule(timingOf(task), settings, now);
      await db()
        .update(schema.tasks)
        .set({
          status: task.remindersSent > 0 ? "reminding" : "upcoming",
          completedAt: null,
          missReason: null,
          ...schedule,
        })
        .where(eq(schema.tasks.id, task.id));
      changed++;
    }
  }
  return changed;
}

/** Copy unfinished one-off tasks from one day to another (e.g. today → tomorrow). */
export async function copyUnfinished(
  userId: string,
  fromDate: string,
  toDate: string,
  now = new Date(),
): Promise<number> {
  const settings = await getSettings(userId);
  const source = await db()
    .select()
    .from(schema.tasks)
    .where(
      and(
        eq(schema.tasks.userId, userId),
        eq(schema.tasks.date, fromDate),
        isNull(schema.tasks.recurrenceRuleId),
        ne(schema.tasks.status, "done"),
      ),
    );
  if (source.length === 0) return 0;

  await db()
    .insert(schema.tasks)
    .values(
      source.map((t) => ({
        userId,
        subjectId: t.subjectId,
        title: t.title,
        notes: t.notes,
        date: toDate,
        startTime: t.startTime,
        durationMinutes: t.durationMinutes,
        intervalHours: t.intervalHours,
        ...freshSchedule(timingOf({ ...t, date: toDate }), settings, now),
      })),
    );
  return source.length;
}

/** After quiet hours, interval or time zone change: recompute today's and future active tasks. */
export async function rescheduleUserTasks(userId: string, now = new Date()): Promise<void> {
  const settings = await getSettings(userId);
  const today = todayIn(settings.timezone, now);
  const tasks = await db()
    .select()
    .from(schema.tasks)
    .where(
      and(
        eq(schema.tasks.userId, userId),
        gte(schema.tasks.date, today),
        inArray(schema.tasks.status, [...ACTIVE]),
      ),
    );
  for (const task of tasks) {
    const schedule = rescheduleActive({ ...task, ...timingOf(task) }, settings, now);
    await db().update(schema.tasks).set(schedule).where(eq(schema.tasks.id, task.id));
  }
}
