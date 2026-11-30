import { formatDayLabel } from "@/lib/time";
import type { WeekRate } from "../stats";

/** Eight bars, one per week, showing the share of planned tasks that got done. */
export function WeeklyChart({ weeks }: { weeks: WeekRate[] }) {
  return (
    <figure className="flex flex-col gap-3">
      <div className="flex h-40 items-end gap-2" role="list" aria-label="Weekly completion rate">
        {weeks.map((week, i) => {
          const percent = week.rate === null ? null : Math.round(week.rate * 100);
          const current = i === weeks.length - 1;
          return (
            <div
              key={week.weekStart}
              role="listitem"
              aria-label={`Week of ${formatDayLabel(week.weekStart)}: ${percent === null ? "nothing planned" : `${percent}% done, ${week.done} of ${week.planned}`}`}
              className="flex h-full flex-1 flex-col items-center justify-end gap-1"
            >
              <span className="text-fg-muted text-xs">
                {percent === null ? "–" : `${percent}%`}
              </span>
              <div
                className={
                  current ? "bg-amber w-full rounded-t-sm" : "bg-line-strong w-full rounded-t-sm"
                }
                style={{ height: `${Math.max(percent ?? 0, percent === null ? 0 : 3)}%` }}
              />
            </div>
          );
        })}
      </div>
      <figcaption className="text-fg-muted flex justify-between text-xs">
        <span>{formatDayLabel(weeks[0].weekStart)}</span>
        <span>This week</span>
      </figcaption>
    </figure>
  );
}
