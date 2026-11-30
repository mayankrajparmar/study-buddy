import { addDays, dateRange, isoWeekdayOf } from "@/lib/time";

/**
 * Progress statistics. Pure functions over per-day counts, so the rules
 * (streaks, freezes, capacity) are unit-tested without a database.
 */

export type DayCounts = {
  /** Tasks planned that day. */
  total: number;
  done: number;
  /** Missed and never explained in the review. Skips ("Can't today") don't count. */
  unexplainedMissed: number;
};

export type DayMap = Map<string, DayCounts>;

/** Days a freeze must wait after the previous one. */
export const FREEZE_EVERY_DAYS = 7;
/** Days of history used for the capacity hint. */
export const CAPACITY_WINDOW_DAYS = 14;
/** Fewer active days than this and there's no capacity hint yet. */
export const CAPACITY_MIN_DAYS = 3;

const EMPTY: DayCounts = { total: 0, done: 0, unexplainedMissed: 0 };

function counts(days: DayMap, date: string): DayCounts {
  return days.get(date) ?? EMPTY;
}

/** A day that keeps the streak alive: something done, nothing missed without a reason. */
export function isGoodDay(day: DayCounts): boolean {
  return day.done > 0 && day.unexplainedMissed === 0;
}

/**
 * A day that neither adds to nor breaks the streak: tasks were planned, none
 * done, but every one was a conscious "Can't today" or a miss with a reason.
 */
export function isPausedDay(day: DayCounts): boolean {
  return day.total > 0 && day.done === 0 && day.unexplainedMissed === 0;
}

export type Streak = {
  current: number;
  best: number;
  /** Local date of the most recent freeze inside the current streak, if any. */
  freezeUsedOn: string | null;
  /** True when today already counts; false while today is still in progress. */
  todayCounted: boolean;
};

/**
 * Consecutive good days, ending today (or yesterday while today is still in
 * progress). A day of only "Can't today" or explained misses pauses it. An
 * empty day or an unexplained miss is a bad day; one bad day is forgiven (a freeze) if the streak is running and
 * no freeze was used in the previous 7 days.
 */
export function computeStreak(days: DayMap, today: string, from: string): Streak {
  let run = 0;
  let best = 0;
  let lastFreeze: string | null = null;
  let freezeInRun: string | null = null;
  let todayCounted = false;

  for (const date of dateRange(from, today)) {
    const day = counts(days, date);
    const good = isGoodDay(day);

    if (date === today && !good) break; // today isn't over: it can't break the streak yet

    if (good) {
      run++;
      if (date === today) todayCounted = true;
    } else if (isPausedDay(day)) {
      // Explained or skipped on purpose: the streak waits.
    } else if (run > 0 && (lastFreeze === null || addDays(lastFreeze, FREEZE_EVERY_DAYS) <= date)) {
      lastFreeze = date;
      freezeInRun = date;
    } else {
      run = 0;
      freezeInRun = null;
    }
    best = Math.max(best, run);
  }

  return { current: run, best, freezeUsedOn: run > 0 ? freezeInRun : null, todayCounted };
}

/**
 * How many tasks the user usually finishes in a day: the median over recent
 * days that had something planned. Null until there's enough history.
 */
export function typicalDailyCapacity(days: DayMap, today: string): number | null {
  const window = dateRange(addDays(today, -CAPACITY_WINDOW_DAYS), addDays(today, -1));
  const done = window
    .map((date) => counts(days, date))
    .filter((day) => day.total > 0)
    .map((day) => day.done)
    .sort((a, b) => a - b);
  if (done.length < CAPACITY_MIN_DAYS) return null;
  const mid = Math.floor(done.length / 2);
  const median = done.length % 2 ? done[mid] : (done[mid - 1] + done[mid]) / 2;
  return Math.max(1, Math.round(median));
}

/** Whether a day's plan is noticeably more than the user usually finishes. */
export function isOverplanned(planned: number, capacity: number | null): boolean {
  return capacity !== null && planned >= capacity + 2;
}

export type WeekRate = {
  /** Monday of the week, "YYYY-MM-DD". */
  weekStart: string;
  planned: number;
  done: number;
  /** done / planned, or null for a week with nothing planned. */
  rate: number | null;
};

export function mondayOf(date: string): string {
  return addDays(date, 1 - isoWeekdayOf(date));
}

/** Completion rate for each of the last `weeks` weeks (Monday–Sunday), oldest first, this week last. */
export function weeklyCompletion(days: DayMap, today: string, weeks = 8): WeekRate[] {
  const thisMonday = mondayOf(today);
  return Array.from({ length: weeks }, (_, i) => {
    const weekStart = addDays(thisMonday, -7 * (weeks - 1 - i));
    const end = addDays(weekStart, 6) < today ? addDays(weekStart, 6) : today;
    let planned = 0;
    let done = 0;
    for (const date of dateRange(weekStart, end)) {
      const day = counts(days, date);
      planned += day.total;
      done += day.done;
    }
    return { weekStart, planned, done, rate: planned > 0 ? done / planned : null };
  });
}
