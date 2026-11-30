"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/features/auth/server/session";
import { clearNotifications } from "./server/push";

export async function clearNotificationsAction(): Promise<{ ok: true; message: string }> {
  const user = await requireUser();
  const count = await clearNotifications(user.id);
  refresh();
  return { ok: true, message: `Cleared ${count} alert${count === 1 ? "" : "s"}` };
}
