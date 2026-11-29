/**
 * List the accounts on this deployment.
 *
 *   npm run user:list
 */
import "dotenv/config";
import { asc } from "drizzle-orm";
import { db, schema } from "@/lib/db/client";

async function main() {
  const users = await db()
    .select({ email: schema.user.email, name: schema.user.name, createdAt: schema.user.createdAt })
    .from(schema.user)
    .orderBy(asc(schema.user.createdAt));

  if (users.length === 0) {
    console.log("\nNo accounts yet. Create one with npm run user:create.\n");
  } else {
    console.table(
      users.map((u) => ({
        email: u.email,
        name: u.name,
        created: u.createdAt.toISOString().slice(0, 10),
      })),
    );
  }
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
