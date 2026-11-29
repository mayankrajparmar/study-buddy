import { addDays, dateRange, isoWeekdayOf } from "@/lib/time";

/** How far ahead repeating tasks get real rows, in days (including today). */
export const MATERIALIZE_DAYS = 14;

export type RecurrencePattern = "daily" | "weekdays" | "weekly";

export type RecurrenceShape = {
  pattern: RecurrencePattern;
  daysOfWeek: number[];
  startsOn: string;
  endsOn: string | null;
};

/** Whether a repeating task has an occurrence on a local date. */
export function occursOn(rule: RecurrenceShape, date: string): boolean {
  if (date < rule.startsOn) return false;
  if (rule.endsOn && date > rule.endsOn) return false;
  switch (rule.pattern) {
    case "daily":
      return true;
    case "weekdays":
      return rule.daysOfWeek.includes(isoWeekdayOf(date));
    case "weekly":
      return isoWeekdayOf(date) === isoWeekdayOf(rule.startsOn);
  }
}

/**
 * Dates that still need task rows: after what's already materialized (and not
 * before today), up to the horizon.
 */
export function datesToMaterialize(
  rule: RecurrenceShape & { materializedUntil: string | null },
  today: string,
): { dates: string[]; horizon: string } {
  const horizon = addDays(today, MATERIALIZE_DAYS - 1);
  const after = rule.materializedUntil ? addDays(rule.materializedUntil, 1) : rule.startsOn;
  const from = after > today ? after : today;
  if (from > horizon) return { dates: [], horizon };
  return { dates: dateRange(from, horizon).filter((d) => occursOn(rule, d)), horizon };
}
