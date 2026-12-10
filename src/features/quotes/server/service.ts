import "server-only";
import { eq, sql } from "drizzle-orm";
import type { Language } from "@/features/settings/types";
import { db, schema } from "@/lib/db/client";
import { cleanAiQuote, pickQuote, quoteKey } from "../pick";
import { QUOTES } from "../pool";

const { shownQuotes } = schema;

/**
 * The quote to send with this notification, recorded so it never repeats:
 * the AI's own line when it wrote a new one, otherwise an unseen line from
 * the pool in the user's language.
 */
export async function chooseQuote(
  userId: string,
  language: Language,
  aiQuote: unknown,
  now = new Date(),
): Promise<string> {
  const rows = await db()
    .select({ key: shownQuotes.quoteKey, at: shownQuotes.shownAt })
    .from(shownQuotes)
    .where(eq(shownQuotes.userId, userId));
  const shown = new Map(rows.map((r) => [r.key, r.at]));

  const cleaned = cleanAiQuote(aiQuote);
  const aiKey = cleaned ? `ai:${quoteKey(cleaned)}` : null;
  // An AI line that matches a pool line counts as that pool line.
  const poolMatch = cleaned ? QUOTES.find((q) => quoteKey(q.text) === quoteKey(cleaned)) : null;

  let key: string;
  let text: string;
  if (cleaned && aiKey && !shown.has(aiKey) && !(poolMatch && shown.has(poolMatch.id))) {
    key = poolMatch?.id ?? aiKey;
    text = cleaned;
  } else {
    const quote = pickQuote(QUOTES, language, shown);
    key = quote.id;
    text = quote.text;
  }

  await db()
    .insert(shownQuotes)
    .values({ userId, quoteKey: key, shownAt: now })
    .onConflictDoUpdate({
      target: [shownQuotes.userId, shownQuotes.quoteKey],
      set: { shownAt: sql`excluded.shown_at` },
    });
  return text;
}
