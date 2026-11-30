"use client";

import { CalendarClock, LoaderCircle, Scissors, Trash2 } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { InlineConfirm } from "@/components/ui/inline-confirm";
import { deleteTaskAction } from "@/features/tasks/actions";
import { Field, Input } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { formatDayLabel, formatTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { pepTalkAction, resolveMissedAction, suggestSplitAction } from "../actions";
import type { MissedReviewItem } from "../server/recovery";
import { MISS_REASON_LABELS, MISS_REASONS, type MissReason, type SplitPart } from "../suggest";

const REASON_HINTS: Record<MissReason, string> = {
  no_time: "Let's find it a better slot.",
  too_hard: "Smaller pieces are easier to start. Split it up.",
  forgot: "Rescheduled with a reminder every hour, so it can't slip by.",
  not_feeling: "Happens to everyone. Here's a nudge, and a new slot.",
};

/** Banner on Today plus the review sheet for missed tasks. */
export function MissedReview({
  items,
  autoOpen = false,
}: {
  items: MissedReviewItem[];
  autoOpen?: boolean;
}) {
  // The sheet works through the list it was opened with: resolving a task
  // refreshes `items`, and the sheet must not jump or close when that happens.
  const [reviewing, setReviewing] = useState<MissedReviewItem[] | null>(
    autoOpen && items.length > 0 ? items : null,
  );
  const sheet = reviewing ? (
    <ReviewSheet items={reviewing} onClose={() => setReviewing(null)} />
  ) : null;
  if (items.length === 0) return sheet;

  return (
    <>
      <div className="border-danger bg-danger-subtle mb-6 flex flex-col gap-3 rounded-lg border p-4">
        <div>
          <p className="font-display font-bold">
            {items.length === 1
              ? "1 task slipped through"
              : `${items.length} tasks slipped through`}
          </p>
          <p className="text-fg-muted text-sm">Tell me why and I&apos;ll help you get them done.</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          onClick={() => setReviewing(items)}
        >
          Sort them out
        </Button>
      </div>
      {sheet}
    </>
  );
}

function ReviewSheet({ items, onClose }: { items: MissedReviewItem[]; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const item = items[index];

  const next = () => {
    if (index + 1 < items.length) setIndex(index + 1);
    else onClose();
  };

  return (
    <Sheet
      open
      onOpenChange={(open) => !open && onClose()}
      title="Missed tasks"
      description={items.length > 1 ? `${index + 1} of ${items.length}` : undefined}
    >
      {item ? <ReviewItem key={item.id} item={item} onDone={next} /> : null}
    </Sheet>
  );
}

function ReviewItem({ item, onDone }: { item: MissedReviewItem; onDone: () => void }) {
  const [reason, setReason] = useState<MissReason | null>(null);
  const [slot, setSlot] = useState(item.suggestion);
  const [partCount, setPartCount] = useState(2);
  const [parts, setParts] = useState<SplitPart[] | null>(null);
  const [pep, setPep] = useState<{ title: string; body: string } | null>(null);
  const [loading, startLoading] = useTransition();
  const [saving, startSaving] = useTransition();

  // Fetch split suggestions (AI titles when available) whenever the split shape changes.
  useEffect(() => {
    if (reason !== "too_hard") return;
    startLoading(async () => {
      setParts(
        await suggestSplitAction({
          title: item.title,
          subject: item.subject,
          durationMinutes: item.durationMinutes,
          parts: partCount,
          start: slot,
        }),
      );
    });
  }, [reason, partCount, item, slot]);

  useEffect(() => {
    if (reason !== "not_feeling" || pep) return;
    startLoading(async () =>
      setPep(await pepTalkAction({ title: item.title, subject: item.subject })),
    );
  }, [reason, pep, item]);

  function submit(action: "reschedule" | "split" | "drop") {
    if (!reason && action !== "drop") return;
    const payloadParts =
      action === "split"
        ? (parts ?? [])
        : action === "reschedule"
          ? [
              {
                title: item.title,
                date: slot.date,
                startTime: slot.startTime,
                durationMinutes: item.durationMinutes,
              },
            ]
          : [];
    startSaving(async () => {
      const result = await resolveMissedAction({
        taskId: item.id,
        reason: reason ?? "no_time",
        action,
        parts: payloadParts,
      });
      if (result.ok) {
        toast.success(result.message);
        onDone();
      } else {
        toast.error(result.error);
      }
    });
  }

  const updatePart = (i: number, change: Partial<SplitPart>) =>
    setParts((current) => current?.map((p, j) => (j === i ? { ...p, ...change } : p)) ?? null);

  return (
    <div className="flex flex-col gap-5">
      <div className="border-line bg-surface-raised rounded-md border p-3">
        <p className="font-display font-bold">{item.title}</p>
        <p className="text-fg-muted text-sm">
          {[
            item.subject,
            formatDayLabel(item.date),
            item.startTime ? formatTime(item.startTime) : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="font-display mb-2 text-sm font-semibold">Why did it slip?</legend>
        <div className="grid grid-cols-2 gap-2">
          {MISS_REASONS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={reason === value}
              onClick={() => setReason(value)}
              className={cn(
                "font-display min-h-11 cursor-pointer rounded-md border px-3 text-sm font-semibold transition-colors duration-150",
                reason === value
                  ? "border-amber bg-amber text-on-amber"
                  : "border-line-strong text-fg",
              )}
            >
              {MISS_REASON_LABELS[value]}
            </button>
          ))}
        </div>
      </fieldset>

      {reason ? <p className="text-fg-muted text-sm">{REASON_HINTS[reason]}</p> : null}

      {reason === "not_feeling" ? (
        <div className="border-amber bg-amber-subtle rounded-md border p-3" aria-live="polite">
          {pep ? (
            <>
              <p className="font-display font-bold">{pep.title}</p>
              <p>{pep.body}</p>
            </>
          ) : (
            <p className="text-fg-muted text-sm">Thinking of what to say…</p>
          )}
        </div>
      ) : null}

      {reason && reason !== "too_hard" ? (
        <div className="grid grid-cols-2 gap-3">
          <Field label="New date" htmlFor="slot-date">
            <Input
              id="slot-date"
              type="date"
              value={slot.date}
              onChange={(e) => setSlot({ ...slot, date: e.target.value })}
            />
          </Field>
          <Field label="Time" htmlFor="slot-time">
            <Input
              id="slot-time"
              type="time"
              value={slot.startTime}
              onChange={(e) => setSlot({ ...slot, startTime: e.target.value })}
            />
          </Field>
        </div>
      ) : null}

      {reason === "too_hard" ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm">Split into</span>
            {[2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={partCount === n}
                onClick={() => setPartCount(n)}
                className={cn(
                  "font-display size-11 cursor-pointer rounded-full border font-semibold",
                  partCount === n ? "border-amber bg-amber text-on-amber" : "border-line-strong",
                )}
              >
                {n}
              </button>
            ))}
            <span className="text-sm">parts</span>
          </div>
          {loading && !parts ? (
            <p className="text-fg-muted text-sm">Breaking it down…</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {parts?.map((part, i) => (
                <li key={i} className="border-line flex flex-col gap-2 rounded-md border p-3">
                  <Input
                    aria-label={`Part ${i + 1} title`}
                    value={part.title}
                    onChange={(e) => updatePart(i, { title: e.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="date"
                      aria-label={`Part ${i + 1} date`}
                      value={part.date}
                      onChange={(e) => updatePart(i, { date: e.target.value })}
                    />
                    <Input
                      type="time"
                      aria-label={`Part ${i + 1} time`}
                      value={part.startTime}
                      onChange={(e) => updatePart(i, { startTime: e.target.value })}
                    />
                  </div>
                  <p className="text-fg-muted text-sm">{part.durationMinutes} min</p>
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        {reason === "too_hard" ? (
          <Button disabled={saving || loading || !parts} onClick={() => submit("split")}>
            {saving ? (
              <LoaderCircle className="animate-spin" aria-hidden />
            ) : (
              <Scissors aria-hidden />
            )}
            Split into {partCount} tasks
          </Button>
        ) : (
          <Button disabled={saving || !reason} onClick={() => submit("reschedule")}>
            {saving ? (
              <LoaderCircle className="animate-spin" aria-hidden />
            ) : (
              <CalendarClock aria-hidden />
            )}
            Reschedule
          </Button>
        )}
        <Button variant="ghost" disabled={saving} onClick={() => submit("drop")}>
          <Trash2 aria-hidden /> Drop it, it doesn&apos;t matter now
        </Button>
        <InlineConfirm
          message="Delete this task completely?"
          detail="For test tasks: it's removed from your history and doesn't count as missed."
          options={[
            {
              label: "Delete",
              onConfirm: async () => {
                const result = await deleteTaskAction(item.id, false);
                if (!result.ok) {
                  toast.error(result.error);
                  return false;
                }
                toast.success("Task deleted");
                onDone();
                return true;
              },
            },
          ]}
          trigger={(open) => (
            <button
              type="button"
              disabled={saving}
              onClick={open}
              className="text-fg-muted hover:text-danger mx-auto cursor-pointer text-sm underline-offset-4 hover:underline"
            >
              It was a test, delete it
            </button>
          )}
        />
      </div>
    </div>
  );
}
