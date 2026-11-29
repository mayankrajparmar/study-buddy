import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

/**
 * Signed tokens for notification buttons. The service worker sends the token
 * back with Done / Snooze / Can't today, so the buttons work even if the
 * session cookie isn't available to the worker.
 */

type ActionClaims = { uid: string; tids: string[]; exp: number };

const TOKEN_TTL_MS = 36 * 60 * 60 * 1000; // a notification stays actionable for 36 h

function sign(data: string): string {
  return createHmac("sha256", `action-token:${env().BETTER_AUTH_SECRET}`)
    .update(data)
    .digest("base64url");
}

export function createActionToken(userId: string, taskIds: string[], now = Date.now()): string {
  const claims: ActionClaims = { uid: userId, tids: taskIds, exp: now + TOKEN_TTL_MS };
  const data = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return `${data}.${sign(data)}`;
}

/** The claims if the token is genuine and unexpired, else null. */
export function verifyActionToken(token: string, now = Date.now()): ActionClaims | null {
  const [data, signature] = token.split(".");
  if (!data || !signature) return null;
  const expected = Buffer.from(sign(data));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const claims = JSON.parse(Buffer.from(data, "base64url").toString()) as ActionClaims;
    if (typeof claims.uid !== "string" || !Array.isArray(claims.tids) || claims.exp < now)
      return null;
    return claims;
  } catch {
    return null;
  }
}
