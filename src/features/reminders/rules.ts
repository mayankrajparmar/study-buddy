import { addDays, localParts, minutesOfDay, zonedToUtc } from "@/lib/time";

/**
 * Reminder timing rules. Pure functions only: no database, no clock reads
 * (callers pass `now`), so every rule is unit-tested.
 */

export const MIN_INTERVAL_HOURS = 1;
export const MAX_INTERVAL_HOURS = 24;
export const SNOOZE_HOURS = 1;
export const MAX_LEVEL = 4;
/** First reminder for a task with no start time. */
export const UNTIMED_REMINDER_TIME = "09:00";

const HOUR_MS = 60 * 60 * 1000;

export type ReminderSettings = {
  timezone: string;
  defaultIntervalHours: number;
  /** Local "HH:mm"; both null when quiet hours are off. */
  quietStart: string | null;
  quietEnd: string | null;
};

export type TaskTiming = {
  /** Local "YYYY-MM-DD". */
  date: string;
  /** Local "HH:mm" or null for "sometime that day". */
  startTime: string | null;
  /** Hours between repeats, or null to use the user's default. */
  intervalHours: number | null;
};

export type MessageKind = "start" | "repeat" | "shout";

function hasQuietHours(s: ReminderSettings): s is ReminderSettings & {
  quietStart: string;
  quietEnd: string;
} {
  return Boolean(s.quietStart && s.quietEnd && s.quietStart !== s.quietEnd);
}

export function clampInterval(hours: number): number {
  return Math.min(MAX_INTERVAL_HOURS, Math.max(MIN_INTERVAL_HOURS, Math.round(hours)));
}

export function effectiveIntervalHours(task: TaskTiming, settings: ReminderSettings): number {
  return clampInterval(task.intervalHours ?? settings.defaultIntervalHours);
}

/** True when the instant falls inside the user's quiet hours (which may cross midnight). */
export function isInQuietHours(instant: Date, settings: ReminderSettings): boolean {
  if (!hasQuietHours(settings)) return false;
  const now = localParts(instant, settings.timezone).minutes;
  const start = minutesOfDay(settings.quietStart);
  const end = minutesOfDay(settings.quietEnd);
  return start < end ? now >= start && now < end : now >= start || now < end;
}

/** If the instant is inside quiet hours, the moment they end; otherwise the instant itself. */
export function moveOutOfQuietHours(instant: Date, settings: ReminderSettings): Date {
  if (!hasQuietHours(settings) || !isInQuietHours(instant, settings)) return instant;
  const { date } = localParts(instant, settings.timezone);
  const sameDay = zonedToUtc(date, settings.quietEnd, settings.timezone);
  return sameDay > instant
    ? sameDay
    : zonedToUtc(addDays(date, 1), settings.quietEnd, settings.timezone);
}

/**
 * When a task's day is over: the start of quiet hours that evening (or that
 * night after midnight), or local midnight when quiet hours are off.
 */
export function dayEndsAt(date: string, settings: ReminderSettings): Date {
  if (!hasQuietHours(settings)) {
    return zonedToUtc(addDays(date, 1), "00:00", settings.timezone);
  }
  const startsInEvening = minutesOfDay(settings.quietStart) >= 12 * 60;
  return zonedToUtc(
    startsInEvening ? date : addDays(date, 1),
    settings.quietStart,
    settings.timezone,
  );
}

/** Null when the candidate falls on or after the end of the task's day. */
function withinDay(candidate: Date, dayEnd: Date): Date | null {
  return candidate < dayEnd ? candidate : null;
}

/**
 * The first reminder for a newly created or edited task: its start time
 * (09:00 if untimed). If that has already passed, one interval from now.
 */
export function firstReminderAt(
  task: TaskTiming,
  settings: ReminderSettings,
  now: Date,
): Date | null {
  const base = zonedToUtc(task.date, task.startTime ?? UNTIMED_REMINDER_TIME, settings.timezone);
  const interval = effectiveIntervalHours(task, settings);
  const candidate = base > now ? base : new Date(now.getTime() + interval * HOUR_MS);
  return withinDay(moveOutOfQuietHours(candidate, settings), dayEndsAt(task.date, settings));
}

/** The next repeat after a reminder was sent, or null when the day ends first. */
export function nextReminderAfter(
  sentAt: Date,
  task: TaskTiming,
  settings: ReminderSettings,
): Date | null {
  const interval = effectiveIntervalHours(task, settings);
  const candidate = new Date(sentAt.getTime() + interval * HOUR_MS);
  return withinDay(moveOutOfQuietHours(candidate, settings), dayEndsAt(task.date, settings));
}

/** Snooze: one hour from now, respecting quiet hours and the end of the day. */
export function snoozeUntil(now: Date, task: TaskTiming, settings: ReminderSettings): Date | null {
  const candidate = new Date(now.getTime() + SNOOZE_HOURS * HOUR_MS);
  return withinDay(moveOutOfQuietHours(candidate, settings), dayEndsAt(task.date, settings));
}

/** Level of the reminder about to be sent: 1 for the first, +1 per repeat, max 4. */
export function levelForSend(remindersAlreadySent: number): number {
  return Math.min(MAX_LEVEL, Math.max(1, remindersAlreadySent + 1));
}

/**
 * Intensity shifts the wording, never the timing. 1–2 keep later levels
 * mild, 3 follows the level, 4–5 get sharp one step sooner.
 */
export function toneLevel(level: number, intensity: number): number {
  if (level <= 1) return 1;
  const cap = intensity <= 1 ? 2 : intensity === 2 ? 3 : MAX_LEVEL;
  const boosted = intensity >= 4 ? level + 1 : level;
  return Math.min(cap, MAX_LEVEL, boosted);
}

export function kindForTone(tone: number): MessageKind {
  if (tone <= 1) return "start";
  if (tone >= MAX_LEVEL) return "shout";
  return "repeat";
}

/** Whether the daily cap blocks a send. The first reminder of each task always goes out. */
export function capBlocks(
  dailyCap: number | null,
  sentToday: number,
  remindersAlreadySent: number,
): boolean {
  if (dailyCap === null) return false;
  if (remindersAlreadySent === 0) return false;
  return sentToday >= dailyCap;
}

/** A briefing or check-in that couldn't go out within this long after its time is skipped for the day. */
export const DIGEST_WINDOW_MINUTES = 180;

/**
 * Whether a once-a-day message (morning briefing, evening check-in) is due:
 * it's switched on, its local time has passed today (but not by more than the
 * window), it hasn't gone out today, and it isn't quiet hours.
 */
export function digestDue(
  now: Date,
  settings: ReminderSettings,
  time: string | null,
  lastSentOn: string | null,
): boolean {
  if (!time) return false;
  const { date, minutes } = localParts(now, settings.timezone);
  if (lastSentOn !== null && lastSentOn >= date) return false;
  const at = minutesOfDay(time);
  if (minutes < at || minutes >= at + DIGEST_WINDOW_MINUTES) return false;
  return !isInQuietHours(now, settings);
}
