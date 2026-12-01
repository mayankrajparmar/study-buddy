import { BookOpenCheck, Flame, ScrollText, Snowflake, Target } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/layout/page-header";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/features/auth/server/session";
import { listGoals } from "@/features/goals/server/service";
import { WeeklyChart } from "@/features/progress/components/weekly-chart";
import { dayCounts, HISTORY_DAYS, missesBySubject } from "@/features/progress/server/queries";
import { computeStreak, typicalDailyCapacity, weeklyCompletion } from "@/features/progress/stats";
import { getSettings } from "@/features/settings/server/queries";
import { addDays, formatDayLabel, todayIn } from "@/lib/time";

export const metadata = { title: "Progress" };

export default function ProgressPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Progress />
    </Suspense>
  );
}

async function Progress() {
  const user = await requireUser();
  const settings = await getSettings(user.id);
  const today = todayIn(settings.timezone);
  const from = addDays(today, -HISTORY_DAYS);
  const [days, misses, goals] = await Promise.all([
    dayCounts(user.id, from, today),
    missesBySubject(user.id, today),
    listGoals(user.id),
  ]);

  const streak = computeStreak(days, today, from);
  const weeks = weeklyCompletion(days, today);
  const capacity = typicalDailyCapacity(days, today);
  const activeGoals = goals.filter((g) => g.status === "active");
  const maxMisses = Math.max(1, ...misses.map((m) => m.missed));

  return (
    <>
      <PageHeader title="Progress" subtitle="How your plan is turning into done." />
      <div className="flex flex-col gap-4">
        <Card className="flex items-center gap-4">
          <Flame className="text-accent-text size-10 shrink-0" aria-hidden />
          <div>
            <p className="font-display text-[30px] leading-[38px] font-extrabold">
              {streak.current} day{streak.current === 1 ? "" : "s"}
            </p>
            <p className="text-fg-muted text-sm">
              Current streak · best {streak.best}
              {streak.current > 0 && !streak.todayCounted
                ? " · finish a task today to keep it"
                : ""}
            </p>
            {streak.freezeUsedOn ? (
              <p className="text-fg-muted mt-1 inline-flex items-center gap-1 text-sm">
                <Snowflake className="size-4" aria-hidden /> Freeze used on{" "}
                {formatDayLabel(streak.freezeUsedOn)}
              </p>
            ) : null}
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <CardTitle>Completion by week</CardTitle>
          <CardDescription>Share of planned tasks you finished, last 8 weeks.</CardDescription>
          <WeeklyChart weeks={weeks} />
          {capacity !== null ? (
            <p className="text-sm">
              You usually finish about <strong>{capacity}</strong> task{capacity === 1 ? "" : "s"} a
              day.
            </p>
          ) : null}
        </Card>

        <Card className="flex flex-col gap-3">
          <CardTitle>Missed by subject</CardTitle>
          <CardDescription>Last 30 days.</CardDescription>
          {misses.length === 0 ? (
            <p className="text-fg-muted text-sm">Nothing missed in the last 30 days.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {misses.map((row) => (
                <li key={row.subject} className="flex items-center gap-3">
                  <span className="w-28 shrink-0 truncate text-sm">{row.subject}</span>
                  <div className="bg-line h-2 flex-1 overflow-hidden rounded-full">
                    <div
                      className="bg-danger h-full rounded-full"
                      style={{ width: `${(row.missed / maxMisses) * 100}%` }}
                    />
                  </div>
                  <span className="w-6 text-right text-sm">{row.missed}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/reports"
            className="border-line bg-surface hover:bg-surface-raised flex items-center gap-3 rounded-lg border p-4"
          >
            <ScrollText className="text-accent-text size-5 shrink-0" aria-hidden />
            <span className="font-display text-sm font-bold">Report cards</span>
          </Link>
          <Link
            href="/revision"
            className="border-line bg-surface hover:bg-surface-raised flex items-center gap-3 rounded-lg border p-4"
          >
            <BookOpenCheck className="text-accent-text size-5 shrink-0" aria-hidden />
            <span className="font-display text-sm font-bold">Revision</span>
          </Link>
        </div>

        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <Target className="size-5" aria-hidden /> Goals
            </CardTitle>
            <Link href="/goals" className="text-accent-text text-sm font-semibold">
              {activeGoals.length ? "See all" : "Add a goal"}
            </Link>
          </div>
          {activeGoals.length === 0 ? (
            <CardDescription>
              No active goals. A goal with a deadline gets planned into daily sessions.
            </CardDescription>
          ) : (
            <ul className="flex flex-col gap-2">
              {activeGoals.slice(0, 3).map((goal) => (
                <li key={goal.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate">{goal.title}</span>
                  <span className="text-fg-muted">
                    {goal.done}/{goal.total}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
