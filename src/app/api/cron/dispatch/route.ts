import { timingSafeEqual } from "node:crypto";
import { runDispatch } from "@/features/reminders/server/dispatcher";
import { env } from "@/lib/env";

/**
 * Called every minute by an external cron (cron-job.org) with
 * `Authorization: Bearer <CRON_SECRET>`. GET and POST both work, so any
 * cron service's default method is fine.
 */
function authorized(request: Request): boolean {
  const header = request.headers.get("authorization") ?? "";
  const given = Buffer.from(header.replace(/^Bearer\s+/i, ""));
  const expected = Buffer.from(env().CRON_SECRET);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function handle(request: Request) {
  if (!authorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const summary = await runDispatch(new Date());
  return Response.json(summary, { headers: { "Cache-Control": "no-store" } });
}

export const GET = handle;
export const POST = handle;
