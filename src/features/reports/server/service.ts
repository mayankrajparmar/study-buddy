import "server-only";
import { and, between, count, desc, eq, gte, lt, sql } from "drizzle-orm";
import { composeMessage } from "@/features/messages/compose";
import { dayCounts, HISTORY_DAYS } from "@/features/progress/server/queries";
import { computeStreak, mondayOf } from "@/features/progress/stats";
import { reviewsBetween } from "@/features/revision/server/service";
import type { Settings } from "@/features/settings/types";
import { db, schema } from "@/lib/db/client";
import { addDays, zonedToUtc } from "@/lib/time";
import { bestSubject } from "../week";

const { tasks, subjects, focusSessions, weeklyReports } = schema;

export type WeekStats = {
  weekStart: string;
  planned: number;
  done: number;
  missed: number;
  bestSubject: string | null;
  streak: number;
  focusMinutes: number;
  revisions: number;
};

/** The numbers for one Monday–Sunday week, counted up to `today` and `now`. */
export async function weekStats(
  userId: string,
  timezone: string,
  today: string,
  now: Date,
): Promise<WeekStats> {
  const weekStart = mondayOf(today);
  const weekEnd = addDays(weekStart, 6);
  const from = zonedToUtc(weekStart, "00:00", timezone);
  const inWeek = and(eq(tasks.userId, userId), between(tasks.date, weekStart, weekEnd));

  const [[totals], bySubject, [focus], history, revisions] = await Promise.all([
    db()
      .select({
        planned: sql<number>`count(*) filter (where ${tasks.status} <> 'skipped')::int`,
        done: sql<number>`count(*) filter (where ${tasks.status} = 'done')::int`,
        missed: sql<number>`count(*) filter (where ${tasks.status} = 'missed')::int`,
      })
      .from(tasks)
      .where(and(inWeek, sql`${tasks.date} <= ${today}`)),
    db()
      .select({
        subject: subjects.name,
        planned: count(),
        done: sql<number>`count(*) filter (where ${tasks.status} = 'done')::int`,
      })
      .from(tasks)
      .innerJoin(subjects, eq(subjects.id, tasks.subjectId))
      .where(and(inWeek, sql`${tasks.date} <= ${today}`, sql`${tasks.status} <> 'skipped'`))
      .groupBy(subjects.name),
    db()
      .select({
        minutes: sql<number>`coalesce(sum(extract(epoch from (
          least(coalesce(${focusSessions.endedAt}, ${focusSessions.startedAt} + ${focusSessions.plannedMinutes} * interval '1 minute'), ${now.toISOString()}::timestamptz)
          - ${focusSessions.startedAt}
        )) / 60), 0)::int`,
      })
      .from(focusSessions)
      .where(
        and(
          eq(focusSessions.userId, userId),
          gte(focusSessions.startedAt, from),
          lt(focusSessions.startedAt, now),
        ),
      ),
    dayCounts(userId, addDays(today, -HISTORY_DAYS), today),
    reviewsBetween(userId, from, now),
  ]);

  return {
    weekStart,
    planned: totals?.planned ?? 0,
    done: totals?.done ?? 0,
    missed: totals?.missed ?? 0,
    bestSubject: bestSubject(bySubject),
    streak: computeStreak(history, today, addDays(today, -HISTORY_DAYS)).current,
    focusMinutes: Math.max(0, focus?.minutes ?? 0),
    revisions,
  };
}

/** Write this week's report card in the persona's voice and keep it. */
export async function createWeeklyReport(
  userId: string,
  settings: Settings,
  firstName: string,
  today: string,
  now: Date,
) {
  const stats = await weekStats(userId, settings.timezone, today, now);
  const message = await composeMessage({
    persona: settings.persona,
    language: settings.language,
    intensity: settings.intensity,
    kind: "report",
    tone: stats.planned > 0 && stats.done / stats.planned < 0.5 ? 2 : 1,
    firstName,
    tasks: [],
    recentSkips: 0,
    week: {
      done: stats.done,
      planned: stats.planned,
      missed: stats.missed,
      best: stats.bestSubject,
      streak: stats.streak,
      focusMinutes: stats.focusMinutes,
      revisions: stats.revisions,
    },
  });
  const values = { userId, ...stats, message: message.body };
  await db()
    .insert(weeklyReports)
    .values(values)
    .onConflictDoUpdate({ target: [weeklyReports.userId, weeklyReports.weekStart], set: values });
  return { stats, message };
}

export async function listReports(userId: string, limit = 12) {
  return db()
    .select()
    .from(weeklyReports)
    .where(eq(weeklyReports.userId, userId))
    .orderBy(desc(weeklyReports.weekStart))
    .limit(limit);
}
