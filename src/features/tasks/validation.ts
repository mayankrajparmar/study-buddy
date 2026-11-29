import { z } from "zod";
import { MAX_INTERVAL_HOURS, MIN_INTERVAL_HOURS } from "@/features/settings/types";
import { REPEAT_OPTIONS } from "./types";

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 09:30");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-01");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null)
    .nullable()
    .optional()
    .transform((value) => value ?? null);

export const taskInputSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Give the task a title")
      .max(120, "Keep the title under 120 characters"),
    subject: optionalText(60),
    notes: optionalText(1000),
    date: isoDate,
    startTime: hhmm
      .nullable()
      .optional()
      .transform((v) => v ?? null),
    durationMinutes: z.coerce
      .number()
      .int()
      .min(5, "At least 5 minutes")
      .max(480, "At most 8 hours"),
    /** null = use the default interval from settings. */
    intervalHours: z.coerce
      .number()
      .int()
      .min(MIN_INTERVAL_HOURS, "Reminders can't repeat more than once an hour")
      .max(MAX_INTERVAL_HOURS, "At most every 24 hours")
      .nullable()
      .optional()
      .transform((v) => v ?? null),
    repeat: z.enum(REPEAT_OPTIONS).default("none"),
    /** ISO weekdays, 1 = Monday … 7 = Sunday. */
    daysOfWeek: z.array(z.coerce.number().int().min(1).max(7)).default([]),
    /** When editing a repeating task: also change future occurrences. */
    applyToFuture: z.boolean().default(false),
  })
  .refine((v) => v.repeat !== "weekdays" || v.daysOfWeek.length > 0, {
    message: "Pick at least one day",
    path: ["daysOfWeek"],
  });

export type TaskInput = z.infer<typeof taskInputSchema>;
