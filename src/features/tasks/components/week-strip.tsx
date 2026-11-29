import Link from "next/link";
import { cn } from "@/lib/utils";

export type DayCount = { date: string; total: number; done: number };

const WEEKDAY = new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "UTC" });

function parts(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return { weekday: WEEKDAY.format(utc), day: d };
}

/** Seven-day picker for the Plan tab. Selection lives in the URL (?date=). */
export function WeekStrip({
  days,
  selected,
  today,
}: {
  days: DayCount[];
  selected: string;
  today: string;
}) {
  return (
    <nav aria-label="Pick a day" className="-mx-4 mb-6 overflow-x-auto px-4">
      <ul className="flex gap-2">
        {days.map(({ date, total, done }) => {
          const { weekday, day } = parts(date);
          const isSelected = date === selected;
          return (
            <li key={date}>
              <Link
                href={`/plan?date=${date}`}
                aria-current={isSelected ? "date" : undefined}
                className={cn(
                  "flex h-20 w-14 flex-col items-center justify-center gap-0.5 rounded-md border transition-colors duration-150",
                  isSelected
                    ? "border-amber bg-amber-subtle"
                    : "border-line bg-surface hover:bg-surface-raised",
                )}
              >
                <span className="font-display text-fg-muted text-xs font-semibold">
                  {date === today ? "Today" : weekday}
                </span>
                <span className="font-display text-lg font-bold">{day}</span>
                <span className="text-fg-muted text-xs">{total ? `${done}/${total}` : "–"}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
