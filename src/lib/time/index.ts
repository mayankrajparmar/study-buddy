import { TZDate } from "@date-fns/tz";

/**
 * Time-zone helpers. Dates the user sees are local calendar strings
 * ("YYYY-MM-DD") and times are "HH:mm"; instants are UTC `Date`s.
 */

const pad = (value: number) => String(value).padStart(2, "0");

/** "09:30:00" → "09:30". */
export function toHHmm(time: string): string {
  return time.slice(0, 5);
}

/** Minutes since local midnight for an "HH:mm" string. */
export function minutesOfDay(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** The UTC instant of a local date and time in a time zone. */
export function zonedToUtc(date: string, hhmm: string, timeZone: string): Date {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = hhmm.split(":").map(Number);
  return new Date(new TZDate(y, mo - 1, d, h, mi, 0, timeZone).getTime());
}

/** Local calendar date, time and ISO weekday of an instant in a time zone. */
export function localParts(instant: Date, timeZone: string) {
  const z = new TZDate(instant.getTime(), timeZone);
  const isoWeekday = z.getDay() === 0 ? 7 : z.getDay();
  return {
    date: `${z.getFullYear()}-${pad(z.getMonth() + 1)}-${pad(z.getDate())}`,
    time: `${pad(z.getHours())}:${pad(z.getMinutes())}`,
    minutes: z.getHours() * 60 + z.getMinutes(),
    isoWeekday,
  };
}

/** Today's local date in a time zone. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  return localParts(now, timeZone).date;
}

/** Add whole days to a "YYYY-MM-DD" date (calendar arithmetic, zone-free). */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  return `${utc.getUTCFullYear()}-${pad(utc.getUTCMonth() + 1)}-${pad(utc.getUTCDate())}`;
}

/** ISO weekday (1 = Monday … 7 = Sunday) of a "YYYY-MM-DD" date. */
export function isoWeekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return day === 0 ? 7 : day;
}

/** Inclusive list of dates from `from` to `to`. */
export function dateRange(from: string, to: string): string[] {
  const out: string[] = [];
  for (let current = from; current <= to; current = addDays(current, 1)) out.push(current);
  return out;
}

/** True when a string is a valid IANA time zone name. */
export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** "2026-11-30" → "Mon, 30 Nov" for display. */
export function formatDayLabel(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** "14:30" → "2:30 pm". */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${pad(m)} ${suffix}`;
}

/**
 * Time zones for a picker. ICU sometimes lists legacy names (Asia/Calcutta
 * instead of Asia/Kolkata), so the current value is always included.
 */
export function listTimeZones(current: string): string[] {
  const zones = new Set(Intl.supportedValuesOf("timeZone"));
  zones.add(current);
  if (zones.has("Asia/Calcutta")) {
    zones.delete("Asia/Calcutta");
    zones.add("Asia/Kolkata");
  }
  return [...zones].sort();
}
