import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db/client";
import { STARTER_SUBJECTS } from "../types";

/** Subject names for the picker: the starter list plus anything the user added. */
export async function listSubjects(userId: string): Promise<string[]> {
  const rows = await db()
    .select({ name: schema.subjects.name })
    .from(schema.subjects)
    .where(eq(schema.subjects.userId, userId))
    .orderBy(asc(schema.subjects.name));
  const seen = new Set(STARTER_SUBJECTS.map((s) => s.toLowerCase()));
  const extra = rows.map((r) => r.name).filter((name) => !seen.has(name.toLowerCase()));
  return [...STARTER_SUBJECTS, ...extra];
}

/** Id of the user's subject with this name (case-insensitive), created if needed. */
export async function ensureSubjectId(userId: string, name: string | null): Promise<string | null> {
  if (!name) return null;
  const trimmed = name.trim();
  if (!trimmed) return null;

  await db().insert(schema.subjects).values({ userId, name: trimmed }).onConflictDoNothing();
  const [row] = await db()
    .select({ id: schema.subjects.id })
    .from(schema.subjects)
    .where(
      and(
        eq(schema.subjects.userId, userId),
        sql`lower(${schema.subjects.name}) = lower(${trimmed})`,
      ),
    )
    .limit(1);
  return row?.id ?? null;
}
