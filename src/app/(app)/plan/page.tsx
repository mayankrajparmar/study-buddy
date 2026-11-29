import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/layout/page-header";
import { requireUser } from "@/features/auth/server/session";
import { getSettings } from "@/features/settings/server/queries";
import { CopyUnfinishedButton } from "@/features/tasks/components/copy-unfinished-button";
import { TaskList } from "@/features/tasks/components/task-list";
import { WeekStrip } from "@/features/tasks/components/week-strip";
import { countTasksByDate, listTasksForDate } from "@/features/tasks/server/queries";
import { listSubjects } from "@/features/tasks/server/subjects";
import { addDays, dateRange, formatDayLabel, todayIn } from "@/lib/time";

export const metadata = { title: "Plan" };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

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
  // Plan never goes into the past: today is the earliest day.
  const selected = requested < today ? today : requested;

  const weekEnd = addDays(today, 6);
  const stripEnd = selected > weekEnd ? selected : weekEnd;
  const [tasks, subjects, counts] = await Promise.all([
    listTasksForDate(user.id, selected),
    listSubjects(user.id),
    countTasksByDate(user.id, today, stripEnd),
  ]);

  const days = dateRange(today, weekEnd).map((date) => ({
    date,
    ...(counts.get(date) ?? { total: 0, done: 0 }),
  }));
  const title =
    selected === tomorrow ? "Tomorrow" : selected === today ? "Today" : formatDayLabel(selected);

  return (
    <>
      <PageHeader
        title="Plan"
        subtitle="Plan ahead so tomorrow starts with a list, not a question."
      />
      <WeekStrip days={days} selected={selected} today={today} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-[22px] leading-[30px] font-bold">
          {title}
          {selected !== today && selected !== tomorrow ? null : (
            <span className="text-fg-muted ml-2 text-sm font-normal">
              {formatDayLabel(selected)}
            </span>
          )}
        </h2>
        {selected === tomorrow ? <CopyUnfinishedButton /> : null}
      </div>
      <TaskList
        key={selected}
        tasks={tasks}
        date={selected}
        subjects={subjects}
        defaultIntervalHours={settings.defaultIntervalHours}
        emptyTitle={selected === tomorrow ? "Tomorrow is empty" : "Nothing planned yet"}
        emptyBody="Add tasks with the + button. Each one will remind you at its start time."
      />
    </>
  );
}
