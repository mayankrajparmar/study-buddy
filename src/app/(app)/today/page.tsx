import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/layout/page-header";
import { BookOpenCheck, ChevronRight } from "lucide-react";
import Link from "next/link";
import { MissedReview } from "@/features/coach/components/missed-review";
import { dueTopics } from "@/features/revision/server/service";
import { getMissedReview } from "@/features/coach/server/recovery";
import { requireUser } from "@/features/auth/server/session";
import { renderTemplate } from "@/features/messages/render";
import { getSettings } from "@/features/settings/server/queries";
import { TaskList } from "@/features/tasks/components/task-list";
import { listTasksForDate } from "@/features/tasks/server/queries";
import { listSubjects } from "@/features/tasks/server/subjects";
import { formatDayLabel, todayIn } from "@/lib/time";
import { firstName } from "@/features/auth/names";

export const metadata = { title: "Today" };

export default function TodayPage({ searchParams }: PageProps<"/today">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Today searchParams={searchParams} />
    </Suspense>
  );
}

async function Today({ searchParams }: { searchParams: PageProps<"/today">["searchParams"] }) {
  const user = await requireUser();
  const settings = await getSettings(user.id);
  if (!settings.onboarded) redirect("/setup");

  const today = todayIn(settings.timezone);
  const [tasks, subjects, params, missed, revise] = await Promise.all([
    listTasksForDate(user.id, today),
    listSubjects(user.id),
    searchParams,
    getMissedReview(user.id),
    dueTopics(user.id, today),
  ]);
  const highlight = typeof params.task === "string" ? params.task : undefined;

  const greeting = renderTemplate({
    persona: settings.persona,
    language: settings.language,
    intensity: settings.intensity,
    kind: "greeting",
    tone: 1,
    firstName: firstName(user.name),
    tasks: [],
    recentSkips: 0,
  });

  return (
    <>
      <PageHeader title="Today" subtitle={formatDayLabel(today)} />
      <MissedReview items={missed} autoOpen={params.review === "missed"} />
      <div className="border-line bg-surface mb-6 rounded-lg border p-4">
        <p className="font-display text-base font-bold">{greeting.title}</p>
        <p className="text-fg-muted">{greeting.body}</p>
      </div>
      {revise.length > 0 ? (
        <Link
          href="/revision"
          className="border-line bg-surface hover:bg-surface-raised mb-6 flex items-center gap-3 rounded-lg border p-4"
        >
          <BookOpenCheck className="text-accent-text size-6 shrink-0" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold">
              {revise.length} topic{revise.length === 1 ? "" : "s"} to revise today
            </p>
            <p className="text-fg-muted truncate text-sm">
              {revise.map((r) => r.topic).join(", ")}
            </p>
          </div>
          <ChevronRight className="text-fg-muted size-5" aria-hidden />
        </Link>
      ) : null}
      <TaskList
        focusable
        tasks={tasks}
        date={today}
        subjects={subjects}
        defaultIntervalHours={settings.defaultIntervalHours}
        highlightId={highlight}
        emptyTitle="Nothing planned for today"
        emptyBody="Add a task with the + button, or plan tomorrow from the Plan tab."
      />
    </>
  );
}
