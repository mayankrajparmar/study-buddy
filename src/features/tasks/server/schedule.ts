import "server-only";
import {
  dayEndsAt,
  firstReminderAt,
  nextReminderAfter,
  type ReminderSettings,
  type TaskTiming,
} from "@/features/reminders/rules";
import type { Settings } from "@/features/settings/types";
import { toHHmm } from "@/lib/time";

export function toReminderSettings(settings: Settings): ReminderSettings {
  return {
    timezone: settings.timezone,
    defaultIntervalHours: settings.defaultIntervalHours,
    quietStart: settings.quietStart,
    quietEnd: settings.quietEnd,
  };
}

export function timingOf(task: {
  date: string;
  startTime: string | null;
  intervalHours: number | null;
}): TaskTiming {
  return {
    date: task.date,
    startTime: task.startTime ? toHHmm(task.startTime) : null,
    intervalHours: task.intervalHours,
  };
}

/** Schedule for a task that hasn't been reminded yet (new, edited or reopened). */
export function freshSchedule(task: TaskTiming, settings: Settings, now: Date) {
  const rs = toReminderSettings(settings);
  return {
    dayEndsAt: dayEndsAt(task.date, rs),
    nextReminderAt: firstReminderAt(task, rs, now),
  };
}

/** Schedule for an active task after settings change, keeping its reminder history. */
export function rescheduleActive(
  task: TaskTiming & { remindersSent: number; lastRemindedAt: Date | null },
  settings: Settings,
  now: Date,
) {
  const rs = toReminderSettings(settings);
  const next =
    task.remindersSent === 0 || !task.lastRemindedAt
      ? firstReminderAt(task, rs, now)
      : nextReminderAfter(task.lastRemindedAt, task, rs);
  // A repeat that's already overdue goes out on the next dispatcher run.
  return { dayEndsAt: dayEndsAt(task.date, rs), nextReminderAt: next && next < now ? now : next };
}
