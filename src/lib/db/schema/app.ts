import { sql } from "drizzle-orm";
import {
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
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
  ...timestamps,
});

export const subjects = pgTable(
  "subjects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    name: text("name").notNull(),
    ...timestamps,
  },
  (t) => [uniqueIndex("subjects_user_name_idx").on(t.userId, sql`lower(${t.name})`)],
);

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
});

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    subjectId: uuid("subject_id").references(() => subjects.id, { onDelete: "set null" }),
    recurrenceRuleId: uuid("recurrence_rule_id").references(() => recurrenceRules.id, {
      onDelete: "set null",
    }),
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
    missReason: text("miss_reason"),
    ...timestamps,
  },
  (t) => [
    index("tasks_user_date_idx").on(t.userId, t.date),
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
);

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: userId(),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  userAgent: text("user_agent"),
  lastSuccessAt: timestamp("last_success_at", { withTimezone: true }),
  ...timestamps,
});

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
    source: messageSourceEnum("source").notNull(),
    provider: text("provider"),
    delivered: integer("delivered").notNull().default(0),
    action: notificationActionEnum("action"),
    meta: jsonb("meta"),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_user_sent_idx").on(t.userId, t.sentAt)],
);
