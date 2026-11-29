import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { env } from "@/lib/env";

export type PushTarget = { endpoint: string; p256dh: string; auth: string };

export type PushResult = { ok: true } | { ok: false; gone: boolean; error: string };

let configured = false;

function configure() {
  if (configured) return;
  const config = env();
  setVapidDetails(
    config.VAPID_SUBJECT,
    config.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    config.VAPID_PRIVATE_KEY,
  );
  configured = true;
}

/** Send one Web Push message. `gone` means the subscription is dead and should be deleted. */
export async function sendWebPush(
  target: PushTarget,
  payload: unknown,
  ttlSeconds = 60 * 60,
): Promise<PushResult> {
  try {
    configure();
    await sendNotification(
      { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
      JSON.stringify(payload),
      { TTL: ttlSeconds, urgency: "high" },
    );
    return { ok: true };
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    return {
      ok: false,
      gone: status === 404 || status === 410,
      error: `${status ?? "network"}: ${(error as Error).message}`,
    };
  }
}
