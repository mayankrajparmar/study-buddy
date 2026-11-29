import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/lib/env";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __studyBuddyDb?: Database };

function create(): Database {
  const pool = new Pool({
    connectionString: env().DATABASE_URL,
    // Small pool, short idle time: idle sockets close before a serverless
    // instance is frozen, so a resumed instance never reuses a dead one.
    max: 5,
    idleTimeoutMillis: 5_000,
    // Fail fast instead of hanging until the platform's time limit.
    connectionTimeoutMillis: 10_000,
    query_timeout: 20_000,
    keepAlive: true,
  });
  // A broken idle client must not crash the process; the pool replaces it.
  pool.on("error", (error) => console.warn("[db] idle client error:", error.message));
  // On Vercel Fluid compute, closes idle connections before the instance suspends.
  // Elsewhere (local dev, other hosts) it does nothing.
  attachDatabasePool(pool);
  return drizzle(pool, { schema, casing: "snake_case" });
}

/** Shared Drizzle client; reused across requests and hot reloads. */
export function db(): Database {
  if (!globalForDb.__studyBuddyDb) {
    globalForDb.__studyBuddyDb = create();
  }
  return globalForDb.__studyBuddyDb;
}

export { schema };
