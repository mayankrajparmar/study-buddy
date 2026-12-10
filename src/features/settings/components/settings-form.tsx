"use client";

import { LoaderCircle } from "lucide-react";
import { RadioGroup } from "radix-ui";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { saveSettingsAction } from "../actions";
import {
  INTERVAL_PRESETS,
  LANGUAGE_LABELS,
  LANGUAGES,
  PERSONA_LABELS,
  PERSONAS,
  type Language,
  type Persona,
  type Settings,
} from "../types";

const INTENSITY_LABELS = ["", "Very gentle", "Gentle", "Balanced", "Strict", "Full drama"];

export type SettingsSection = "persona" | "reminders" | "timezone";

type FormState = {
  persona: Persona;
  intensity: number;
  language: Language;
  defaultIntervalHours: number;
  quietHoursEnabled: boolean;
  quietStart: string;
  quietEnd: string;
  dailyCapEnabled: boolean;
  dailyCap: number;
  briefingEnabled: boolean;
  briefingTime: string;
  checkinEnabled: boolean;
  checkinTime: string;
  weeklyReport: boolean;
  quotes: boolean;
  timezone: string;
};

export function SettingsForm({
  settings,
  timeZones,
  sections = ["persona", "reminders", "timezone"],
  submitLabel = "Save settings",
  completeOnboarding = false,
  onSaved,
}: {
  settings: Settings;
  timeZones: string[];
  sections?: SettingsSection[];
  submitLabel?: string;
  completeOnboarding?: boolean;
  onSaved?: () => void;
}) {
  const [form, setForm] = useState<FormState>({
    persona: settings.persona,
    intensity: settings.intensity,
    language: settings.language,
    defaultIntervalHours: settings.defaultIntervalHours,
    quietHoursEnabled: settings.quietStart !== null,
    quietStart: settings.quietStart ?? "23:00",
    quietEnd: settings.quietEnd ?? "06:00",
    dailyCapEnabled: settings.dailyCap !== null,
    dailyCap: settings.dailyCap ?? 12,
    briefingEnabled: settings.briefingTime !== null,
    briefingTime: settings.briefingTime ?? "08:00",
    checkinEnabled: settings.checkinTime !== null,
    checkinTime: settings.checkinTime ?? "21:30",
    weeklyReport: settings.weeklyReport,
    quotes: settings.quotes,
    timezone: settings.timezone,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const intervalOptions = (INTERVAL_PRESETS as readonly number[]).includes(
    form.defaultIntervalHours,
  )
    ? [...INTERVAL_PRESETS]
    : [...INTERVAL_PRESETS, form.defaultIntervalHours].sort((a, b) => a - b);

  function save() {
    startTransition(async () => {
      const result = await saveSettingsAction(
        {
          ...form,
          dailyCap: form.dailyCapEnabled ? form.dailyCap : null,
          briefingTime: form.briefingEnabled ? form.briefingTime : null,
          checkinTime: form.checkinEnabled ? form.checkinTime : null,
        },
        { completeOnboarding },
      );
      if (result.ok) {
        setErrors({});
        toast.success(result.message ?? "Saved");
        onSaved?.();
      } else {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.error);
      }
    });
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      {sections.includes("persona") ? (
        <>
          <fieldset className="flex flex-col gap-2">
            <legend className="font-display mb-2 text-sm font-semibold">Who reminds you?</legend>
            <RadioGroup.Root
              value={form.persona}
              onValueChange={(v) => set("persona", v as Persona)}
              className="flex flex-col gap-2"
            >
              {PERSONAS.map((persona) => (
                <RadioGroup.Item
                  key={persona}
                  value={persona}
                  className={cn(
                    "flex min-h-14 cursor-pointer flex-col items-start rounded-md border px-4 py-2 text-left transition-colors duration-150",
                    form.persona === persona
                      ? "border-amber bg-amber-subtle"
                      : "border-line-strong bg-surface-raised",
                  )}
                >
                  <span className="font-display font-bold">{PERSONA_LABELS[persona].name}</span>
                  <span className="text-fg-muted text-sm">{PERSONA_LABELS[persona].tagline}</span>
                </RadioGroup.Item>
              ))}
            </RadioGroup.Root>
          </fieldset>

          <Field label={`How strict? ${INTENSITY_LABELS[form.intensity]}`} htmlFor="intensity">
            <input
              id="intensity"
              type="range"
              min={1}
              max={5}
              step={1}
              value={form.intensity}
              onChange={(e) => set("intensity", Number(e.target.value))}
              className="h-11 w-full cursor-pointer accent-[var(--sb-amber)]"
              aria-valuetext={INTENSITY_LABELS[form.intensity]}
            />
          </Field>

          <div className="flex flex-col gap-2">
            <span className="font-display text-sm font-semibold">Message language</span>
            <Segmented
              label="Message language"
              value={form.language}
              onChange={(v) => set("language", v)}
              options={LANGUAGES.map((value) => ({ value, label: LANGUAGE_LABELS[value] }))}
            />
          </div>
        </>
      ) : null}

      {sections.includes("reminders") ? (
        <>
          <Field
            label="Default reminder interval"
            htmlFor="default-interval"
            hint="An unfinished task reminds you again this often. You can change it for any task."
            error={errors.defaultIntervalHours}
          >
            <Select
              id="default-interval"
              value={form.defaultIntervalHours}
              onChange={(e) => set("defaultIntervalHours", Number(e.target.value))}
            >
              {intervalOptions.map((hours) => (
                <option key={hours} value={hours}>
                  Every {hours} hour{hours === 1 ? "" : "s"}
                </option>
              ))}
            </Select>
          </Field>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <label htmlFor="quiet" className="font-display text-sm font-semibold">
                  Quiet hours
                </label>
                <p className="text-fg-muted text-sm">
                  No reminders during these hours. Your day ends when they start.
                </p>
              </div>
              <Switch
                id="quiet"
                checked={form.quietHoursEnabled}
                onCheckedChange={(v) => set("quietHoursEnabled", v)}
              />
            </div>
            {form.quietHoursEnabled ? (
              <div className="grid grid-cols-2 gap-3">
                <Field label="From" htmlFor="quiet-start">
                  <Input
                    id="quiet-start"
                    type="time"
                    value={form.quietStart}
                    onChange={(e) => set("quietStart", e.target.value)}
                  />
                </Field>
                <Field label="Until" htmlFor="quiet-end" error={errors.quietEnd}>
                  <Input
                    id="quiet-end"
                    type="time"
                    value={form.quietEnd}
                    onChange={(e) => set("quietEnd", e.target.value)}
                  />
                </Field>
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <label htmlFor="cap" className="font-display text-sm font-semibold">
                  Daily limit
                </label>
                <p className="text-fg-muted text-sm">
                  Stop repeat reminders after this many in a day.
                </p>
              </div>
              <Switch
                id="cap"
                checked={form.dailyCapEnabled}
                onCheckedChange={(v) => set("dailyCapEnabled", v)}
              />
            </div>
            {form.dailyCapEnabled ? (
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                aria-label="Reminders per day"
                value={form.dailyCap}
                onChange={(e) => set("dailyCap", Number(e.target.value))}
              />
            ) : null}
          </div>

          <DailyMessageField
            id="briefing"
            label="Morning briefing"
            hint="Today's plan, and anything that slipped yesterday."
            enabled={form.briefingEnabled}
            time={form.briefingTime}
            error={errors.briefingTime}
            onEnabledChange={(v) => set("briefingEnabled", v)}
            onTimeChange={(v) => set("briefingTime", v)}
          />
          <DailyMessageField
            id="checkin"
            label="Evening check-in"
            hint="How the day went, and a nudge to plan tomorrow."
            enabled={form.checkinEnabled}
            time={form.checkinTime}
            error={errors.checkinTime}
            onEnabledChange={(v) => set("checkinEnabled", v)}
            onTimeChange={(v) => set("checkinTime", v)}
          />
          <div className="flex items-center justify-between gap-4">
            <div>
              <label htmlFor="weekly-report" className="font-display text-sm font-semibold">
                Weekly report card
              </label>
              <p className="text-fg-muted text-sm">
                Sunday at {form.checkinEnabled ? "your check-in time" : "9:30 pm"}, in place of that
                evening&apos;s check-in.
              </p>
            </div>
            <Switch
              id="weekly-report"
              checked={form.weeklyReport}
              onCheckedChange={(v) => set("weeklyReport", v)}
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <label htmlFor="quotes" className="font-display text-sm font-semibold">
                Motivational quote
              </label>
              <p className="text-fg-muted text-sm">
                A new line under every notification. Never the same one twice.
              </p>
            </div>
            <Switch id="quotes" checked={form.quotes} onCheckedChange={(v) => set("quotes", v)} />
          </div>
        </>
      ) : null}

      {sections.includes("timezone") ? (
        <Field label="Time zone" htmlFor="timezone" error={errors.timezone}>
          <Select
            id="timezone"
            value={form.timezone}
            onChange={(e) => set("timezone", e.target.value)}
          >
            {timeZones.map((zone) => (
              <option key={zone} value={zone}>
                {zone.replace(/_/g, " ")}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
        {submitLabel}
      </Button>
    </form>
  );
}

/** A once-a-day message with an on/off switch and a time. */
function DailyMessageField({
  id,
  label,
  hint,
  enabled,
  time,
  error,
  onEnabledChange,
  onTimeChange,
}: {
  id: string;
  label: string;
  hint: string;
  enabled: boolean;
  time: string;
  error?: string;
  onEnabledChange: (enabled: boolean) => void;
  onTimeChange: (time: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <label htmlFor={id} className="font-display text-sm font-semibold">
            {label}
          </label>
          <p className="text-fg-muted text-sm">{hint}</p>
        </div>
        <Switch id={id} checked={enabled} onCheckedChange={onEnabledChange} />
      </div>
      {enabled ? (
        <Field label="Send at" htmlFor={`${id}-time`} error={error}>
          <Input
            id={`${id}-time`}
            type="time"
            value={time}
            onChange={(e) => onTimeChange(e.target.value)}
          />
        </Field>
      ) : null}
    </div>
  );
}
