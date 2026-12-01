"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/features/auth/server/session";
import {
  aiSplitTitles,
  MissedTaskNotFoundError,
  pepTalk,
  resolveMissedTask,
} from "./server/recovery";
import { MISS_REASONS, suggestSplit } from "./suggest";
import { firstName } from "@/features/auth/names";

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 18:00");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const partSchema = z.object({
  title: z.string().trim().min(1, "Every part needs a title").max(120),
  date: isoDate,
  startTime: hhmm,
  durationMinutes: z.coerce.number().int().min(5).max(480),
});

const resolveSchema = z
  .object({
    taskId: z.uuid(),
    reason: z.enum(MISS_REASONS),
    action: z.enum(["reschedule", "split", "drop"]),
    parts: z.array(partSchema).max(4).default([]),
  })
  .refine((v) => v.action === "drop" || v.parts.length > 0, {
    message: "Pick when to do it",
    path: ["parts"],
  });

export type CoachResult = { ok: true; message: string } | { ok: false; error: string };

export async function resolveMissedAction(raw: unknown): Promise<CoachResult> {
  const user = await requireUser();
  const parsed = resolveSchema.safeParse(raw);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the details." };
  try {
    const created = await resolveMissedTask(user.id, parsed.data.taskId, parsed.data);
    refresh();
    const message =
      parsed.data.action === "drop"
        ? "Dropped. No guilt."
        : parsed.data.action === "split"
          ? `Split into ${created} smaller tasks`
          : "Rescheduled";
    return { ok: true, message };
  } catch (error) {
    if (error instanceof MissedTaskNotFoundError) return { ok: false, error: error.message };
    if (error && typeof error === "object" && "digest" in error) throw error;
    console.error(error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

const splitSchema = z.object({
  title: z.string().min(1).max(120),
  subject: z.string().max(60).nullable(),
  durationMinutes: z.number().int().min(5).max(480),
  parts: z.number().int().min(2).max(4),
  start: z.object({ date: isoDate, startTime: hhmm }),
});

/** Suggested parts for a split, with AI titles when AI is configured. */
export async function suggestSplitAction(raw: unknown) {
  await requireUser();
  const input = splitSchema.parse(raw);
  const titles = await aiSplitTitles(input.title, input.subject, input.parts);
  return suggestSplit(
    { title: input.title, durationMinutes: input.durationMinutes },
    input.parts,
    input.start,
    titles ?? undefined,
  );
}

export async function pepTalkAction(raw: unknown) {
  const user = await requireUser();
  const task = z
    .object({ title: z.string().max(120), subject: z.string().max(60).nullable() })
    .parse(raw);
  const message = await pepTalk(user.id, firstName(user.name), task);
  return { title: message.title, body: message.body };
}
