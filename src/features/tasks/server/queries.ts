import "server-only";
import { and, asc, between, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db/client";
import { toHHmm } from "@/lib/time";
import type { TaskView } from "../types";

const { tasks, subjects, recurrenceRules } = schema;

/** Tasks for one local date, in time order (untimed tasks last). */
export async function listTasksForDate(userId: string, date: string): Promise<TaskView[]> {
  const rows = await db()
    .select({
      task: tasks,
      subject: subjects.name,
      inRevision: sql<boolean>`exists (select 1 from ${schema.revisionItems} r where r.source_task_id = ${tasks.id})`,
      rule: {
        id: recurrenceRules.id,
        pattern: recurrenceRules.pattern,
        daysOfWeek: recurrenceRules.daysOfWeek,
      },
    })
    .from(tasks)
    .leftJoin(subjects, eq(subjects.id, tasks.subjectId))
    .leftJoin(recurrenceRules, eq(recurrenceRules.id, tasks.recurrenceRuleId))
    .where(and(eq(tasks.userId, userId), eq(tasks.date, date)))
    .orderBy(sql`${tasks.startTime} asc nulls last`, asc(tasks.createdAt));

  return rows.map(({ task, subject, rule, inRevision }) => ({
    id: task.id,
    title: task.title,
    notes: task.notes,
    subject,
    date: task.date,
    startTime: task.startTime ? toHHmm(task.startTime) : null,
    durationMinutes: task.durationMinutes,
    intervalHours: task.intervalHours,
    status: task.status,
    reminderLevel: task.reminderLevel,
    remindersSent: task.remindersSent,
    nextReminderAt: task.nextReminderAt?.toISOString() ?? null,
    recurrence: rule?.id
      ? { id: rule.id, pattern: rule.pattern, daysOfWeek: rule.daysOfWeek }
      : null,
    inRevision,
  }));
}

/** Per-day counts for the Plan week strip. */
export async function countTasksByDate(userId: string, from: string, to: string) {
  const rows = await db()
    .select({
      date: tasks.date,
      total: sql<number>`count(*)::int`,
      done: sql<number>`count(*) filter (where ${tasks.status} = 'done')::int`,
    })
    .from(tasks)
    .where(and(eq(tasks.userId, userId), between(tasks.date, from, to)))
    .groupBy(tasks.date);
  return new Map(rows.map((r) => [r.date, { total: r.total, done: r.done }]));
}
