"use client";

import { LoaderCircle, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { INTERVAL_PRESETS } from "@/features/settings/types";
import { cn } from "@/lib/utils";
import { deleteTaskAction, saveTaskAction } from "../actions";
import { REPEAT_LABELS, REPEAT_OPTIONS, type RepeatOption, type TaskView } from "../types";

const DURATIONS = [15, 30, 45, 60, 90, 120, 180, 240];
const WEEKDAYS = [
  { value: 1, label: "M", name: "Monday" },
  { value: 2, label: "T", name: "Tuesday" },
  { value: 3, label: "W", name: "Wednesday" },
  { value: 4, label: "T", name: "Thursday" },
  { value: 5, label: "F", name: "Friday" },
  { value: 6, label: "S", name: "Saturday" },
  { value: 7, label: "S", name: "Sunday" },
];
const OTHER_SUBJECT = "__other__";

type FormState = {
  title: string;
  subject: string;
  customSubject: string;
  date: string;
  hasTime: boolean;
  startTime: string;
  durationMinutes: number;
  interval: string; // "default" | preset | "custom"
  customInterval: string;
  repeat: RepeatOption;
  daysOfWeek: number[];
  notes: string;
  applyToFuture: boolean;
};

function initialState(
  task: TaskView | undefined,
  defaultDate: string,
  subjects: string[],
): FormState {
  const subjectKnown = !task?.subject || subjects.includes(task.subject);
  const interval = task?.intervalHours;
  return {
    title: task?.title ?? "",
    subject: task?.subject ? (subjectKnown ? task.subject : OTHER_SUBJECT) : "",
    customSubject: task?.subject && !subjectKnown ? task.subject : "",
    date: task?.date ?? defaultDate,
    hasTime: task ? task.startTime !== null : true,
    startTime: task?.startTime ?? "18:00",
    durationMinutes: task?.durationMinutes ?? 30,
    interval:
      interval == null
        ? "default"
        : (INTERVAL_PRESETS as readonly number[]).includes(interval)
          ? String(interval)
          : "custom",
    customInterval: interval != null ? String(interval) : "6",
    repeat: task?.recurrence?.pattern ?? "none",
    daysOfWeek: task?.recurrence?.daysOfWeek ?? [],
    notes: task?.notes ?? "",
    applyToFuture: false,
  };
}

export function TaskSheet({
  open,
  onOpenChange,
  task,
  defaultDate,
  subjects,
  defaultIntervalHours,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: TaskView;
  defaultDate: string;
  subjects: string[];
  defaultIntervalHours: number;
}) {
  const [form, setForm] = useState(() => initialState(task, defaultDate, subjects));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isRecurring = Boolean(task?.recurrence);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  function submit() {
    const subject = form.subject === OTHER_SUBJECT ? form.customSubject : form.subject;
    const intervalHours =
      form.interval === "default"
        ? null
        : form.interval === "custom"
          ? Number(form.customInterval)
          : Number(form.interval);

    startTransition(async () => {
      const result = await saveTaskAction(task?.id ?? null, {
        title: form.title,
        subject: subject || null,
        notes: form.notes || null,
        date: form.date,
        startTime: form.hasTime ? form.startTime : null,
        durationMinutes: form.durationMinutes,
        intervalHours,
        repeat: form.repeat,
        daysOfWeek: form.daysOfWeek,
        applyToFuture: form.applyToFuture,
      });
      if (result.ok) {
        toast.success(result.message ?? "Saved");
        onOpenChange(false);
      } else {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.error);
      }
    });
  }

  function remove(applyToFuture: boolean) {
    if (!task) return;
    startTransition(async () => {
      const result = await deleteTaskAction(task.id, applyToFuture);
      if (result.ok) {
        toast.success(result.message ?? "Deleted");
        onOpenChange(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  const durations = DURATIONS.includes(form.durationMinutes)
    ? DURATIONS
    : [...DURATIONS, form.durationMinutes].sort((a, b) => a - b);

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={task ? "Edit task" : "New task"}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        noValidate
      >
        <Field label="What will you study?" htmlFor="title" error={errors.title}>
          <Input
            id="title"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Solve 3 graph problems"
            maxLength={120}
            aria-invalid={Boolean(errors.title)}
            autoFocus={!task}
          />
        </Field>

        <Field label="Subject" htmlFor="subject" error={errors.subject}>
          <Select
            id="subject"
            value={form.subject}
            onChange={(e) => set("subject", e.target.value)}
          >
            <option value="">No subject</option>
            {subjects.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
            <option value={OTHER_SUBJECT}>Add a new subject…</option>
          </Select>
          {form.subject === OTHER_SUBJECT ? (
            <Input
              aria-label="New subject name"
              value={form.customSubject}
              onChange={(e) => set("customSubject", e.target.value)}
              placeholder="e.g. Computer Networks"
              maxLength={60}
            />
          ) : null}
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" htmlFor="date" error={errors.date}>
            <Input
              id="date"
              type="date"
              value={form.date}
              onChange={(e) => set("date", e.target.value)}
            />
          </Field>
          <Field label="Duration" htmlFor="duration" error={errors.durationMinutes}>
            <Select
              id="duration"
              value={form.durationMinutes}
              onChange={(e) => set("durationMinutes", Number(e.target.value))}
            >
              {durations.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes < 60 ? `${minutes} min` : `${minutes / 60} h`}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label htmlFor="has-time" className="font-display text-sm font-semibold">
              Start at a set time
            </label>
            <Switch
              id="has-time"
              checked={form.hasTime}
              onCheckedChange={(v) => set("hasTime", v)}
            />
          </div>
          {form.hasTime ? (
            <Input
              type="time"
              aria-label="Start time"
              value={form.startTime}
              onChange={(e) => set("startTime", e.target.value)}
              aria-invalid={Boolean(errors.startTime)}
            />
          ) : (
            <p className="text-fg-muted text-sm">The first reminder comes at 9:00 am.</p>
          )}
        </div>

        <Field
          label="Remind me again every"
          htmlFor="interval"
          hint="Repeats until you mark it done. Never more than once an hour."
          error={errors.intervalHours}
        >
          <Select
            id="interval"
            value={form.interval}
            onChange={(e) => set("interval", e.target.value)}
          >
            <option value="default">Default ({defaultIntervalHours} h)</option>
            {INTERVAL_PRESETS.map((hours) => (
              <option key={hours} value={String(hours)}>
                {hours} hour{hours === 1 ? "" : "s"}
              </option>
            ))}
            <option value="custom">Custom…</option>
          </Select>
          {form.interval === "custom" ? (
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={24}
              aria-label="Custom interval in hours"
              value={form.customInterval}
              onChange={(e) => set("customInterval", e.target.value)}
            />
          ) : null}
        </Field>

        <Field label="Repeat" htmlFor="repeat" error={errors.daysOfWeek}>
          <Select
            id="repeat"
            value={form.repeat}
            onChange={(e) => set("repeat", e.target.value as RepeatOption)}
          >
            {REPEAT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {REPEAT_LABELS[option]}
              </option>
            ))}
          </Select>
          {form.repeat === "weekdays" ? (
            <div className="flex gap-1" role="group" aria-label="Days">
              {WEEKDAYS.map((day) => {
                const on = form.daysOfWeek.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    aria-pressed={on}
                    aria-label={day.name}
                    onClick={() =>
                      set(
                        "daysOfWeek",
                        on
                          ? form.daysOfWeek.filter((d) => d !== day.value)
                          : [...form.daysOfWeek, day.value],
                      )
                    }
                    className={cn(
                      "font-display size-11 cursor-pointer rounded-full border text-sm font-semibold transition-colors duration-150",
                      on
                        ? "border-amber bg-amber text-on-amber"
                        : "border-line-strong text-fg-muted",
                    )}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          ) : null}
        </Field>

        <Field label="Notes" htmlFor="notes">
          <Textarea
            id="notes"
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Chapter, links, anything useful"
            maxLength={1000}
          />
        </Field>

        {isRecurring ? (
          <div className="border-line bg-surface-raised flex items-center justify-between gap-4 rounded-md border p-3">
            <label htmlFor="apply-future" className="text-sm">
              Also change future days of this repeating task
            </label>
            <Switch
              id="apply-future"
              checked={form.applyToFuture}
              onCheckedChange={(v) => set("applyToFuture", v)}
            />
          </div>
        ) : null}

        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          {task ? "Save changes" : "Add task"}
        </Button>

        {task ? (
          confirmDelete ? (
            <div className="border-danger bg-danger-subtle flex flex-col gap-2 rounded-md border p-3">
              <p className="text-sm">Delete this task?</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={pending}
                  onClick={() => remove(false)}
                >
                  {isRecurring ? "Just this day" : "Delete"}
                </Button>
                {isRecurring ? (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    disabled={pending}
                    onClick={() => remove(true)}
                  >
                    This and future days
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirmDelete(true)}
              className="text-danger"
            >
              <Trash2 aria-hidden /> Delete task
            </Button>
          )
        ) : null}
      </form>
    </Sheet>
  );
}
