"use client";

import { Bell, CalendarDays, ChartColumn, ListChecks, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/today", label: "Today", icon: ListChecks },
  { href: "/plan", label: "Plan", icon: CalendarDays },
  { href: "/progress", label: "Progress", icon: ChartColumn },
  { href: "/notifications", label: "Alerts", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings },
];

/** Pages under a tab that live at their own URL (e.g. Focus belongs to Today). */
const SECTIONS: Record<string, string> = {
  "/focus": "/today",
  "/goals": "/plan",
  "/revision": "/progress",
  "/reports": "/progress",
};

function activeTab(pathname: string): string | null {
  const top = `/${pathname.split("/")[1] ?? ""}`;
  return SECTIONS[top] ?? (ITEMS.some((i) => i.href === top) ? top : null);
}

/** The tab bar. Reads the URL, so the app layout renders it inside Suspense. */
export function BottomNav() {
  return <BottomNavBar active={activeTab(usePathname())} />;
}

/** Same bar with no tab highlighted: the Suspense fallback while the URL is unknown. */
export function BottomNavBar({ active }: { active: string | null }) {
  return (
    <nav
      aria-label="Main"
      className="border-line bg-surface pb-safe fixed inset-x-0 bottom-0 z-30 border-t"
    >
      <ul className="mx-auto flex max-w-lg">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const current = active === href;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "font-display relative flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors duration-150",
                  current ? "text-accent-text" : "text-fg-muted hover:text-fg",
                )}
              >
                {current ? (
                  <span aria-hidden className="bg-amber absolute top-0 h-0.5 w-10 rounded-full" />
                ) : null}
                <Icon className="size-5" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
