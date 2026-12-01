import "server-only";
import { and, asc, count, eq, gt, gte, inArray, isNotNull, lt, lte } from "drizzle-orm";
import { getSettings } from "@/features/settings/server/queries";
import { db, schema } from "@/lib/db/client";
import { todayIn } from "@/lib/time";
import { afterReview, firstReviewOn, REVIEW_STAGES } from "../schedule";

const { revisionItems, subjects, tasks } = schema;

export class RevisionNotFoundError extends Error {}

export type RevisionView = {
  id: string;
  topic: string;
  notes: string | null;
  subject: string | null;
  learnedOn: string;
  stage: number;
  nextReviewOn: string | null;
};

const columns = {
  id: revisionItems.id,
  topic: revisionItems.topic,
  notes: revisionItems.notes,
  subject: subjects.name,
  learnedOn: revisionItems.learnedOn,
  stage: revisionItems.stage,
  nextReviewOn: revisionItems.nextReviewOn,
};

async function localToday(userId: string) {
  return todayIn((await getSettings(userId)).timezone);
}

/** Add a finished task's topic to revision. Adding the same task twice does nothing. */
export async function addTaskToRevision(userId: string, taskId: string): Promise<boolean> {
  const [task] = await db()
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, userId), eq(tasks.id, taskId)))
    .limit(1);
  if (!task) throw new RevisionNotFoundError("That task no longer exists.");
  // Studied on the task's own day, or today if it was done ahead of time.
  const today = await localToday(userId);
  const learnedOn = task.date < today ? task.date : today;
  const rows = await db()
    .insert(revisionItems)
    .values({
      userId,
      topic: task.title,
      notes: task.notes,
      subjectId: task.subjectId,
      sourceTaskId: task.id,
      learnedOn,
      nextReviewOn: firstReviewOn(learnedOn),
    })
    .onConflictDoNothing()
    .returning({ id: revisionItems.id });
  return rows.length > 0;
}

/** Add a topic by hand (something studied outside the app). */
export async function addTopic(
  userId: string,
  input: { topic: string; notes: string | null; subjectId: string | null; learnedOn: string },
) {
  await db()
    .insert(revisionItems)
    .values({ userId, ...input, nextReviewOn: firstReviewOn(input.learnedOn) });
}

function selectItems() {
  return db()
    .select(columns)
    .from(revisionItems)
    .leftJoin(subjects, eq(subjects.id, revisionItems.subjectId));
}

/** Due (today or overdue), coming up, and how many topics are finished. */
export async function listRevision(userId: string, today: string) {
  const mine = eq(revisionItems.userId, userId);
  const [due, upcoming, [finished]] = await Promise.all([
    selectItems()
      .where(and(mine, lte(revisionItems.nextReviewOn, today)))
      .orderBy(asc(revisionItems.nextReviewOn), asc(revisionItems.createdAt)),
    selectItems()
      .where(and(mine, gt(revisionItems.nextReviewOn, today)))
      .orderBy(asc(revisionItems.nextReviewOn))
      .limit(30),
    db()
      .select({ n: count() })
      .from(revisionItems)
      .where(and(mine, eq(revisionItems.stage, REVIEW_STAGES))),
  ]);
  return { due, upcoming, finished: finished?.n ?? 0 };
}

export async function getRevisionItem(userId: string, id: string): Promise<RevisionView | null> {
  const [row] = await selectItems()
    .where(and(eq(revisionItems.userId, userId), eq(revisionItems.id, id)))
    .limit(1);
  return row ?? null;
}

/** Topics due today or overdue, for the Today card and the morning briefing. */
export async function dueTopics(userId: string, today: string) {
  return db()
    .select({ topic: revisionItems.topic, subject: subjects.name })
    .from(revisionItems)
    .leftJoin(subjects, eq(subjects.id, revisionItems.subjectId))
    .where(and(eq(revisionItems.userId, userId), lte(revisionItems.nextReviewOn, today)))
    .orderBy(asc(revisionItems.nextReviewOn));
}

/** Mark a review done and schedule the next one (or finish the topic). */
export async function markReviewed(userId: string, id: string, now = new Date()) {
  const today = await localToday(userId);
  const [item] = await db()
    .select()
    .from(revisionItems)
    .where(and(eq(revisionItems.userId, userId), eq(revisionItems.id, id)))
    .limit(1);
  if (!item || item.nextReviewOn === null) throw new RevisionNotFoundError("Nothing to review.");
  const next = afterReview(item.learnedOn, item.stage, today);
  await db()
    .update(revisionItems)
    .set({ ...next, lastReviewedAt: now })
    .where(eq(revisionItems.id, id));
  return next;
}

export async function removeRevision(userId: string, id: string) {
  await db()
    .delete(revisionItems)
    .where(and(eq(revisionItems.userId, userId), eq(revisionItems.id, id)));
}

/** Reviews done between two instants (for the weekly report). */
export async function reviewsBetween(userId: string, from: Date, to: Date): Promise<number> {
  const [row] = await db()
    .select({ n: count() })
    .from(revisionItems)
    .where(
      and(
        eq(revisionItems.userId, userId),
        isNotNull(revisionItems.lastReviewedAt),
        gte(revisionItems.lastReviewedAt, from),
        lt(revisionItems.lastReviewedAt, to),
      ),
    );
  return row?.n ?? 0;
}

/** Which of these tasks already have a revision item. */
export async function tasksInRevision(taskIds: string[]): Promise<Set<string>> {
  if (taskIds.length === 0) return new Set();
  const rows = await db()
    .select({ id: revisionItems.sourceTaskId })
    .from(revisionItems)
    .where(inArray(revisionItems.sourceTaskId, taskIds));
  return new Set(rows.map((r) => r.id).filter((id): id is string => id !== null));
}
