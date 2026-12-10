import { z } from "zod";
import { isValidTimeZone } from "@/lib/time";
import { LANGUAGES, MAX_INTERVAL_HOURS, MIN_INTERVAL_HOURS, PERSONAS } from "./types";

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 23:00");

export const settingsInputSchema = z
  .object({
    timezone: z.string().refine(isValidTimeZone, "Pick a valid time zone"),
    persona: z.enum(PERSONAS),
    intensity: z.coerce.number().int().min(1).max(5),
    language: z.enum(LANGUAGES),
    defaultIntervalHours: z.coerce
      .number()
      .int()
      .min(MIN_INTERVAL_HOURS, "Reminders can't repeat more than once an hour")
      .max(MAX_INTERVAL_HOURS),
    quietHoursEnabled: z.boolean(),
    quietStart: hhmm,
    quietEnd: hhmm,
    dailyCap: z.coerce.number().int().min(1).max(100).nullable(),
    /** Morning briefing and evening check-in times; null switches them off. */
    briefingTime: hhmm.nullable(),
    checkinTime: hhmm.nullable(),
    weeklyReport: z.boolean(),
    quotes: z.boolean(),
  })
  .refine((v) => !v.quietHoursEnabled || v.quietStart !== v.quietEnd, {
    message: "Quiet hours need different start and end times",
    path: ["quietEnd"],
  });

export type SettingsInput = z.infer<typeof settingsInputSchema>;
