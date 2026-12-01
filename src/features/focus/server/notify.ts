import "server-only";
import { firstNameOf } from "@/features/auth/server/users";
import { composeMessage } from "@/features/messages/compose";
import { deliverNotification } from "@/features/notifications/server/push";
import { getSettings } from "@/features/settings/server/queries";
import { finishExpiredFocus } from "./service";

/**
 * Close focus blocks that ran out while the app was closed and tell the user:
 * "take a break", or "task done" when its planned time is reached.
 * Returns how many notifications went out.
 */
export async function sendFocusUpdates(now: Date): Promise<number> {
  const finished = await finishExpiredFocus(now);
  let sent = 0;
  for (const block of finished) {
    try {
      const settings = await getSettings(block.userId);
      const kind = block.completed ? "focus_done" : "focus_break";
      const message = await composeMessage({
        persona: settings.persona,
        language: settings.language,
        intensity: settings.intensity,
        kind,
        tone: 1,
        firstName: await firstNameOf(block.userId),
        tasks: [{ title: block.taskTitle, subject: block.subject }],
        recentSkips: 0,
        focus: { minutes: block.minutes, breakMinutes: block.breakMinutes },
      });
      await deliverNotification({
        userId: block.userId,
        taskIds: [],
        kind,
        level: 1,
        message,
        url: `/focus/${block.taskId}`,
        tag: `focus-${block.taskId}`,
      });
      sent++;
    } catch (error) {
      console.error(`[focus] notifying user ${block.userId} failed`, error);
    }
  }
  return sent;
}
