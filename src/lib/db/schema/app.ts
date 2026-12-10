import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const personaEnum = pgEnum("persona", ["mummy", "strict_coach", "calm_friend"]);
export const languageEnum = pgEnum("message_language", ["en", "hinglish", "mix"]);
export const taskStatusEnum = pgEnum("task_status", [
  "upcoming",
  "reminding",
  "done",
  "skipped",
  "missed",
]);
export const recurrencePatternEnum = pgEnum("recurrence_pattern", ["daily", "weekdays", "weekly"]);
export const goalStatusEnum = pgEnum("goal_status", ["active", "done", "archived"]);
export const messageSourceEnum = pgEnum("message_source", ["template", "ai"]);
export const notificationActionEnum = pgEnum("notification_action", [
  "done",
  "snooze",
  "skip",
  "opened",
]);

const userId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const userSettings = pgTable("user_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  timezone: text("timezone").notNull(),
  persona: personaEnum("persona").notNull().default("mummy"),
  intensity: smallint("intensity").notNull().default(3),
  language: languageEnum("language").notNull().default("hinglish"),
  defaultIntervalHours: smallint("default_interval_hours").notNull().default(2),
  /** Quiet hours as local "HH:mm" times; null start/end means no quiet hours. */
  quietStart: time("quiet_start").default("23:00"),
  quietEnd: time("quiet_end").default("06:00"),
  /** Max reminders per local day across all tasks; null means no cap. */
  dailyCap: smallint("daily_cap"),
  onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
  /** Morning briefing and evening check-in, local "HH:mm"; null = off. */
  briefingTime: time("briefing_time").default("08:00"),
  checkinTime: time("checkin_time").default("21:30"),
  /** Local dates they were last sent, so each goes out once a day. */
  lastBriefingOn: date("last_briefing_on"),
  lastCheckinOn: date("last_checkin_on"),
  /** Weekly report card on Sunday evening (at the check-in time), replacing that day's check-in. */
  weeklyReport: boolean("weekly_report").notNull().default(true),
  /** A motivational quote under every notification, never repeated. */
  quotes: boolean("quotes").notNull().default(true),
  lastReportOn: date("last_report_on"),
  ...timestamps,
}).enableRLS();

export const subjects = pgTable(
  "subjects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    name: text("name").notNull(),
    ...timestamps,
  },
  (t) => [uniqueIndex("subjects_user_name_idx").on(t.userId, sql`lower(${t.name})`)],
).enableRLS();

export const recurrenceRules = pgTable("recurrence_rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: userId(),
  title: text("title").notNull(),
  notes: text("notes"),
  subjectId: uuid("subject_id").references(() => subjects.id, { onDelete: "set null" }),
  startTime: time("start_time"),
  durationMinutes: smallint("duration_minutes").notNull(),
  intervalHours: smallint("interval_hours"),
  pattern: recurrencePatternEnum("pattern").notNull(),
  /** ISO weekdays (1 = Monday … 7 = Sunday) for "weekdays" and "weekly". */
  daysOfWeek: smallint("days_of_week")
    .array()
    .notNull()
    .default(sql`'{}'::smallint[]`),
  startsOn: date("starts_on").notNull(),
  endsOn: date("ends_on"),
  /** Last local date for which task rows have been created. */
  materializedUntil: date("materialized_until"),
  ...timestamps,
}).enableRLS();

