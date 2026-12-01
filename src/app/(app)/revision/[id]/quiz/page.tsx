import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/layout/page-header";
import { requireUser } from "@/features/auth/server/session";
import { Quiz } from "@/features/quiz/components/quiz";
import { quizAvailable } from "@/features/quiz/server/generate";
import { getRevisionItem } from "@/features/revision/server/service";
import { getSettings } from "@/features/settings/server/queries";
import { todayIn } from "@/lib/time";

export const metadata = { title: "Quiz" };

export default function QuizPage(props: PageProps<"/revision/[id]/quiz">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <QuizScreen params={props.params} />
    </Suspense>
  );
}

async function QuizScreen({ params }: { params: PageProps<"/revision/[id]/quiz">["params"] }) {
  const user = await requireUser();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !quizAvailable()) notFound();
  const [item, settings] = await Promise.all([getRevisionItem(user.id, id), getSettings(user.id)]);
  if (!item) notFound();
  const due = item.nextReviewOn !== null && item.nextReviewOn <= todayIn(settings.timezone);

  return (
    <>
      <PageHeader title="Quiz" subtitle={item.topic} />
      <Quiz itemId={item.id} canMarkReviewed={due} />
    </>
  );
}
