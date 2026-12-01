import "server-only";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { applyTaskAction } from "@/features/tasks/server/service";
import { db, schema } from "@/lib/db/client";
import { blockLength, type FocusSessionTimes, focusedMinutes, settledEnd } from "../timer";

const { focusSessions, tasks, subjects } = schema;

export class FocusTaskError extends Error {}

export type FocusView = {
  task: {
    id: string;
    title: string;
    subject: string | null;
    durationMinutes: number;
    status: string;
    date: string;
  };
  /** Minutes focused on this task in finished blocks. */
  focusedMinutes: number;
  /** The latest block, running or finished (for the break countdown). */
  latest: (FocusSessionTimes & { id: string }) | null;
};

function toTimes(row: typeof focusSessions.$inferSelect) {
  return {
    id: row.id,
    startedAt: row.startedAt,
    endedAt: row.endedAt,
    plannedMinutes: row.plannedMinutes,
    breakMinutes: row.breakMinutes,
  };
}

/** Close blocks that ran out while nobody was watching. Returns the ones it closed. */
async function settleExpired(where: ReturnType<typeof sql>) {
  const result = await db().execute<{
    id: string;
    user_id: string;
    task_id: string;
    break_minutes: number;
  }>(sql`
    update ${focusSessions}
    set ended_at = started_at + planned_minutes * interval '1 minute'
    where ended_at is null
      and started_at + planned_minutes * interval '1 minute' <= now()
      and ${where}
    returning id, user_id, task_id, break_minutes
  `);
  return result.rows;
}

export async function getFocusView(userId: string, taskId: string): Promise<FocusView | null> {
  // Blocks that ran out while the app was closed: close them and finish the task if due.
  const now = new Date();
  for (const closed of await settleExpired(sql`user_id = ${userId}`)) {
    await completeIfReached(userId, closed.task_id, now);
  }
  const [row] = await db()
    .select({ task: tasks, subject: subjects.name })
    .from(tasks)
    .leftJoin(subjects, eq(subjects.id, tasks.subjectId))
    .where(and(eq(tasks.userId, userId), eq(tasks.id, taskId)))
    .limit(1);
  if (!row) return null;

  const sessions = await db()
    .select()
    .from(focusSessions)
    .where(eq(focusSessions.taskId, taskId))
    .orderBy(desc(focusSessions.startedAt));
  const latest = sessions[0] ? toTimes(sessions[0]) : null;
  const finished = sessions.filter((s) => s.endedAt !== null).map(toTimes);

  return {
    task: {
      id: row.task.id,
      title: row.task.title,
      subject: row.subject,
      durationMinutes: row.task.durationMinutes,
      status: row.task.status,
      date: row.task.date,
    },
    focusedMinutes: focusedMinutes(finished, now),
    latest,
  };
}

/** Minutes focused on a task across all its blocks. */
async function taskFocusMinutes(taskId: string, now: Date): Promise<number> {
  const sessions = await db().select().from(focusSessions).where(eq(focusSessions.taskId, taskId));
  return focusedMinutes(sessions.map(toTimes), now);
}

/**
 * Mark the task done once its planned time has been focused. Returns the
 * minutes focused and whether this call finished the task.
 */
async function completeIfReached(userId: string, taskId: string, now: Date) {
  const [task] = await db()
    .select({ durationMinutes: tasks.durationMinutes, status: tasks.status })
    .from(tasks)
    .where(eq(tasks.id, taskId))
    .limit(1);
  const minutes = await taskFocusMinutes(taskId, now);
  if (!task || task.status === "done" || minutes < task.durationMinutes) {
    return { minutes, completed: false };
  }
  const changed = await applyTaskAction(userId, [taskId], "done", now);
  return { minutes, completed: changed > 0 };
}

/** Start a block on a task. Any other running block of the user's is stopped first. */
export async function startFocus(
  userId: string,
  taskId: string,
  chosenMinutes: number,
  breakMinutes: number,
  now = new Date(),
): Promise<{ sessionId: string; plannedMinutes: number }> {
  const [task] = await db()
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, userId), eq(tasks.id, taskId)))
    .limit(1);
  if (!task) throw new FocusTaskError("That task no longer exists.");
  if (task.status === "skipped" || task.status === "missed") {
    throw new FocusTaskError("Reopen the task before focusing on it.");
  }

  const running = await db()
    .select()
    .from(focusSessions)
    .where(and(eq(focusSessions.userId, userId), isNull(focusSessions.endedAt)));
  for (const s of running) await stopFocus(userId, s.id, now);

  const focused = await taskFocusMinutes(taskId, now);
  const plannedMinutes = blockLength(chosenMinutes, task.durationMinutes, focused);
  const [created] = await db()
    .insert(focusSessions)
    .values({ userId, taskId, startedAt: now, plannedMinutes, breakMinutes })
    .returning({ id: focusSessions.id });
  // Reminders wait while you focus: the dispatcher skips tasks with a running block.
  return { sessionId: created.id, plannedMinutes };
}

/**
 * End a block: early (Stop) or when it runs out. The end is never later than
 * planned. Finishes the task if its planned time has now been focused.
 */
export async function stopFocus(userId: string, sessionId: string, now = new Date()) {
  const [session] = await db()
    .select()
    .from(focusSessions)
    .where(and(eq(focusSessions.userId, userId), eq(focusSessions.id, sessionId)))
    .limit(1);
  if (!session) throw new FocusTaskError("That focus block no longer exists.");
  if (session.endedAt === null) {
    await db()
      .update(focusSessions)
      .set({ endedAt: settledEnd(toTimes(session), now) })
      .where(and(eq(focusSessions.id, sessionId), isNull(focusSessions.endedAt)));
  }
  return completeIfReached(userId, session.taskId, now);
}

export type ExpiredFocus = {
  userId: string;
  taskId: string;
  taskTitle: string;
  subject: string | null;
  breakMinutes: number;
  minutes: number;
  completed: boolean;
};

/**
 * For the dispatcher: close blocks that ran out with the app closed, finish
 * tasks whose time is reached, and return them so a push can say so.
 */
export async function finishExpiredFocus(now: Date): Promise<ExpiredFocus[]> {
  const closed = await settleExpired(sql`true`);
  if (closed.length === 0) return [];
  const rows = await db()
    .select({ id: tasks.id, title: tasks.title, subject: subjects.name })
    .from(tasks)
    .leftJoin(subjects, eq(subjects.id, tasks.subjectId))
    .where(
      inArray(
        tasks.id,
        closed.map((c) => c.task_id),
      ),
    );
  const byId = new Map(rows.map((r) => [r.id, r]));

  const out: ExpiredFocus[] = [];
  for (const c of closed) {
    const task = byId.get(c.task_id);
    if (!task) continue;
    const { minutes, completed } = await completeIfReached(c.user_id, c.task_id, now);
    out.push({
      userId: c.user_id,
      taskId: c.task_id,
      taskTitle: task.title,
      subject: task.subject,
      breakMinutes: c.break_minutes,
      minutes,
      completed,
    });
  }
  return out;
}
