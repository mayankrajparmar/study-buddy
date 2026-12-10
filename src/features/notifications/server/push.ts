import "server-only";
import { chooseQuote } from "@/features/quotes/server/service";
import { getSettings } from "@/features/settings/server/queries";
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db/client";
import { sendWebPush } from "@/lib/push/web-push";
import { createActionToken } from "@/lib/security/action-token";
import type { ComposedMessage, MessageKind } from "@/features/messages/types";

export type SubscriptionInput = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  userAgent?: string | null;
};

export async function saveSubscription(userId: string, sub: SubscriptionInput): Promise<void> {
  await db()
    .insert(schema.pushSubscriptions)
    .values({
      userId,
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
      userAgent: sub.userAgent ?? null,
    })
    .onConflictDoUpdate({
      target: schema.pushSubscriptions.endpoint,
      set: {
        userId,
        p256dh: sub.keys.p256dh,
        auth: sub.keys.auth,
        userAgent: sub.userAgent ?? null,
      },
    });
}

export async function removeSubscription(userId: string, endpoint: string): Promise<void> {
  await db()
    .delete(schema.pushSubscriptions)
    .where(
      and(
        eq(schema.pushSubscriptions.userId, userId),
        eq(schema.pushSubscriptions.endpoint, endpoint),
      ),
    );
}

export async function countSubscriptions(userId: string): Promise<number> {
  const [row] = await db()
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.pushSubscriptions)
    .where(eq(schema.pushSubscriptions.userId, userId));
  return row?.n ?? 0;
}

/** The payload the service worker turns into a notification. */
export type PushPayload = {
  title: string;
  body: string;
  tag: string;
  url: string;
  taskIds: string[];
  notificationId: string;
  token: string;
  /** Which buttons to show. */
  actions: { action: "done" | "snooze" | "skip"; title: string }[];
};

const SINGLE_ACTIONS: PushPayload["actions"] = [
  { action: "done", title: "Done" },
  { action: "snooze", title: "Snooze 1 h" },
  { action: "skip", title: "Can't today" },
];
const GROUP_ACTIONS: PushPayload["actions"] = [{ action: "snooze", title: "Snooze all 1 h" }];

/**
 * Record a notification and push it to every device of the user.
 * Dead subscriptions are removed. Returns how many devices received it.
 */
export async function deliverNotification(input: {
  userId: string;
  taskIds: string[];
  kind: MessageKind;
  level: number;
  message: ComposedMessage;
  /** Where tapping the notification opens; defaults to Today (or the task). */
  url?: string;
  /** Device tag; a newer notification with the same tag replaces the older one. */
  tag?: string;
}): Promise<{ notificationId: string; delivered: number }> {
  const settings = await getSettings(input.userId);
  const quote = settings.quotes
    ? await chooseQuote(input.userId, settings.language, input.message.quote)
    : null;

  const [record] = await db()
    .insert(schema.notifications)
    .values({
      userId: input.userId,
      taskIds: input.taskIds,
      kind: input.kind,
      level: input.level,
      title: input.message.title,
      body: input.message.body,
      quote,
      source: input.message.source,
      provider: input.message.provider ?? null,
    })
    .returning({ id: schema.notifications.id });

  const subs = await db()
    .select()
    .from(schema.pushSubscriptions)
    .where(eq(schema.pushSubscriptions.userId, input.userId));

  const payload: PushPayload = {
    title: input.message.title,
    body: quote ? `${input.message.body}\n\n“${quote}”` : input.message.body,
    // One notification per task (or group) on the device: repeats replace the old one.
    tag:
      input.tag ?? (input.taskIds.length === 1 ? `task-${input.taskIds[0]}` : `group-${record.id}`),
    url: input.url ?? (input.taskIds.length === 1 ? `/today?task=${input.taskIds[0]}` : "/today"),
    taskIds: input.taskIds,
    notificationId: record.id,
    token: createActionToken(input.userId, input.taskIds),
    actions:
      input.taskIds.length === 0 ? [] : input.taskIds.length === 1 ? SINGLE_ACTIONS : GROUP_ACTIONS,
  };

  const results = await Promise.all(subs.map((sub) => sendWebPush(sub, payload)));
  const gone = subs.filter((_, i) => {
    const r = results[i];
    return !r.ok && r.gone;
  });
  const okIds = subs.filter((_, i) => results[i].ok).map((s) => s.id);
  results.forEach((r, i) => {
    if (!r.ok && !r.gone) console.warn(`[push] delivery to ${subs[i].id} failed: ${r.error}`);
  });

  if (gone.length) {
    await db()
      .delete(schema.pushSubscriptions)
      .where(
        inArray(
          schema.pushSubscriptions.id,
          gone.map((s) => s.id),
        ),
      );
  }
  if (okIds.length) {
    await db()
      .update(schema.pushSubscriptions)
      .set({ lastSuccessAt: new Date() })
      .where(inArray(schema.pushSubscriptions.id, okIds));
  }
  await db()
    .update(schema.notifications)
    .set({ delivered: okIds.length })
    .where(eq(schema.notifications.id, record.id));

  return { notificationId: record.id, delivered: okIds.length };
}

/** Reminder notifications sent since an instant (for the daily cap). */
export async function countRemindersSince(userId: string, since: Date): Promise<number> {
  const [row] = await db()
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.notifications)
    .where(
      and(
        eq(schema.notifications.userId, userId),
        gte(schema.notifications.sentAt, since),
        inArray(schema.notifications.kind, ["start", "repeat", "shout", "grouped"]),
      ),
    );
  return row?.n ?? 0;
}

/** How many past notifications the AI sees, so it doesn't repeat itself. */
export const RECENT_FOR_VARIETY = 6;

/** The user's latest notifications, newest first. */
export async function recentNotifications(
  userId: string,
  limit = RECENT_FOR_VARIETY,
): Promise<{ title: string; body: string; quote: string | null }[]> {
  return db()
    .select({
      title: schema.notifications.title,
      body: schema.notifications.body,
      quote: schema.notifications.quote,
    })
    .from(schema.notifications)
    .where(eq(schema.notifications.userId, userId))
    .orderBy(desc(schema.notifications.sentAt))
    .limit(limit);
}

export async function recordNotificationAction(
  userId: string,
  notificationId: string,
  action: "done" | "snooze" | "skip" | "opened",
): Promise<void> {
  await db()
    .update(schema.notifications)
    .set({ action })
    .where(
      and(eq(schema.notifications.id, notificationId), eq(schema.notifications.userId, userId)),
    );
}

export type NotificationView = {
  id: string;
  title: string;
  body: string;
  quote: string | null;
  kind: string;
  source: "template" | "ai";
  sentAt: string;
  action: string | null;
  delivered: number;
};

export async function listRecentNotifications(
  userId: string,
  limit = 50,
): Promise<NotificationView[]> {
  const rows = await db()
    .select()
    .from(schema.notifications)
    .where(eq(schema.notifications.userId, userId))
    .orderBy(desc(schema.notifications.sentAt))
    .limit(limit);
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    body: r.body,
    quote: r.quote,
    kind: r.kind,
    source: r.source,
    sentAt: r.sentAt.toISOString(),
    action: r.action,
    delivered: r.delivered,
  }));
}

/** Clear the user's alert history. */
export async function clearNotifications(userId: string): Promise<number> {
  const rows = await db()
    .delete(schema.notifications)
    .where(eq(schema.notifications.userId, userId))
    .returning({ id: schema.notifications.id });
  return rows.length;
}
