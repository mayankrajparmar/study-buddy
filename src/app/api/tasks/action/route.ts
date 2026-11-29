import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/features/auth/server/auth";
import { recordNotificationAction } from "@/features/notifications/server/push";
import { applyTaskAction } from "@/features/tasks/server/service";
import { verifyActionToken } from "@/lib/security/action-token";

/**
 * Notification button handler, called by the service worker.
 * Authorised by the signed token in the notification, or by the session.
 */
const bodySchema = z.object({
  action: z.enum(["done", "snooze", "skip", "opened"]),
  taskIds: z.array(z.uuid()).max(50),
  notificationId: z.uuid().optional(),
  token: z.string().optional(),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const { action, taskIds, notificationId, token } = parsed.data;

  let userId: string | null = null;
  const claims = token ? verifyActionToken(token) : null;
  if (claims && taskIds.every((id) => claims.tids.includes(id))) {
    userId = claims.uid;
  } else {
    const session = await auth().api.getSession({ headers: await headers() });
    userId = session?.user.id ?? null;
  }
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const changed = action === "opened" ? 0 : await applyTaskAction(userId, taskIds, action);
  if (notificationId) await recordNotificationAction(userId, notificationId, action);
  return Response.json({ ok: true, changed });
}
