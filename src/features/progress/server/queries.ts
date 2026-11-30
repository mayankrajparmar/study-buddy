import "server-only";
import { and, between, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db/client";
import { addDays } from "@/lib/time";
import type { DayMap } from "../stats";

const { tasks, subjects } = schema;

/** How far back streaks look. Long enough for any realistic streak to show its start. */
export const HISTORY_DAYS = 180;

/** Planned, done and unexplained-missed counts per local date. */
export async function dayCounts(userId: string, from: string, to: string): Promise<DayMap> {
  const rows = await db()
    .select({
      date: tasks.date,
      total: sql<number>`count(*)::int`,
      done: sql<number>`count(*) filter (where ${tasks.status} = 'done')::int`,
      unexplainedMissed: sql<number>`count(*) filter (where ${tasks.status} = 'missed' and ${tasks.missReason} is null)::int`,
    })
    .from(tasks)
    .where(and(eq(tasks.userId, userId), between(tasks.date, from, to)))
    .groupBy(tasks.date);
  return new Map(
    rows.map((r) => [
      r.date,
      { total: r.total, done: r.done, unexplainedMissed: r.unexplainedMissed },
    ]),
  );
}

/** Missed tasks per subject over the last `days` days, most first. */
export async function missesBySubject(userId: string, today: string, days = 30) {
  const rows = await db()
    .select({
      subject: sql<string>`coalesce(${subjects.name}, 'No subject')`,
      missed: sql<number>`count(*)::int`,
    })
    .from(tasks)
    .leftJoin(subjects, eq(subjects.id, tasks.subjectId))
    .where(
      and(
        eq(tasks.userId, userId),
        eq(tasks.status, "missed"),
        gte(tasks.date, addDays(today, -days)),
      ),
    )
    .groupBy(sql`coalesce(${subjects.name}, 'No subject')`)
    .orderBy(desc(sql`count(*)`));
  return rows;
}

export type MissedTaskView = {
  id: string;
  title: string;
  subject: string | null;
  date: string;
  startTime: string | null;
  durationMinutes: number;
};

/** Missed tasks from the last 7 days that haven't been dealt with in the review. */
export async function listUnresolvedMissed(
  userId: string,
  today: string,
): Promise<MissedTaskView[]> {
  const rows = await db()
    .select({ task: tasks, subject: subjects.name })
    .from(tasks)
    .leftJoin(subjects, eq(subjects.id, tasks.subjectId))
    .where(
      and(
        eq(tasks.userId, userId),
        eq(tasks.status, "missed"),
        isNull(tasks.resolvedAt),
        gte(tasks.date, addDays(today, -7)),
      ),
    )
    .orderBy(tasks.date, tasks.startTime);
  return rows.map(({ task, subject }) => ({
    id: task.id,
    title: task.title,
    subject,
    date: task.date,
    startTime: task.startTime?.slice(0, 5) ?? null,
    durationMinutes: task.durationMinutes,
  }));
}

/** Active (not done/skipped/missed) task counts per date, for picking reschedule slots. */
export async function plannedCountsByDate(userId: string, from: string, to: string) {
  const rows = await db()
    .select({ date: tasks.date, n: sql<number>`count(*)::int` })
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, userId),
        between(tasks.date, from, to),
        inArray(tasks.status, ["upcoming", "reminding", "done"]),
      ),
    )
    .groupBy(tasks.date);
  return new Map(rows.map((r) => [r.date, r.n]));
}
