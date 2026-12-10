import type { Language } from "@/features/settings/types";
import type { Quote } from "./pool";

export const QUOTE_MIN = 12;
export const QUOTE_MAX = 110;

/** Key that two copies of the same line share, whatever the case or punctuation. */
export function quoteKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

/**
 * Tidy a quote the AI wrote: drop wrapping quote marks and any "— Someone"
 * attribution (it may be made up). Null if it's unusable.
 */
export function cleanAiQuote(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let text = raw.trim().replace(/\s+/g, " ");
  text = text.replace(/\s*[-–—~]\s*[A-Z][\w .'’]{1,40}$/u, "");
  text = text.replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").trim();
  if (/[ऀ-ॿ]/.test(text)) return null; // Roman script only
  if (text.length < QUOTE_MIN || text.length > QUOTE_MAX) return null;
  return text;
}

/**
 * A quote the user hasn't seen, in their language ("mix" draws from both).
 * Once every quote has been shown, the one shown longest ago comes back.
 */
export function pickQuote(
  pool: readonly Quote[],
  language: Language,
  shown: ReadonlyMap<string, Date>,
  random: () => number = Math.random,
): Quote {
  const candidates = language === "mix" ? pool : pool.filter((q) => q.lang === language);
  const list = candidates.length > 0 ? candidates : pool;
  const fresh = list.filter((q) => !shown.has(q.id));
  if (fresh.length > 0) return fresh[Math.floor(random() * fresh.length)] ?? fresh[0];
  return list.reduce((oldest, q) =>
    (shown.get(q.id)?.getTime() ?? 0) < (shown.get(oldest.id)?.getTime() ?? 0) ? q : oldest,
  );
}
