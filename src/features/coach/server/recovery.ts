import "server-only";
import { and, eq } from "drizzle-orm";
import { composeMessage } from "@/features/messages/compose";
import type { ComposedMessage } from "@/features/messages/types";
import {
  dayCounts,
  listUnresolvedMissed,
  plannedCountsByDate,
  type MissedTaskView,
} from "@/features/progress/server/queries";
import { typicalDailyCapacity } from "@/features/progress/stats";
import { getSettings } from "@/features/settings/server/queries";
import { freshSchedule, timingOf } from "@/features/tasks/server/schedule";
import { aiProviders } from "@/lib/ai/providers";
import { db, schema } from "@/lib/db/client";
import { addDays, localParts } from "@/lib/time";
import {
  intervalAfterMiss,
  suggestSlot,
  type MissReason,
  type Slot,
  type SplitPart,
} from "../suggest";

export type MissedReviewItem = MissedTaskView & { suggestion: Slot };

/** Unresolved missed tasks with a suggested new slot for each. */
export async function getMissedReview(
  userId: string,
  now = new Date(),
): Promise<MissedReviewItem[]> {
  const settings = await getSettings(userId);
  const { date: today, time: nowTime } = localParts(now, settings.timezone);
  const missed = await listUnresolvedMissed(userId, today);
  if (missed.length === 0) return [];

  const [planned, history] = await Promise.all([
    plannedCountsByDate(userId, today, addDays(today, 7)),
    dayCounts(userId, addDays(today, -15), today),
  ]);
  const capacity = typicalDailyCapacity(history, today);

  return missed.map((task) => {
    const suggestion = suggestSlot({
      today,
      nowTime,
      originalStartTime: task.startTime,
      plannedCounts: planned,
      capacity,
    });
    // Later items shouldn't all land on the same day.
    planned.set(suggestion.date, (planned.get(suggestion.date) ?? 0) + 1);
    return { ...task, suggestion };
  });
}

export class MissedTaskNotFoundError extends Error {}

/**
 * Deal with a missed task: record why, then reschedule it, split it into
 * parts, or drop it. New tasks remember which task they came from.
 */
export async function resolveMissedTask(
  userId: string,
  taskId: string,
  input: { reason: MissReason; action: "reschedule" | "split" | "drop"; parts: SplitPart[] },
  now = new Date(),
): Promise<number> {
  const [task] = await db()
    .select()
    .from(schema.tasks)
    .where(
      and(
        eq(schema.tasks.id, taskId),
        eq(schema.tasks.userId, userId),
        eq(schema.tasks.status, "missed"),
      ),
    )
    .limit(1);
  if (!task) throw new MissedTaskNotFoundError("That missed task wasn't found.");

  const settings = await getSettings(userId);
  const interval = intervalAfterMiss(input.reason, task.intervalHours);
  const parts = input.action === "drop" ? [] : input.parts;

  if (parts.length > 0) {
    await db()
      .insert(schema.tasks)
      .values(
        parts.map((part) => ({
          userId,
          subjectId: task.subjectId,
          goalId: task.goalId,
          sourceTaskId: task.id,
          title: part.title,
          notes: task.notes,
          date: part.date,
          startTime: part.startTime,
          durationMinutes: part.durationMinutes,
          intervalHours: interval,
          ...freshSchedule(
            timingOf({ date: part.date, startTime: part.startTime, intervalHours: interval }),
            settings,
            now,
          ),
        })),
      );
  }

  await db()
    .update(schema.tasks)
    .set({ missReason: input.reason, resolvedAt: now })
    .where(eq(schema.tasks.id, task.id));
  return parts.length;
}

/** Ask the AI for concrete part titles when splitting a task. Null when AI is off or fails. */
export async function aiSplitTitles(
  title: string,
  subject: string | null,
  parts: number,
): Promise<string[] | null> {
  const messages = [
    {
      role: "system" as const,
      content:
        'You help a student break a study task that felt too hard into smaller, concrete steps. Reply with JSON only: {"parts": [string, ...]} with exactly the requested number of short titles (max 60 characters each), in the same language as the task, in order.',
    },
    { role: "user" as const, content: JSON.stringify({ task: title, subject, parts }) },
  ];
  for (const provider of aiProviders()) {
    try {
      const reply = await provider.complete(messages);
      const match = reply.match(/\[[\s\S]*\]/);
      if (!match) continue;
      const list = JSON.parse(match[0].replace(/,\s*\]/g, "]")) as unknown;
      if (!Array.isArray(list)) continue;
      const titles = list
        .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
        .map((t) => t.trim().slice(0, 80));
      if (titles.length >= parts) return titles.slice(0, parts);
    } catch (error) {
      console.warn(`[coach] split titles via ${provider.id} failed: ${(error as Error).message}`);
    }
  }
  return null;
}

/** A pep talk in the user's persona, for "didn't feel like it". */
export async function pepTalk(
  userId: string,
  firstName: string,
  task: { title: string; subject: string | null },
): Promise<ComposedMessage> {
  const settings = await getSettings(userId);
  return composeMessage({
    persona: settings.persona,
    language: settings.language,
    intensity: settings.intensity,
    kind: "pep",
    tone: 2,
    firstName,
    tasks: [task],
    recentSkips: 0,
  });
}
