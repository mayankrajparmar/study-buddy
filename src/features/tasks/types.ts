export const TASK_STATUSES = ["upcoming", "reminding", "done", "skipped", "missed"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const REPEAT_OPTIONS = ["none", "daily", "weekdays", "weekly"] as const;
export type RepeatOption = (typeof REPEAT_OPTIONS)[number];

export const TASK_ACTIONS = ["done", "snooze", "skip", "reopen"] as const;
export type TaskAction = (typeof TASK_ACTIONS)[number];

export const STARTER_SUBJECTS = ["DSA", "System Design", "DBMS", "OS", "CN", "Aptitude"];

/** A task as the UI sees it. */
export type TaskView = {
  id: string;
  title: string;
  notes: string | null;
  subject: string | null;
  date: string;
  startTime: string | null;
  durationMinutes: number;
  intervalHours: number | null;
  status: TaskStatus;
  reminderLevel: number;
  remindersSent: number;
  nextReminderAt: string | null;
  recurrence: { id: string; pattern: Exclude<RepeatOption, "none">; daysOfWeek: number[] } | null;
  /** Already added to the revision queue. */
  inRevision: boolean;
};

export const STATUS_LABELS: Record<TaskStatus, string> = {
  upcoming: "Upcoming",
  reminding: "Reminding",
  done: "Done",
  skipped: "Skipped",
  missed: "Missed",
};

export const REPEAT_LABELS: Record<RepeatOption, string> = {
  none: "Doesn't repeat",
  daily: "Every day",
  weekdays: "On chosen days",
  weekly: "Every week",
};
