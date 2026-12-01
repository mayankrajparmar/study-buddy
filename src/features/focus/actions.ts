"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/features/auth/server/session";
import { FocusTaskError, startFocus, stopFocus } from "./server/service";
import { BREAK_MINUTE_OPTIONS, WORK_MINUTE_OPTIONS } from "./timer";

export type FocusResult =
  { ok: true; minutes: number; completed: boolean } | { ok: false; error: string };

const startSchema = z.object({
  taskId: z.uuid(),
  workMinutes: z.union(WORK_MINUTE_OPTIONS.map((n) => z.literal(n))),
  breakMinutes: z.union(BREAK_MINUTE_OPTIONS.map((n) => z.literal(n))),
});

async function guarded<T extends { ok: boolean }>(run: () => Promise<T>) {
  try {
    return await run();
  } catch (error) {
    if (error instanceof FocusTaskError) return { ok: false as const, error: error.message };
    if (error && typeof error === "object" && "digest" in error) throw error;
    console.error(error);
    return { ok: false as const, error: "Something went wrong. Try again." };
  }
}

export async function startFocusAction(raw: unknown) {
  const user = await requireUser();
  const parsed = startSchema.safeParse(raw);
  if (!parsed.success) return { ok: false as const, error: "Pick a focus and break length." };
  return guarded(async () => {
    const { taskId, workMinutes, breakMinutes } = parsed.data;
    const started = await startFocus(user.id, taskId, workMinutes, breakMinutes);
    refresh();
    return { ok: true as const, ...started };
  });
}

/** Stop early, or close a block that just ran out (the server caps the end at the planned time). */
export async function stopFocusAction(sessionId: string): Promise<FocusResult> {
  const user = await requireUser();
  const id = z.uuid().safeParse(sessionId);
  if (!id.success) return { ok: false, error: "That focus block no longer exists." };
  return guarded(async () => {
    const result = await stopFocus(user.id, id.data);
    refresh();
    return { ok: true as const, ...result };
  });
}
