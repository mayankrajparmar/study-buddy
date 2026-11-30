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

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="border-line bg-surface pb-safe fixed inset-x-0 bottom-0 z-30 border-t"
    >
      <ul className="mx-auto flex max-w-lg">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "font-display relative flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors duration-150",
                  active ? "text-accent-text" : "text-fg-muted hover:text-fg",
                )}
              >
                {active ? (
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
