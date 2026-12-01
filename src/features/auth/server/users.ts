import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db/client";
import { firstName } from "../names";

/** A user's first name, for messages sent outside a request (dispatcher, digests). */
export async function firstNameOf(userId: string): Promise<string> {
  const [row] = await db()
    .select({ name: schema.user.name })
    .from(schema.user)
    .where(eq(schema.user.id, userId))
    .limit(1);
  return firstName(row?.name);
}
