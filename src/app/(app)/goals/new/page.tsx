import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/layout/page-header";
import { requireUser } from "@/features/auth/server/session";
import { GoalPlanner } from "@/features/goals/components/goal-planner";
import { getSettings } from "@/features/settings/server/queries";
import { listSubjects } from "@/features/tasks/server/subjects";
import { addDays, todayIn } from "@/lib/time";

export const metadata = { title: "New goal" };

export default function NewGoalPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewGoal />
    </Suspense>
  );
}

async function NewGoal() {
  const user = await requireUser();
  const [settings, subjects] = await Promise.all([getSettings(user.id), listSubjects(user.id)]);
  return (
    <>
      <PageHeader
        title="New goal"
        subtitle="Tell me the target and the deadline. I'll plan the sessions."
      />
      <GoalPlanner subjects={subjects} defaultDeadline={addDays(todayIn(settings.timezone), 14)} />
    </>
  );
}
