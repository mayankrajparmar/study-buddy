import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/features/auth/server/session";
import { GoalCard } from "@/features/goals/components/goal-card";
import { listGoals } from "@/features/goals/server/service";

export const metadata = { title: "Goals" };

export default function GoalsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Goals />
    </Suspense>
  );
}

async function Goals() {
  const user = await requireUser();
  const goals = await listGoals(user.id);
  return (
    <>
      <PageHeader
        title="Goals"
        subtitle="Big targets, broken into daily sessions."
        action={
          <Button asChild size="sm">
            <Link href="/goals/new">
              <Plus aria-hidden /> New goal
            </Link>
          </Button>
        }
      />
      {goals.length === 0 ? (
        <div className="border-line-strong rounded-lg border border-dashed p-6 text-center">
          <h2 className="font-display text-lg font-bold">No goals yet</h2>
          <p className="text-fg-muted mt-1 text-sm">
            Add a goal with a deadline and Study Buddy will plan the sessions for you.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </ul>
      )}
    </>
  );
}
