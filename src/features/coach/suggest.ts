import { addDays, minutesOfDay } from "@/lib/time";

/**
 * Suggestions for recovering a missed task: when to redo it, and how to split
 * it. Pure functions; the UI lets the user change every suggestion.
 */

export const MISS_REASONS = ["no_time", "too_hard", "forgot", "not_feeling"] as const;
export type MissReason = (typeof MISS_REASONS)[number];

export const MISS_REASON_LABELS: Record<MissReason, string> = {
  no_time: "No time",
  too_hard: "Too hard",
  forgot: "Forgot",
  not_feeling: "Didn't feel like it",
};

/** Plans with this many tasks or more already count as full when there's no capacity history. */
export const DEFAULT_DAY_LIMIT = 4;
/** After this local time, today is too late to suggest. */
const LATEST_SAME_DAY = "20:00";
const EVENING_DEFAULT = "18:00";

export type Slot = { date: string; startTime: string };

function nextFullHourAfter(hhmm: string, plusHours: number): string {
  const minutes = minutesOfDay(hhmm);
  const hour = Math.min(23, Math.floor(minutes / 60) + plusHours);
  return `${String(hour).padStart(2, "0")}:00`;
}

/**
 * The first day from today (if it's early enough) up to a week ahead that
 * isn't already full. Keeps the task's own time when it's on a later day.
 */
export function suggestSlot(input: {
  today: string;
  nowTime: string;
  originalStartTime: string | null;
  plannedCounts: Map<string, number>;
  capacity: number | null;
}): Slot {
  const limit = input.capacity ?? DEFAULT_DAY_LIMIT;
  const firstDay = input.nowTime < LATEST_SAME_DAY ? input.today : addDays(input.today, 1);

  for (let i = 0; i < 7; i++) {
    const date = addDays(firstDay, i);
    if ((input.plannedCounts.get(date) ?? 0) >= limit) continue;
    if (date === input.today) {
      const soonest = nextFullHourAfter(input.nowTime, 1);
      const time =
        input.originalStartTime && input.originalStartTime > soonest
          ? input.originalStartTime
          : soonest;
      return { date, startTime: time };
    }
    return { date, startTime: input.originalStartTime ?? EVENING_DEFAULT };
  }
  // Every day is full: tomorrow anyway, the user can change it.
  return { date: addDays(input.today, 1), startTime: input.originalStartTime ?? EVENING_DEFAULT };
}

export type SplitPart = { title: string; date: string; startTime: string; durationMinutes: number };

/** Split a task into smaller parts on consecutive days, starting from a slot. */
export function suggestSplit(
  task: { title: string; durationMinutes: number },
  parts: number,
  start: Slot,
  titles?: string[],
): SplitPart[] {
  const count = Math.min(4, Math.max(2, parts));
  const duration = Math.max(15, Math.round(task.durationMinutes / count / 5) * 5);
  return Array.from({ length: count }, (_, i) => ({
    title: titles?.[i]?.trim() || `${task.title} (part ${i + 1} of ${count})`,
    date: addDays(start.date, i),
    startTime: start.startTime,
    durationMinutes: duration,
  }));
}

/** "Forgot" gets a tighter reminder next time; other reasons keep the task's own interval. */
export function intervalAfterMiss(reason: MissReason, original: number | null): number | null {
  return reason === "forgot" ? 1 : original;
}
