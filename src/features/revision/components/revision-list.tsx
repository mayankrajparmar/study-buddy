"use client";

import { Check, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { InlineConfirm } from "@/components/ui/inline-confirm";
import { formatDayLabel } from "@/lib/time";
import { markReviewedAction, removeRevisionAction } from "../actions";
import { reviewLabel } from "../schedule";

export type RevisionItemView = {
  id: string;
  topic: string;
  subject: string | null;
  learnedOn: string;
  stage: number;
  nextReviewOn: string | null;
};

/** Topics due for review, with Reviewed, Quiz me and Remove. */
export function DueList({
  items,
  today,
  quizEnabled,
}: {
  items: RevisionItemView[];
  today: string;
  quizEnabled: boolean;
}) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <DueItem key={item.id} item={item} today={today} quizEnabled={quizEnabled} />
      ))}
    </ul>
  );
}

function DueItem({
  item,
  today,
  quizEnabled,
}: {
  item: RevisionItemView;
  today: string;
  quizEnabled: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const overdue = item.nextReviewOn !== null && item.nextReviewOn < today;

  return (
    <li className="border-line bg-surface rounded-lg border p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display font-bold">{item.topic}</h3>
          <p className="text-fg-muted text-sm">
            {item.subject ? `${item.subject} · ` : ""}
            {reviewLabel(item.stage)} · studied {formatDayLabel(item.learnedOn)}
          </p>
        </div>
        {overdue ? (
          <span className="bg-amber-subtle text-accent-text rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap">
            Overdue
          </span>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await markReviewedAction(item.id);
              if (result.ok) toast.success(result.message ?? "Reviewed");
              else toast.error(result.error);
            })
          }
        >
          <Check aria-hidden /> Reviewed
        </Button>
        {quizEnabled ? (
          <Button asChild size="sm" variant="secondary">
            <Link href={`/revision/${item.id}/quiz`}>
              <Sparkles aria-hidden /> Quiz me
            </Link>
          </Button>
        ) : null}
        <RemoveButton id={item.id} topic={item.topic} />
      </div>
    </li>
  );
}

export function RemoveButton({ id, topic }: { id: string; topic: string }) {
  return (
    <InlineConfirm
      className="mt-1"
      message={`Stop revising "${topic}"?`}
      detail="It won't come up for review again."
      options={[
        {
          label: "Remove",
          onConfirm: async () => {
            const result = await removeRevisionAction(id);
            if (result.ok) toast.success(result.message ?? "Removed");
            else toast.error(result.error);
            return result.ok;
          },
        },
      ]}
      trigger={(open) => (
        <Button
          size="icon"
          variant="ghost"
          className="text-fg-muted hover:text-danger ml-auto"
          aria-label={`Remove ${topic} from revision`}
          onClick={open}
        >
          <Trash2 aria-hidden />
        </Button>
      )}
    />
  );
}
