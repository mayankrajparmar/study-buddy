import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db/client";
import { env } from "@/lib/env";
import { toHHmm } from "@/lib/time";
import type { Settings } from "../types";

type SettingsRow = typeof schema.userSettings.$inferSelect;

export function rowToSettings(row: SettingsRow): Settings {
  return {
    timezone: row.timezone,
    persona: row.persona,
    intensity: row.intensity,
    language: row.language,
    defaultIntervalHours: row.defaultIntervalHours,
    quietStart: row.quietStart ? toHHmm(row.quietStart) : null,
    quietEnd: row.quietEnd ? toHHmm(row.quietEnd) : null,
    dailyCap: row.dailyCap,
    briefingTime: row.briefingTime ? toHHmm(row.briefingTime) : null,
    checkinTime: row.checkinTime ? toHHmm(row.checkinTime) : null,
    weeklyReport: row.weeklyReport,
    quotes: row.quotes,
    onboarded: row.onboardedAt !== null,
  };
}

/** Creates the default settings row for a user if it doesn't exist yet. */
export async function ensureSettings(userId: string): Promise<Settings> {
  const existing = await db().query.userSettings.findFirst({
    where: eq(schema.userSettings.userId, userId),
  });
  if (existing) return rowToSettings(existing);

  const [created] = await db()
    .insert(schema.userSettings)
    .values({ userId, timezone: env().DEFAULT_TIMEZONE })
    .onConflictDoNothing()
    .returning();
  if (created) return rowToSettings(created);

  // Lost a race with a parallel insert: read the winner.
  const row = await db().query.userSettings.findFirst({
    where: eq(schema.userSettings.userId, userId),
  });
  if (!row) throw new Error(`Could not create settings for user ${userId}`);
  return rowToSettings(row);
}

export const getSettings = ensureSettings;
