"use client";

import { Bot, LoaderCircle, Sparkles, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { formatDayLabel } from "@/lib/time";
import { cn } from "@/lib/utils";
import { previewGoalPlanAction, saveGoalPlanAction } from "../actions";
import type { PlannedSession } from "../plan";

const WEEKDAYS = [
  { value: 1, label: "M", name: "Monday" },
  { value: 2, label: "T", name: "Tuesday" },
  { value: 3, label: "W", name: "Wednesday" },
  { value: 4, label: "T", name: "Thursday" },
  { value: 5, label: "F", name: "Friday" },
  { value: 6, label: "S", name: "Saturday" },
  { value: 7, label: "S", name: "Sunday" },
];
const SESSION_LENGTHS = [30, 45, 60, 90, 120];

export function GoalPlanner({
  subjects,
  defaultDeadline,
}: {
  subjects: string[];
  defaultDeadline: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: "",
    subject: "",
    deadline: defaultDeadline,
    startTime: "19:00",
    minutesPerSession: 60,
    daysOfWeek: [1, 2, 3, 4, 5],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sessions, setSessions] = useState<PlannedSession[] | null>(null);
  const [source, setSource] = useState<"ai" | "even">("even");
  const [planning, startPlanning] = useTransition();
  const [saving, startSaving] = useTransition();

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  function makePlan() {
    startPlanning(async () => {
      const result = await previewGoalPlanAction({ ...form, subject: form.subject || null });
      if (result.ok) {
        setErrors({});
        setSessions(result.sessions);
        setSource(result.source);
      } else {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.error);
      }
    });
  }

  function save() {
    if (!sessions) return;
    startSaving(async () => {
      const result = await saveGoalPlanAction({
        goal: { ...form, subject: form.subject || null },
        sessions,
      });
      if (result.ok) {
        toast.success(`Added ${sessions.length} sessions to your plan`);
        router.push("/goals");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  if (sessions) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-fg-muted text-sm">
            {sessions.length} sessions until {formatDayLabel(form.deadline)}. Edit anything before
            saving.
          </p>
          <span className="border-line-strong inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-xs font-semibold">
            {source === "ai" ? <Bot className="size-3.5" aria-hidden /> : null}
            {source === "ai" ? "Planned by AI" : "Split evenly"}
          </span>
        </div>
        <ol className="flex flex-col gap-2">
          {sessions.map((session, i) => (
            <li
              key={`${session.date}-${i}`}
              className="border-line bg-surface flex flex-col gap-1 rounded-md border p-2"
            >
              <div className="flex items-center justify-between gap-2 pl-1">
                <span className="text-fg-muted text-sm">{formatDayLabel(session.date)}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove session on ${formatDayLabel(session.date)}`}
                  onClick={() => setSessions((list) => list?.filter((_, j) => j !== i) ?? null)}
                >
                  <X aria-hidden />
                </Button>
              </div>
              <Input
                aria-label={`Session on ${formatDayLabel(session.date)}`}
                value={session.title}
                onChange={(e) =>
                  setSessions(
                    (list) =>
                      list?.map((s, j) => (j === i ? { ...s, title: e.target.value } : s)) ?? null,
                  )
                }
              />
            </li>
          ))}
        </ol>
        <Button disabled={saving || sessions.length === 0} onClick={save}>
          {saving ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Add {sessions.length} sessions to my plan
        </Button>
        <Button variant="ghost" onClick={() => setSessions(null)}>
          Back to the goal
        </Button>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        makePlan();
      }}
      noValidate
    >
      <Field label="What's the goal?" htmlFor="goal-title" error={errors.title}>
        <Input
          id="goal-title"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="e.g. Finish the graphs playlist"
          maxLength={120}
          aria-invalid={Boolean(errors.title)}
        />
      </Field>
      <Field label="Subject" htmlFor="goal-subject">
        <Select
          id="goal-subject"
          value={form.subject}
          onChange={(e) => set("subject", e.target.value)}
        >
          <option value="">No subject</option>
          {subjects.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Finish by" htmlFor="goal-deadline" error={errors.deadline}>
          <Input
            id="goal-deadline"
            type="date"
            value={form.deadline}
            onChange={(e) => set("deadline", e.target.value)}
          />
        </Field>
        <Field label="Start at" htmlFor="goal-time">
          <Input
            id="goal-time"
            type="time"
            value={form.startTime}
            onChange={(e) => set("startTime", e.target.value)}
          />
        </Field>
      </div>
      <Field label="Each session" htmlFor="goal-minutes" error={errors.minutesPerSession}>
        <Select
          id="goal-minutes"
          value={form.minutesPerSession}
          onChange={(e) => set("minutesPerSession", Number(e.target.value))}
        >
          {SESSION_LENGTHS.map((m) => (
            <option key={m} value={m}>
              {m < 60 ? `${m} min` : `${m / 60} h`}
            </option>
          ))}
        </Select>
      </Field>
      <fieldset className="flex flex-col gap-2">
        <legend className="font-display mb-2 text-sm font-semibold">Study on</legend>
        <div className="flex gap-1">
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
                  on ? "border-amber bg-amber text-on-amber" : "border-line-strong text-fg-muted",
                )}
              >
                {day.label}
              </button>
            );
          })}
        </div>
        {errors.daysOfWeek ? <p className="text-danger text-sm">{errors.daysOfWeek}</p> : null}
      </fieldset>
      <Button type="submit" disabled={planning}>
        {planning ? (
          <LoaderCircle className="animate-spin" aria-hidden />
        ) : (
          <Sparkles aria-hidden />
        )}
        {planning ? "Planning…" : "Make my plan"}
      </Button>
    </form>
  );
}
