import { Bot, Check, MoonStar, MousePointerClick, X } from "lucide-react";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/layout/page-header";
import { requireUser } from "@/features/auth/server/session";
import { ClearAlertsButton } from "@/features/notifications/components/clear-alerts-button";
import { listRecentNotifications } from "@/features/notifications/server/push";
import { getSettings } from "@/features/settings/server/queries";

export const metadata = { title: "Alerts" };

const ACTION_LABELS = {
  done: { label: "Marked done", icon: Check },
  snooze: { label: "Snoozed", icon: MoonStar },
  skip: { label: "Can't today", icon: X },
  opened: { label: "Opened", icon: MousePointerClick },
} as const;

export default function NotificationsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Notifications />
    </Suspense>
  );
}

async function Notifications() {
  const user = await requireUser();
  const [settings, items] = await Promise.all([
    getSettings(user.id),
    listRecentNotifications(user.id),
  ]);
  const format = new Intl.DateTimeFormat("en-IN", {
    timeZone: settings.timezone,
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <>
      <PageHeader title="Alerts" subtitle="Your last 50 reminders" />
      {items.length === 0 ? (
        <div className="border-line-strong rounded-lg border border-dashed p-6 text-center">
          <h2 className="font-display text-lg font-bold">No reminders yet</h2>
          <p className="text-fg-muted mt-1 text-sm">
            They&apos;ll show up here once your tasks start reminding you.
          </p>
        </div>
      ) : (
        <>
          <ClearAlertsButton count={items.length} />
          <ul className="flex flex-col gap-3">
            {items.map((item) => {
              const action = item.action
                ? ACTION_LABELS[item.action as keyof typeof ACTION_LABELS]
                : null;
              return (
                <li key={item.id} className="border-line bg-surface rounded-lg border p-4">
                  <div className="text-fg-muted flex items-center justify-between gap-3 text-sm">
                    <time dateTime={item.sentAt}>{format.format(new Date(item.sentAt))}</time>
                    {item.source === "ai" ? (
                      <span className="inline-flex items-center gap-1">
                        <Bot className="size-4" aria-hidden /> AI
                      </span>
                    ) : null}
                  </div>
                  <p className="font-display mt-1 font-bold">{item.title}</p>
                  <p className="text-fg-muted">{item.body}</p>
                  {item.quote ? (
                    <p className="border-amber text-fg mt-2 border-l-2 pl-3 text-sm italic">
                      “{item.quote}”
                    </p>
                  ) : null}
                  <div className="text-fg-muted mt-2 flex flex-wrap gap-3 text-sm">
                    {action ? (
                      <span className="inline-flex items-center gap-1">
                        <action.icon className="size-4" aria-hidden /> {action.label}
                      </span>
                    ) : null}
                    {item.delivered === 0 ? (
                      <span>Not delivered: no device had notifications on</span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
