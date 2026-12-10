import { is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import * as schema from "./index";

/*
 * Supabase serves every table in the public schema through its Data API.
 * The app connects as the table owner, which RLS doesn't restrict, so RLS
 * with no policies locks the API out without affecting the app.
 */
describe("database schema", () => {
  const tables = (Object.values(schema) as unknown[]).filter((value): value is PgTable =>
    is(value, PgTable),
  );

  it("finds the tables", () => {
    expect(tables.length).toBeGreaterThanOrEqual(15);
  });

  it.each(tables.map((t) => [getTableConfig(t).name, t] as const))(
    "%s has row-level security enabled",
    (_, table) => {
      expect(getTableConfig(table).enableRLS).toBe(true);
    },
  );
});
