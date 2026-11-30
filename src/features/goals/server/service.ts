import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { getSettings } from "@/features/settings/server/queries";
import { freshSchedule, timingOf } from "@/features/tasks/server/schedule";
import { ensureSubjectId } from "@/features/tasks/server/subjects";
import { aiProviders } from "@/lib/ai/providers";
import { db, schema } from "@/lib/db/client";
import { localParts, minutesOfDay } from "@/lib/time";
import { buildSessions, sessionDates, type GoalInput, type PlannedSession } from "../plan";

const { goals, tasks, subjects } = schema;

/** Ask the AI to turn a goal into an ordered list of session topics. Null when AI is off or fails. */
async function aiSessionTitles(input: GoalInput, count: number): Promise<string[] | null> {
  const messages = [
    {
      role: "system" as const,
      content:
        'You plan study schedules for a student. Split the goal into exactly the requested number of sessions, in a sensible learning order, each a short concrete title (max 60 characters) that fits the session length. Reply with JSON only: {"sessions": [string, ...]}.',
    },
    {
      role: "user" as const,
      content: JSON.stringify({
        goal: input.title,
        subject: input.subject,
        sessions: count,
        minutes_per_session: input.minutesPerSession,
      }),
    },
  ];
  for (const provider of aiProviders()) {
    try {
      // Longer plans need a longer reply.
      const reply = await provider.complete(messages, {
        timeoutMs: 20_000,
        maxTokens: 2048 + count * 40,
      });
      const match = reply.match(/\[[\s\S]*\]/);
      if (!match) continue;
      const list = JSON.parse(match[0].replace(/,\s*\]/g, "]")) as unknown;
      if (!Array.isArray(list)) continue;
      const titles = list
        .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
        .map((t) => t.trim().slice(0, 100));
      if (titles.length >= Math.ceil(count / 2)) return titles;
    } catch (error) {
      console.warn(`[goals] plan via ${provider.id} failed: ${(error as Error).message}`);
    }
  }
  return null;
}

export async function previewGoalPlan(
  userId: string,
  input: GoalInput,
  now = new Date(),
): Promise<{ sessions: PlannedSession[]; source: "ai" | "even" }> {
  const settings = await getSettings(userId);
  const local = localParts(now, settings.timezone);
  const dates = sessionDates(
    local.date,
    input.deadline,
    input.daysOfWeek,
    local.minutes >= minutesOfDay(input.startTime),
  );
  if (dates.length === 0) return { sessions: [], source: "even" };
  const titles = await aiSessionTitles(input, dates.length);
  return {
    sessions: buildSessions(input, dates, titles ?? undefined),
    source: titles ? "ai" : "even",
  };
}

/** Save the goal and create one task per (edited) session. */
export async function saveGoalPlan(
  userId: string,
  input: GoalInput,
  sessions: PlannedSession[],
  now = new Date(),
): Promise<string> {
  const settings = await getSettings(userId);
  const subjectId = await ensureSubjectId(userId, input.subject);
  const [goal] = await db()
    .insert(goals)
    .values({ userId, title: input.title, subjectId, deadline: input.deadline })
    .returning({ id: goals.id });

  if (sessions.length > 0) {
    await db()
      .insert(tasks)
      .values(
        sessions.map((s) => ({
          userId,
          goalId: goal.id,
          subjectId,
          title: s.title,
          date: s.date,
          startTime: s.startTime,
          durationMinutes: s.durationMinutes,
          ...freshSchedule(
            timingOf({ date: s.date, startTime: s.startTime, intervalHours: null }),
            settings,
            now,
          ),
        })),
      );
  }
  return goal.id;
}

export type GoalView = {
  id: string;
  title: string;
  subject: string | null;
  deadline: string;
  status: "active" | "done" | "archived";
  total: number;
  done: number;
  missed: number;
};

export async function listGoals(userId: string): Promise<GoalView[]> {
  const rows = await db()
    .select({
      goal: goals,
      subject: subjects.name,
      total: sql<number>`count(${tasks.id})::int`,
      done: sql<number>`count(${tasks.id}) filter (where ${tasks.status} = 'done')::int`,
      missed: sql<number>`count(${tasks.id}) filter (where ${tasks.status} = 'missed')::int`,
    })
    .from(goals)
    .leftJoin(subjects, eq(subjects.id, goals.subjectId))
    .leftJoin(tasks, eq(tasks.goalId, goals.id))
    .where(eq(goals.userId, userId))
    .groupBy(goals.id, subjects.name)
    .orderBy(sql`${goals.status} = 'active' desc`, goals.deadline, desc(goals.createdAt));
  return rows.map((r) => ({
    id: r.goal.id,
    title: r.goal.title,
    subject: r.subject,
    deadline: r.goal.deadline,
    status: r.goal.status,
    total: r.total,
    done: r.done,
    missed: r.missed,
  }));
}

export async function setGoalStatus(
  userId: string,
  goalId: string,
  status: "active" | "done" | "archived",
) {
  await db()
    .update(goals)
    .set({ status })
    .where(and(eq(goals.id, goalId), eq(goals.userId, userId)));
}

/** Delete a goal and every session that was planned for it. */
export async function deleteGoal(userId: string, goalId: string): Promise<void> {
  await db().transaction(async (tx) => {
    await tx
      .delete(schema.tasks)
      .where(and(eq(schema.tasks.userId, userId), eq(schema.tasks.goalId, goalId)));
    await tx
      .delete(schema.goals)
      .where(and(eq(schema.goals.userId, userId), eq(schema.goals.id, goalId)));
  });
}
