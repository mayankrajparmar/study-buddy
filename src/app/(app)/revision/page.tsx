import { BookOpenCheck } from "lucide-react";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/layout/page-header";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/features/auth/server/session";
import { quizAvailable } from "@/features/quiz/server/generate";
import { AddTopicForm } from "@/features/revision/components/add-topic-form";
import { DueList, RemoveButton } from "@/features/revision/components/revision-list";
import { reviewLabel } from "@/features/revision/schedule";
import { listRevision } from "@/features/revision/server/service";
import { getSettings } from "@/features/settings/server/queries";
import { listSubjects } from "@/features/tasks/server/subjects";
import { formatDayLabel, todayIn } from "@/lib/time";

export const metadata = { title: "Revision" };

export default function RevisionPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Revision />
    </Suspense>
  );
}

async function Revision() {
  const user = await requireUser();
  const settings = await getSettings(user.id);
  const today = todayIn(settings.timezone);
  const [{ due, upcoming, finished }, subjects] = await Promise.all([
    listRevision(user.id, today),
    listSubjects(user.id),
  ]);
  const quizEnabled = quizAvailable();

  return (
    <>
      <PageHeader
        title="Revision"
        subtitle="Topics come back 1, 3, 7 and 14 days after you study them."
      />
      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-bold">Due today</h2>
          {due.length === 0 ? (
            <Card className="flex items-center gap-3">
              <BookOpenCheck className="text-accent-text size-6 shrink-0" aria-hidden />
              <CardDescription>
                Nothing to revise today. Tap <strong>Revise later</strong> on a finished task to add
                it.
              </CardDescription>
            </Card>
          ) : (
            <DueList items={due} today={today} quizEnabled={quizEnabled} />
          )}
          {!quizEnabled && due.length > 0 ? (
            <p className="text-fg-muted text-xs">
              Quizzes need an AI key. Add one in your deployment to get Quiz me.
            </p>
          ) : null}
        </section>

        <AddTopicForm today={today} subjects={subjects} />

        {upcoming.length > 0 ? (
          <Card className="flex flex-col gap-3">
            <CardTitle>Coming up</CardTitle>
            <ul className="flex flex-col">
              {upcoming.map((item) => (
                <li
                  key={item.id}
                  className="border-line flex items-center gap-3 border-t py-2 first:border-t-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.topic}</p>
                    <p className="text-fg-muted text-xs">
                      {reviewLabel(item.stage)} on {formatDayLabel(item.nextReviewOn!)}
                    </p>
                  </div>
                  <RemoveButton id={item.id} topic={item.topic} />
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        {finished > 0 ? (
          <p className="text-fg-muted text-center text-sm">
            {finished} topic{finished === 1 ? "" : "s"} fully revised.
          </p>
        ) : null}
      </div>
    </>
  );
}
