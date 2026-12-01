import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/layout/page-header";
import { requireUser } from "@/features/auth/server/session";
import { FocusTimer } from "@/features/focus/components/focus-timer";
import { getFocusView } from "@/features/focus/server/service";
import { tasksInRevision } from "@/features/revision/server/service";

export const metadata = { title: "Focus" };

export default function FocusPage(props: PageProps<"/focus/[taskId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Focus params={props.params} />
    </Suspense>
  );
}

async function Focus({ params }: { params: PageProps<"/focus/[taskId]">["params"] }) {
  const user = await requireUser();
  const { taskId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(taskId)) notFound();
  const view = await getFocusView(user.id, taskId);
  if (!view) notFound();
  const inRevision = (await tasksInRevision([taskId])).has(taskId);

  return (
    <>
      <PageHeader title="Focus" subtitle="One block at a time. Phone face down." />
      <FocusTimer
        task={view.task}
        focusedMinutes={view.focusedMinutes}
        inRevision={inRevision}
        latest={
          view.latest
            ? {
                ...view.latest,
                startedAt: view.latest.startedAt.toISOString(),
                endedAt: view.latest.endedAt?.toISOString() ?? null,
              }
            : null
        }
      />
    </>
  );
}
