"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/features/auth/server/session";
import { getSettings } from "@/features/settings/server/queries";
import { addDays, todayIn } from "@/lib/time";
import {
  applyTaskAction,
  copyUnfinished,
  createTask,
  deleteTask,
  deleteTasksOnDate,
  TaskNotFoundError,
  updateTask,
} from "./server/service";
import { TASK_ACTIONS } from "./types";
import { taskInputSchema } from "./validation";

export type ActionResult =
  | { ok: true; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}

async function guarded(run: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof TaskNotFoundError)
      return { ok: false, error: "That task no longer exists." };
    // Let Next.js redirects (e.g. to /login) through.
    if (error && typeof error === "object" && "digest" in error) throw error;
    console.error(error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export async function saveTaskAction(taskId: string | null, raw: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = taskInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Check the highlighted fields.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }
  return guarded(async () => {
    if (taskId) await updateTask(user.id, taskId, parsed.data);
    else await createTask(user.id, parsed.data);
    refresh();
    return { ok: true, message: taskId ? "Task updated" : "Task added" };
  });
}

export async function deleteTaskAction(
  taskId: string,
  applyToFuture: boolean,
): Promise<ActionResult> {
  const user = await requireUser();
  return guarded(async () => {
    await deleteTask(user.id, z.uuid().parse(taskId), applyToFuture);
    refresh();
    return { ok: true, message: "Task deleted" };
  });
}

export async function deleteTasksOnDateAction(date: string): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = z.iso.date().safeParse(date);
  if (!parsed.success) return { ok: false, error: "Pick a valid day." };
  return guarded(async () => {
    const count = await deleteTasksOnDate(user.id, parsed.data);
    refresh();
    return { ok: true, message: `Deleted ${count} task${count === 1 ? "" : "s"}` };
  });
}

export async function taskQuickAction(taskId: string, action: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsedAction = z.enum(TASK_ACTIONS).safeParse(action);
  if (!parsedAction.success) return { ok: false, error: "Unknown action." };
  return guarded(async () => {
    await applyTaskAction(user.id, [z.uuid().parse(taskId)], parsedAction.data);
    refresh();
    return { ok: true };
  });
}

/** Copy today's unfinished one-off tasks to tomorrow. */
export async function copyUnfinishedToTomorrowAction(): Promise<ActionResult> {
  const user = await requireUser();
  return guarded(async () => {
    const settings = await getSettings(user.id);
    const today = todayIn(settings.timezone);
    const copied = await copyUnfinished(user.id, today, addDays(today, 1));
    refresh();
    return {
      ok: true,
      message:
        copied === 0
          ? "Nothing unfinished to copy"
          : `Copied ${copied} task${copied === 1 ? "" : "s"} to tomorrow`,
    };
  });
}
