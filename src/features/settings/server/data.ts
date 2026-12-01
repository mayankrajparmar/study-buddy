import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db/client";

/**
 * Start fresh: delete all tasks (and their focus sessions), repeating tasks,
 * goals, revision topics, report cards and alerts. The account, settings,
 * subjects and connected devices stay.
 */
export async function deleteAllActivity(userId: string): Promise<void> {
  await db().transaction(async (tx) => {
    await tx.delete(schema.tasks).where(eq(schema.tasks.userId, userId));
    await tx.delete(schema.recurrenceRules).where(eq(schema.recurrenceRules.userId, userId));
    await tx.delete(schema.goals).where(eq(schema.goals.userId, userId));
    await tx.delete(schema.notifications).where(eq(schema.notifications.userId, userId));
    await tx.delete(schema.revisionItems).where(eq(schema.revisionItems.userId, userId));
    await tx.delete(schema.weeklyReports).where(eq(schema.weeklyReports.userId, userId));
    await tx
      .update(schema.userSettings)
      .set({ lastBriefingOn: null, lastCheckinOn: null, lastReportOn: null })
      .where(eq(schema.userSettings.userId, userId));
  });
}
