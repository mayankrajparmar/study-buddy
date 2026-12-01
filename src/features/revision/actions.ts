"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/features/auth/server/session";
import { generateQuiz, QuizUnavailableError } from "@/features/quiz/server/generate";
import type { QuizQuestion } from "@/features/quiz/parse";
import { ensureSubjectId } from "@/features/tasks/server/subjects";
import {
  addTaskToRevision,
  addTopic,
  getRevisionItem,
  markReviewed,
  removeRevision,
  RevisionNotFoundError,
} from "./server/service";

type Result = { ok: true; message?: string } | { ok: false; error: string };

async function guarded<T extends { ok: boolean }>(run: () => Promise<T>): Promise<T | Result> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof RevisionNotFoundError || error instanceof QuizUnavailableError) {
      return { ok: false, error: error.message };
    }
    if (error && typeof error === "object" && "digest" in error) throw error;
    console.error(error);
    return { ok: false, error: "Something went wrong. Try again." };
  }
}

const id = z.uuid();

export async function addTaskToRevisionAction(taskId: string): Promise<Result> {
  const user = await requireUser();
  const parsed = id.safeParse(taskId);
  if (!parsed.success) return { ok: false, error: "That task no longer exists." };
  return guarded(async () => {
    const added = await addTaskToRevision(user.id, parsed.data);
    refresh();
    return {
      ok: true as const,
      message: added ? "Added to revision. First review tomorrow." : "Already in revision",
    };
  });
}

const topicSchema = z.object({
  topic: z.string().trim().min(2, "Name the topic.").max(120),
  notes: z.string().trim().max(1000).optional(),
  subject: z.string().trim().max(40).optional(),
  learnedOn: z.iso.date(),
});

export async function addTopicAction(raw: unknown): Promise<Result> {
  const user = await requireUser();
  const parsed = topicSchema.safeParse(raw);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the topic." };
  return guarded(async () => {
    const { topic, notes, subject, learnedOn } = parsed.data;
    const subjectId = await ensureSubjectId(user.id, subject || null);
    await addTopic(user.id, { topic, notes: notes || null, subjectId, learnedOn });
    refresh();
    return { ok: true as const, message: "Topic added" };
  });
}

export async function markReviewedAction(itemId: string): Promise<Result> {
  const user = await requireUser();
  const parsed = id.safeParse(itemId);
  if (!parsed.success) return { ok: false, error: "Nothing to review." };
  return guarded(async () => {
    const next = await markReviewed(user.id, parsed.data);
    refresh();
    return {
      ok: true as const,
      message: next.nextReviewOn
        ? "Reviewed. See you next time."
        : "All four reviews done. It's yours now.",
    };
  });
}

export async function removeRevisionAction(itemId: string): Promise<Result> {
  const user = await requireUser();
  const parsed = id.safeParse(itemId);
  if (!parsed.success) return { ok: false, error: "That topic no longer exists." };
  return guarded(async () => {
    await removeRevision(user.id, parsed.data);
    refresh();
    return { ok: true as const, message: "Removed from revision" };
  });
}

export async function quizAction(
  itemId: string,
): Promise<{ ok: true; questions: QuizQuestion[] } | { ok: false; error: string }> {
  const user = await requireUser();
  const parsed = id.safeParse(itemId);
  if (!parsed.success) return { ok: false, error: "That topic no longer exists." };
  const item = await getRevisionItem(user.id, parsed.data);
  if (!item) return { ok: false, error: "That topic no longer exists." };
  const result = await guarded(async () => ({
    ok: true as const,
    questions: await generateQuiz({ title: item.topic, subject: item.subject, notes: item.notes }),
  }));
  return "questions" in result ? result : { ok: false, error: (result as { error: string }).error };
}
