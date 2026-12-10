"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { requireUser } from "@/features/auth/server/session";
import { composeMessage } from "@/features/messages/compose";
import { countSubscriptions, deliverNotification } from "@/features/notifications/server/push";
import { rescheduleUserTasks } from "@/features/tasks/server/service";
import { db, schema } from "@/lib/db/client";
import { deleteAllActivity } from "./server/data";
import { ensureSettings } from "./server/queries";
import { settingsInputSchema } from "./validation";
import { firstName } from "@/features/auth/names";

export type SettingsResult =
  | { ok: true; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function saveSettingsAction(
  raw: unknown,
  options: { completeOnboarding?: boolean } = {},
): Promise<SettingsResult> {
  const user = await requireUser();
  const parsed = settingsInputSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
    return { ok: false, error: "Check the highlighted settings.", fieldErrors };
  }
  const input = parsed.data;
  const before = await ensureSettings(user.id);

  await db()
    .update(schema.userSettings)
    .set({
      timezone: input.timezone,
      persona: input.persona,
      intensity: input.intensity,
      language: input.language,
      defaultIntervalHours: input.defaultIntervalHours,
      quietStart: input.quietHoursEnabled ? input.quietStart : null,
      quietEnd: input.quietHoursEnabled ? input.quietEnd : null,
      dailyCap: input.dailyCap,
      briefingTime: input.briefingTime,
      checkinTime: input.checkinTime,
      weeklyReport: input.weeklyReport,
      quotes: input.quotes,
      ...(options.completeOnboarding && !before.onboarded ? { onboardedAt: new Date() } : {}),
    })
    .where(eq(schema.userSettings.userId, user.id));

  const timingChanged =
    before.timezone !== input.timezone ||
    before.defaultIntervalHours !== input.defaultIntervalHours ||
    before.quietStart !== (input.quietHoursEnabled ? input.quietStart : null) ||
    before.quietEnd !== (input.quietHoursEnabled ? input.quietEnd : null);
  if (timingChanged) await rescheduleUserTasks(user.id);

  refresh();
  return { ok: true, message: "Settings saved" };
}

/** Send a test notification in the user's persona to every device. */
export async function sendTestNotificationAction(): Promise<SettingsResult> {
  const user = await requireUser();
  const settings = await ensureSettings(user.id);
  if ((await countSubscriptions(user.id)) === 0) {
    return { ok: false, error: "Turn on notifications on this device first." };
  }
  const message = await composeMessage({
    persona: settings.persona,
    language: settings.language,
    intensity: settings.intensity,
    kind: "test",
    tone: 1,
    firstName: firstName(user.name),
    tasks: [],
    recentSkips: 0,
  });
  const { delivered } = await deliverNotification({
    userId: user.id,
    taskIds: [],
    kind: "test",
    level: 1,
    message,
  });
  if (delivered === 0)
    return { ok: false, error: "Couldn't reach any device. Turn notifications off and on again." };
  return { ok: true, message: `Test sent to ${delivered} device${delivered === 1 ? "" : "s"}` };
}

/** Delete all tasks, repeating tasks, goals and alerts; keep the account and settings. */
export async function deleteAllActivityAction(): Promise<SettingsResult> {
  const user = await requireUser();
  await deleteAllActivity(user.id);
  refresh();
  return { ok: true, message: "All tasks, goals and alerts deleted" };
}
