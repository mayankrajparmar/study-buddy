import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __studyBuddyDb?: Database };

function create(): Database {
  const client = postgres(env().DATABASE_URL, {
    // Serverless functions are short-lived: keep the pool tiny.
    max: 5,
    // Supabase's pooled (transaction-mode) connection doesn't support prepared statements.
    prepare: false,
  });
  return drizzle(client, { schema, casing: "snake_case" });
}

/** Shared Drizzle client; reused across hot reloads in development. */
export function db(): Database {
  if (!globalForDb.__studyBuddyDb) {
    globalForDb.__studyBuddyDb = create();
  }
  return globalForDb.__studyBuddyDb;
}

export { schema };
