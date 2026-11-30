"use client";

import { Archive, CheckCheck, Trash2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { InlineConfirm } from "@/components/ui/inline-confirm";
import { formatDayLabel } from "@/lib/time";
import { cn } from "@/lib/utils";
import { deleteGoalAction, setGoalStatusAction } from "../actions";
import type { GoalView } from "../server/service";

export function GoalCard({ goal }: { goal: GoalView }) {
  const [pending, startTransition] = useTransition();
  const percent = goal.total ? Math.round((goal.done / goal.total) * 100) : 0;
  const active = goal.status === "active";

  return (
    <li className={cn("border-line bg-surface rounded-lg border p-4", !active && "opacity-70")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-lg leading-[26px] font-bold break-words">
            {goal.title}
          </h3>
          <p className="text-fg-muted text-sm">
            {[
              goal.subject,
              `by ${formatDayLabel(goal.deadline)}`,
              active ? null : goal.status === "done" ? "Done" : "Archived",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <span className="font-display text-lg font-bold">{percent}%</span>
      </div>
      <div
        className="bg-line mt-3 h-1.5 overflow-hidden rounded-full"
        role="progressbar"
        aria-label={`${goal.title} progress`}
        aria-valuemin={0}
        aria-valuemax={goal.total}
        aria-valuenow={goal.done}
      >
        <div className="bg-amber h-full rounded-full" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-fg-muted mt-2 text-sm">
        {goal.done} of {goal.total} sessions done{goal.missed ? ` · ${goal.missed} missed` : ""}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {active ? (
          <>
            <Button
              size="sm"
              variant="secondary"
              disabled={pending}
              onClick={() => startTransition(() => setGoalStatusAction(goal.id, "done"))}
            >
              <CheckCheck aria-hidden /> Mark goal done
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() => startTransition(() => setGoalStatusAction(goal.id, "archived"))}
            >
              <Archive aria-hidden /> Archive
            </Button>
          </>
        ) : null}
        <InlineConfirm
          className="mt-1"
          message={`Delete "${goal.title}"?`}
          detail={`The goal and all ${goal.total} of its sessions are removed, including done ones.`}
          options={[
            {
              label: "Delete goal",
              onConfirm: async () => {
                await deleteGoalAction(goal.id);
                toast.success("Goal deleted");
                return true;
              },
            },
          ]}
          trigger={(open) => (
            <Button
              size="icon"
              variant="ghost"
              className="text-fg-muted hover:text-danger ml-auto"
              aria-label={`Delete ${goal.title}`}
              onClick={open}
            >
              <Trash2 aria-hidden />
            </Button>
          )}
        />
      </div>
    </li>
  );
}
