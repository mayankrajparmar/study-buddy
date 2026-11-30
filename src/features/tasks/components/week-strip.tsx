import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type DayCount = { date: string; total: number; done: number };

const WEEKDAY = new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "UTC" });
const DAY_MONTH = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

function weekLabel(from: string, to: string) {
  const at = (date: string) => new Date(`${date}T00:00:00Z`);
  return `${DAY_MONTH.format(at(from))} – ${DAY_MONTH.format(at(to))}`;
}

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
  prevDate,
  nextDate,
}: {
  days: DayCount[];
  selected: string;
  today: string;
  /** Day to jump to for the previous / next week; null at the ends of the range. */
  prevDate: string | null;
  nextDate: string | null;
}) {
  return (
    <nav aria-label="Pick a day" className="mb-6">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="font-display text-fg-muted text-sm font-semibold">
          {weekLabel(days[0].date, days[days.length - 1].date)}
        </span>
        <div className="flex gap-1">
          <WeekArrow date={prevDate} label="Previous week" icon={ChevronLeft} />
          <WeekArrow date={nextDate} label="Next week" icon={ChevronRight} />
        </div>
      </div>
      <ul className="-mx-4 flex gap-1.5 overflow-x-auto px-4">
        {days.map(({ date, total, done }) => {
          const { weekday, day } = parts(date);
          const isSelected = date === selected;
          return (
            <li key={date}>
              <Link
                href={`/plan?date=${date}`}
                aria-current={isSelected ? "date" : undefined}
                className={cn(
                  "flex h-20 w-11 shrink-0 flex-col items-center justify-center gap-0.5 rounded-md border transition-colors duration-150",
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

function WeekArrow({
  date,
  label,
  icon: Icon,
}: {
  date: string | null;
  label: string;
  icon: typeof ChevronLeft;
}) {
  const className = "flex h-20 w-7 shrink-0 items-center justify-center rounded-md text-fg-muted";
  if (!date)
    return (
      <span className={cn(className, "opacity-30")} aria-hidden>
        <Icon className="size-5" />
      </span>
    );
  return (
    <Link
      href={`/plan?date=${date}`}
      aria-label={label}
      className={cn(className, "hover:bg-surface-raised hover:text-fg")}
    >
      <Icon className="size-5" aria-hidden />
    </Link>
  );
}
