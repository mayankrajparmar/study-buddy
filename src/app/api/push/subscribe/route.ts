import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/features/auth/server/auth";
import { removeSubscription, saveSubscription } from "@/features/notifications/server/push";

const subscriptionSchema = z.object({
  endpoint: z.url(),
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
});

async function currentUserId(): Promise<string | null> {
  const session = await auth().api.getSession({ headers: await headers() });
  return session?.user.id ?? null;
}

/** Save this device's push subscription. */
export async function POST(request: Request) {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = subscriptionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid subscription" }, { status: 400 });

  await saveSubscription(userId, { ...parsed.data, userAgent: request.headers.get("user-agent") });
  return Response.json({ ok: true });
}

/** Forget this device's push subscription. */
export async function DELETE(request: Request) {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { endpoint?: unknown } | null;
  if (typeof body?.endpoint !== "string")
    return Response.json({ error: "Missing endpoint" }, { status: 400 });

  await removeSubscription(userId, body.endpoint);
  return Response.json({ ok: true });
}
