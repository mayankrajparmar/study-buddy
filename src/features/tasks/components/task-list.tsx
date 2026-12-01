"use client";

import { Check, Clock3, MoonStar, Plus, Repeat, RotateCcw, Timer, Trash2, X } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { InlineConfirm } from "@/components/ui/inline-confirm";
import { formatTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { addTaskToRevisionAction } from "@/features/revision/actions";
import { AddToRevisionButton } from "@/features/revision/components/add-to-revision-button";
import { deleteTaskAction, taskQuickAction } from "../actions";
import type { TaskAction, TaskStatus, TaskView } from "../types";
import { StatusChip } from "./status-chip";
import { TaskSheet } from "./task-sheet";

type Props = {
  tasks: TaskView[];
  date: string;
  subjects: string[];
  defaultIntervalHours: number;
  highlightId?: string;
  emptyTitle: string;
  emptyBody: string;
  /** Past days: no quick actions, no editing and no adding; tasks can only be deleted. */
  readOnly?: boolean;
  /** Show the Focus button on open tasks (today's list). */
  focusable?: boolean;
};

type Change = { id: string; action: TaskAction } | { id: string; remove: true };

const ACTIVE: TaskStatus[] = ["upcoming", "reminding"];

function optimisticStatus(task: TaskView, action: TaskAction): TaskStatus {
  if (action === "done") return "done";
  if (action === "skip") return "skipped";
  if (action === "reopen") return task.remindersSent > 0 ? "reminding" : "upcoming";
  return task.status;
}

function durationLabel(minutes: number) {
  return minutes < 60 ? `${minutes} min` : `${Math.round((minutes / 60) * 10) / 10} h`;
}

export function TaskList({
  tasks,
  date,
  subjects,
  defaultIntervalHours,
  highlightId,
  emptyTitle,
  emptyBody,
  readOnly = false,
  focusable = false,
}: Props) {
  const [editing, setEditing] = useState<TaskView | null>(null);
  const [creating, setCreating] = useState(false);
  const [, startTransition] = useTransition();
  const [optimisticTasks, applyOptimistic] = useOptimistic(tasks, (current, change: Change) =>
    "remove" in change
      ? current.filter((t) => t.id !== change.id)
      : current.map((t) =>
          t.id === change.id ? { ...t, status: optimisticStatus(t, change.action) } : t,
        ),
  );

  useEffect(() => {
    if (!highlightId) return;
    document
      .getElementById(`task-${highlightId}`)
      ?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [highlightId]);

  function act(task: TaskView, action: TaskAction) {
    startTransition(async () => {
      applyOptimistic({ id: task.id, action });
      const result = await taskQuickAction(task.id, action);
      if (!result.ok) toast.error(result.error);
      else if (action === "snooze") toast.success("Snoozed for 1 hour");
      else if (action === "done" && !task.inRevision) {
        toast.success(`${task.title} done`, {
          action: {
            label: "Revise later",
            onClick: async () => {
              const added = await addTaskToRevisionAction(task.id);
              if (added.ok) toast.success(added.message ?? "Added to revision");
              else toast.error(added.error);
            },
          },
        });
      }
    });
  }

  /** Runs inside InlineConfirm's transition, so the optimistic removal is allowed here. */
  async function remove(task: TaskView, applyToFuture: boolean): Promise<boolean> {
    applyOptimistic({ id: task.id, remove: true });
    const result = await deleteTaskAction(task.id, applyToFuture);
    if (result.ok) toast.success(result.message ?? "Deleted");
    else toast.error(result.error);
    return result.ok;
  }

  const done = optimisticTasks.filter((t) => t.status === "done").length;

  return (
    <>
      {optimisticTasks.length > 0 ? (
        <>
          <div className="text-fg-muted mb-3 flex items-center justify-between text-sm">
            <span>
              {done} of {optimisticTasks.length} done
            </span>
          </div>
          <div
            className="bg-line mb-4 h-1.5 overflow-hidden rounded-full"
            role="progressbar"
            aria-label="Tasks done"
            aria-valuemin={0}
            aria-valuemax={optimisticTasks.length}
            aria-valuenow={done}
          >
            <div
              className="bg-amber h-full rounded-full transition-[width] duration-200 ease-out"
              style={{ width: `${(done / optimisticTasks.length) * 100}%` }}
            />
          </div>
          <ul className="flex flex-col gap-3">
            {optimisticTasks.map((task) => {
              const active = ACTIVE.includes(task.status);
              return (
                <li
                  key={task.id}
                  id={`task-${task.id}`}
                  className={cn(
                    "bg-surface rounded-lg border p-4 transition-colors",
                    task.status === "reminding" ? "border-amber bg-amber-subtle" : "border-line",
                    task.id === highlightId && "ring-focus ring-offset-bg ring-2 ring-offset-2",
                  )}
                >
                  <CardBody readOnly={readOnly} task={task} onEdit={() => setEditing(task)}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-fg-muted flex items-center gap-1.5 text-sm">
                          <Clock3 className="size-4" aria-hidden />
                          {task.startTime ? formatTime(task.startTime) : "Any time"} ·{" "}
                          {durationLabel(task.durationMinutes)}
                          {task.recurrence ? (
                            <Repeat className="size-4" aria-label="Repeats" />
                          ) : null}
                        </p>
                        <h3
                          className={cn(
                            "font-display mt-1 text-lg leading-[26px] font-bold break-words",
                            task.status === "done" && "text-fg-muted line-through",
                          )}
                        >
                          {task.title}
                        </h3>
                        {task.subject ? (
                          <p className="text-fg-muted text-sm">{task.subject}</p>
                        ) : null}
                      </div>
                      <StatusChip status={task.status} className="shrink-0" />
                    </div>
                  </CardBody>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {readOnly ? null : active ? (
                      <>
                        <Button size="sm" variant="secondary" onClick={() => act(task, "done")}>
                          <Check aria-hidden /> Done
                        </Button>
                        {focusable ? (
                          <Button asChild size="sm" variant="ghost">
                            <Link href={`/focus/${task.id}`}>
                              <Timer aria-hidden /> Focus
                            </Link>
                          </Button>
                        ) : null}
                        {task.status === "reminding" ? (
                          <Button size="sm" variant="ghost" onClick={() => act(task, "snooze")}>
                            <MoonStar aria-hidden /> Snooze 1 h
                          </Button>
                        ) : null}
                        <Button size="sm" variant="ghost" onClick={() => act(task, "skip")}>
                          <X aria-hidden /> Can&apos;t today
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button size="sm" variant="ghost" onClick={() => act(task, "reopen")}>
                          <RotateCcw aria-hidden /> Reopen
                        </Button>
                        {task.status === "done" ? (
                          <AddToRevisionButton
                            key={String(task.inRevision)}
                            taskId={task.id}
                            added={task.inRevision}
                            size="sm"
                          />
                        ) : null}
                      </>
                    )}
                    <InlineConfirm
                      className="mt-1"
                      message={`Delete "${task.title}"?`}
                      detail={
                        task.recurrence
                          ? "It repeats. Delete just this day, or stop it from this day on."
                          : "It's removed from your plan and history."
                      }
                      options={
                        task.recurrence
                          ? [
                              { label: "Just this day", onConfirm: () => remove(task, false) },
                              {
                                label: "This and future days",
                                onConfirm: () => remove(task, true),
                              },
                            ]
                          : [{ label: "Delete", onConfirm: () => remove(task, false) }]
                      }
                      trigger={(open) => (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-fg-muted hover:text-danger ml-auto"
                          aria-label={`Delete ${task.title}`}
                          onClick={open}
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      )}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <div className="border-line-strong rounded-lg border border-dashed p-6 text-center">
          <h3 className="font-display text-lg font-bold">{emptyTitle}</h3>
          <p className="text-fg-muted mt-1 text-sm">{emptyBody}</p>
        </div>
      )}

      {readOnly ? null : (
        <Button
          size="icon"
          aria-label="Add task"
          onClick={() => setCreating(true)}
          className="shadow-pop fixed right-4 bottom-24 z-30 size-14 rounded-full [&_svg]:size-6"
        >
          <Plus aria-hidden />
        </Button>
      )}

      {creating ? (
        <TaskSheet
          open
          onOpenChange={setCreating}
          defaultDate={date}
          subjects={subjects}
          defaultIntervalHours={defaultIntervalHours}
        />
      ) : null}
      {editing ? (
        <TaskSheet
          key={editing.id}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          task={editing}
          defaultDate={date}
          subjects={subjects}
          defaultIntervalHours={defaultIntervalHours}
        />
      ) : null}
    </>
  );
}

/** The tappable part of a card (opens the editor), or plain content on past days. */
function CardBody({
  readOnly,
  task,
  onEdit,
  children,
}: {
  readOnly: boolean;
  task: TaskView;
  onEdit: () => void;
  children: ReactNode;
}) {
  if (readOnly) return <div>{children}</div>;
  return (
    <button
      type="button"
      onClick={onEdit}
      className="block w-full cursor-pointer text-left"
      aria-label={`Edit ${task.title}`}
    >
      {children}
    </button>
  );
}
