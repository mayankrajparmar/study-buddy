import { Target, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/features/auth/server/session";
import { dayCounts } from "@/features/progress/server/queries";
import { isOverplanned, typicalDailyCapacity } from "@/features/progress/stats";
import { getSettings } from "@/features/settings/server/queries";
import { CopyUnfinishedButton } from "@/features/tasks/components/copy-unfinished-button";
import { DeleteDayButton } from "@/features/tasks/components/delete-day-button";
import { TaskList } from "@/features/tasks/components/task-list";
import { WeekStrip } from "@/features/tasks/components/week-strip";
import { countTasksByDate, listTasksForDate } from "@/features/tasks/server/queries";
import { listSubjects } from "@/features/tasks/server/subjects";
import { addDays, dateRange, formatDayLabel, todayIn } from "@/lib/time";

export const metadata = { title: "Plan" };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** How far back (to review or clean up) and ahead Plan can go, in weeks. */
const WEEKS_BACK = 8;
const WEEKS_AHEAD = 8;

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

export default function PlanPage({ searchParams }: PageProps<"/plan">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Plan searchParams={searchParams} />
    </Suspense>
  );
}

async function Plan({ searchParams }: { searchParams: PageProps<"/plan">["searchParams"] }) {
  const user = await requireUser();
  const settings = await getSettings(user.id);
  const today = todayIn(settings.timezone);
  const tomorrow = addDays(today, 1);

  const params = await searchParams;
  const requested =
    typeof params.date === "string" && DATE.test(params.date) ? params.date : tomorrow;
  const earliest = addDays(today, -7 * WEEKS_BACK);
  const latest = addDays(today, 7 * WEEKS_AHEAD + 6);
  const selected = requested < earliest ? earliest : requested > latest ? latest : requested;
  const isPast = selected < today;

  // The strip shows 7-day windows counted from today: this week is today + 0..6.
  const week = Math.floor(daysBetween(today, selected) / 7);
  const weekStart = addDays(today, 7 * week);
  const weekEnd = addDays(weekStart, 6);
  const [tasks, subjects, counts, history] = await Promise.all([
    listTasksForDate(user.id, selected),
    listSubjects(user.id),
    countTasksByDate(user.id, weekStart, weekEnd),
    dayCounts(user.id, addDays(today, -15), today),
  ]);
  const capacity = typicalDailyCapacity(history, today);
  const overplanned = isOverplanned(tasks.length, capacity);

  const days = dateRange(weekStart, weekEnd).map((date) => ({
    date,
    ...(counts.get(date) ?? { total: 0, done: 0 }),
  }));
  const yesterday = addDays(today, -1);
  const title =
    selected === tomorrow
      ? "Tomorrow"
      : selected === today
        ? "Today"
        : selected === yesterday
          ? "Yesterday"
          : formatDayLabel(selected);
  const named = [today, tomorrow, yesterday].includes(selected);

  return (
    <>
      <PageHeader
        title="Plan"
        subtitle="Plan ahead so tomorrow starts with a list, not a question."
        action={
          <Button asChild size="sm" variant="secondary">
            <Link href="/goals">
              <Target aria-hidden /> Goals
            </Link>
          </Button>
        }
      />
      <WeekStrip
        days={days}
        selected={selected}
        today={today}
        prevDate={week > -WEEKS_BACK ? addDays(weekStart, -1) : null}
        nextDate={week < WEEKS_AHEAD ? addDays(weekEnd, 1) : null}
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-[22px] leading-[30px] font-bold">
          {title}
          {!named ? null : (
            <span className="text-fg-muted ml-2 text-sm font-normal">
              {formatDayLabel(selected)}
            </span>
          )}
        </h2>
        {selected === tomorrow ? <CopyUnfinishedButton /> : null}
      </div>
      {isPast ? (
        <p className="text-fg-muted mb-4 text-sm">
          A past day. You can look back and delete tasks here, but not change them.
        </p>
      ) : capacity !== null ? (
        overplanned ? (
          <p className="border-amber bg-amber-subtle mb-4 flex items-start gap-2 rounded-md border p-3 text-sm">
            <TriangleAlert className="text-accent-text mt-0.5 size-4 shrink-0" aria-hidden />
            {tasks.length} tasks planned, but you usually finish about {capacity}. Consider moving
            some to another day.
          </p>
        ) : (
          <p className="text-fg-muted mb-4 text-sm">
            You usually finish about {capacity} tasks a day.
          </p>
        )
      ) : null}
      <TaskList
        key={selected}
        tasks={tasks}
        date={selected}
        subjects={subjects}
        defaultIntervalHours={settings.defaultIntervalHours}
        readOnly={isPast}
        focusable={selected === today}
        emptyTitle={
          isPast
            ? "Nothing on this day"
            : selected === tomorrow
              ? "Tomorrow is empty"
              : "Nothing planned yet"
        }
        emptyBody={
          isPast
            ? "No tasks were planned for this day."
            : "Add tasks with the + button. Each one will remind you at its start time."
        }
      />
      {tasks.length > 1 ? (
        <DeleteDayButton
          key={`delete-${selected}`}
          date={selected}
          count={tasks.length}
          label={named ? title.toLowerCase() : formatDayLabel(selected)}
        />
      ) : null}
    </>
  );
}
