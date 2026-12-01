import { BookOpenCheck, CheckCheck, Flame, Timer, Trophy, X } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { addDays, formatDayLabel } from "@/lib/time";
import { formatFocusTime } from "../week";

export type ReportCardData = {
  weekStart: string;
  planned: number;
  done: number;
  missed: number;
  bestSubject: string | null;
  streak: number;
  focusMinutes: number;
  revisions: number;
  message?: string | null;
};

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="bg-surface-raised flex items-center gap-3 rounded-md p-3">
      <span className="text-accent-text shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="font-display truncate font-bold">{value}</p>
        <p className="text-fg-muted text-xs">{label}</p>
      </div>
    </div>
  );
}

/** One week's report card: the persona's message (when written) and the numbers. */
export function ReportCard({ report, title }: { report: ReportCardData; title?: string }) {
  const rate = report.planned > 0 ? Math.round((report.done / report.planned) * 100) : null;
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-bold">
          {title ??
            `${formatDayLabel(report.weekStart)} – ${formatDayLabel(addDays(report.weekStart, 6))}`}
        </h2>
        {rate !== null ? (
          <span className="font-display text-accent-text text-2xl font-extrabold">{rate}%</span>
        ) : null}
      </div>
      {report.message ? <p className="leading-relaxed">{report.message}</p> : null}
      <div className="grid grid-cols-2 gap-2">
        <Stat
          icon={<CheckCheck className="size-5" aria-hidden />}
          label="Done"
          value={`${report.done} of ${report.planned}`}
        />
        <Stat
          icon={<X className="size-5" aria-hidden />}
          label="Missed"
          value={String(report.missed)}
        />
        <Stat
          icon={<Trophy className="size-5" aria-hidden />}
          label="Best subject"
          value={report.bestSubject ?? "–"}
        />
        <Stat
          icon={<Timer className="size-5" aria-hidden />}
          label="Focused"
          value={report.focusMinutes ? formatFocusTime(report.focusMinutes) : "–"}
        />
        <Stat
          icon={<BookOpenCheck className="size-5" aria-hidden />}
          label="Topics revised"
          value={String(report.revisions)}
        />
        <Stat
          icon={<Flame className="size-5" aria-hidden />}
          label="Streak"
          value={`${report.streak} day${report.streak === 1 ? "" : "s"}`}
        />
      </div>
    </Card>
  );
}
