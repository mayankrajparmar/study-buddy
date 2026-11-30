import { z } from "zod";
import { addDays, dateRange, isoWeekdayOf } from "@/lib/time";

/** Planning a goal into dated study sessions. Pure; tested. */

export const MAX_SESSIONS = 60;
export const MAX_GOAL_DAYS = 120;

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 18:00");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");

export const goalInputSchema = z.object({
  title: z.string().trim().min(3, "Describe the goal in a few words").max(120),
  subject: z
    .string()
    .trim()
    .max(60)
    .nullable()
    .optional()
    .transform((v) => v || null),
  deadline: isoDate,
  startTime: hhmm,
  minutesPerSession: z.coerce
    .number()
    .int()
    .min(15, "At least 15 minutes")
    .max(240, "At most 4 hours"),
  /** ISO weekdays to study on, 1 = Monday … 7 = Sunday. */
  daysOfWeek: z.array(z.coerce.number().int().min(1).max(7)).min(1, "Pick at least one day"),
});

export type GoalInput = z.infer<typeof goalInputSchema>;

export type PlannedSession = {
  title: string;
  date: string;
  startTime: string;
  durationMinutes: number;
};

/** Study dates from today to the deadline on the chosen weekdays, capped at MAX_SESSIONS. */
export function sessionDates(
  today: string,
  deadline: string,
  daysOfWeek: number[],
  /** Set when today's session time has already passed, so the plan starts tomorrow. */
  skipToday = false,
): string[] {
  const first = skipToday ? addDays(today, 1) : today;
  if (deadline < first) return [];
  const last = deadline > addDays(today, MAX_GOAL_DAYS) ? addDays(today, MAX_GOAL_DAYS) : deadline;
  return dateRange(first, last)
    .filter((date) => daysOfWeek.includes(isoWeekdayOf(date)))
    .slice(0, MAX_SESSIONS);
}

/** Pair dates with titles; missing titles fall back to "Goal (k/n)". */
export function buildSessions(
  input: GoalInput,
  dates: string[],
  titles?: string[],
): PlannedSession[] {
  return dates.map((date, i) => ({
    title: titles?.[i]?.trim() || `${input.title} (${i + 1}/${dates.length})`,
    date,
    startTime: input.startTime,
    durationMinutes: input.minutesPerSession,
  }));
}