export const goals = pgTable("goals", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: userId(),
  title: text("title").notNull(),
  subjectId: uuid("subject_id").references(() => subjects.id, { onDelete: "set null" }),
  /** Local date the goal should be finished by. */
  deadline: date("deadline").notNull(),
  status: goalStatusEnum("status").notNull().default("active"),
  ...timestamps,
}).enableRLS();

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    subjectId: uuid("subject_id").references(() => subjects.id, { onDelete: "set null" }),
    recurrenceRuleId: uuid("recurrence_rule_id").references(() => recurrenceRules.id, {
      onDelete: "set null",
    }),
    goalId: uuid("goal_id").references(() => goals.id, { onDelete: "set null" }),
    /** The missed task this one was rescheduled or split from. */
    sourceTaskId: uuid("source_task_id"),
    title: text("title").notNull(),
    notes: text("notes"),
    /** Local calendar date in the user's time zone. */
    date: date("date").notNull(),
    /** Local start time "HH:mm"; null means "sometime today". */
    startTime: time("start_time"),
    durationMinutes: smallint("duration_minutes").notNull().default(30),
    /** Reminder repeat interval in hours; null means use the user's default. */
    intervalHours: smallint("interval_hours"),
    status: taskStatusEnum("status").notNull().default("upcoming"),
    reminderLevel: smallint("reminder_level").notNull().default(0),
    remindersSent: smallint("reminders_sent").notNull().default(0),
    nextReminderAt: timestamp("next_reminder_at", { withTimezone: true }),
    lastRemindedAt: timestamp("last_reminded_at", { withTimezone: true }),
    /** When the task's day ends (start of quiet hours); unfinished tasks become missed. */
    dayEndsAt: timestamp("day_ends_at", { withTimezone: true }).notNull(),
    /** Set while a dispatcher run is working on the task, so runs never double-send. */
    claimedAt: timestamp("claimed_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    /** Why it was missed or skipped: cant_today, no_time, too_hard, forgot, not_feeling, dropped. */
    missReason: text("miss_reason"),
    /** When a missed task was dealt with in the review (rescheduled, split or dropped). */
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("tasks_user_date_idx").on(t.userId, t.date),
    index("tasks_goal_idx").on(t.goalId),
    index("tasks_due_idx")
      .on(t.nextReminderAt)
      .where(sql`${t.status} in ('upcoming', 'reminding')`),
    index("tasks_day_end_idx")
      .on(t.dayEndsAt)
      .where(sql`${t.status} in ('upcoming', 'reminding')`),
    uniqueIndex("tasks_rule_date_idx")
      .on(t.recurrenceRuleId, t.date)
      .where(sql`${t.recurrenceRuleId} is not null`),
  ],
).enableRLS();

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: userId(),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  userAgent: text("user_agent"),
  lastSuccessAt: timestamp("last_success_at", { withTimezone: true }),
  ...timestamps,
}).enableRLS();

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    taskIds: uuid("task_ids")
      .array()
      .notNull()
      .default(sql`'{}'::uuid[]`),
    kind: text("kind").notNull(),
    level: smallint("level").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    /** Motivational line sent under the message, if quotes are on. */
    quote: text("quote"),
    source: messageSourceEnum("source").notNull(),
    provider: text("provider"),
    delivered: integer("delivered").notNull().default(0),
    action: notificationActionEnum("action"),
    meta: jsonb("meta"),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_user_sent_idx").on(t.userId, t.sentAt)],
).enableRLS();

/** One block of focused work on a task. Time comes from timestamps, so it survives the app closing. */
export const focusSessions = pgTable(
  "focus_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    /** Null while running. Set to the planned end when it runs out, or earlier when stopped. */
    endedAt: timestamp("ended_at", { withTimezone: true }),
    plannedMinutes: smallint("planned_minutes").notNull(),
    breakMinutes: smallint("break_minutes").notNull(),
  },
  (t) => [
    index("focus_sessions_task_idx").on(t.taskId),
    index("focus_sessions_running_idx")
      .on(t.startedAt)
      .where(sql`${t.endedAt} is null`),
  ],
).enableRLS();

/** A finished topic to revise 1, 3, 7 and 14 days after it was studied. */
export const revisionItems = pgTable(
  "revision_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    topic: text("topic").notNull(),
    notes: text("notes"),
    subjectId: uuid("subject_id").references(() => subjects.id, { onDelete: "set null" }),
    sourceTaskId: uuid("source_task_id").references(() => tasks.id, { onDelete: "set null" }),
    /** Local date it was studied; reviews are counted from here. */
    learnedOn: date("learned_on").notNull(),
    /** Reviews done so far (0–4). At 4 it's finished. */
    stage: smallint("stage").notNull().default(0),
    /** Local date the next review is due; null once finished. */
    nextReviewOn: date("next_review_on"),
    lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("revision_items_due_idx").on(t.userId, t.nextReviewOn),
    uniqueIndex("revision_items_task_idx")
      .on(t.sourceTaskId)
      .where(sql`${t.sourceTaskId} is not null`),
  ],
).enableRLS();

/** The Sunday report card, kept so past weeks can be looked back on. */
export const weeklyReports = pgTable(
  "weekly_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    /** Monday of the week (local date). */
    weekStart: date("week_start").notNull(),
    planned: smallint("planned").notNull(),
    done: smallint("done").notNull(),
    missed: smallint("missed").notNull(),
    bestSubject: text("best_subject"),
    streak: smallint("streak").notNull(),
    focusMinutes: integer("focus_minutes").notNull(),
    revisions: smallint("revisions").notNull(),
    message: text("message").notNull(),
    ...timestamps,
  },
  (t) => [uniqueIndex("weekly_reports_user_week_idx").on(t.userId, t.weekStart)],
).enableRLS();

/**
 * Every quote a user has been sent, so none repeats. Kept apart from
 * notifications so clearing the alert history doesn't reset it.
 */
export const shownQuotes = pgTable(
  "shown_quotes",
  {
    userId: userId(),
    /** A pool quote's id, or "ai:" plus the normalised text of an AI-written one. */
    quoteKey: text("quote_key").notNull(),
    shownAt: timestamp("shown_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.quoteKey] })],
).enableRLS();
