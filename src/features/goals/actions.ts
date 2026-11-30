"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/features/auth/server/session";
import { goalInputSchema, MAX_SESSIONS } from "./plan";
import { deleteGoal, previewGoalPlan, saveGoalPlan, setGoalStatus } from "./server/service";

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

const sessionSchema = z.object({
  title: z.string().trim().min(1, "Every session needs a title").max(120),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: hhmm,
  durationMinutes: z.coerce.number().int().min(5).max(480),
});

type FieldErrors = Record<string, string>;
export type PreviewResult =
  | { ok: true; sessions: z.infer<typeof sessionSchema>[]; source: "ai" | "even" }
  | { ok: false; error: string; fieldErrors?: FieldErrors };

function toFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) out[issue.path.join(".")] ??= issue.message;
  return out;
}

export async function previewGoalPlanAction(raw: unknown): Promise<PreviewResult> {
  const user = await requireUser();
  const parsed = goalInputSchema.safeParse(raw);
  if (!parsed.success)
    return {
      ok: false,
      error: "Check the highlighted fields.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  const plan = await previewGoalPlan(user.id, parsed.data);
  if (plan.sessions.length === 0) {
    return {
      ok: false,
      error: "No study days fall before that deadline. Pick a later date or more days.",
      fieldErrors: { deadline: "Too soon for the days you picked" },
    };
  }
  return { ok: true, ...plan };
}

export async function saveGoalPlanAction(
  raw: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireUser();
  const parsed = z
    .object({
      goal: goalInputSchema,
      sessions: z.array(sessionSchema).min(1, "Keep at least one session").max(MAX_SESSIONS),
    })
    .safeParse(raw);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the plan." };
  await saveGoalPlan(user.id, parsed.data.goal, parsed.data.sessions);
  refresh();
  return { ok: true };
}

export async function setGoalStatusAction(goalId: string, status: unknown) {
  const user = await requireUser();
  await setGoalStatus(
    user.id,
    z.uuid().parse(goalId),
    z.enum(["active", "done", "archived"]).parse(status),
  );
  refresh();
}

export async function deleteGoalAction(goalId: string): Promise<{ ok: boolean }> {
  const user = await requireUser();
  await deleteGoal(user.id, z.uuid().parse(goalId));
  refresh();
  return { ok: true };
}
