import { describe, expect, it } from "vitest";
import { cleanAiQuote, pickQuote, quoteKey } from "./pick";
import { QUOTES } from "./pool";

describe("quote pool", () => {
  it("has unique ids and unique lines", () => {
    expect(new Set(QUOTES.map((q) => q.id)).size).toBe(QUOTES.length);
    expect(new Set(QUOTES.map((q) => quoteKey(q.text))).size).toBe(QUOTES.length);
  });

  it("has plenty of each language, all short enough for a notification", () => {
    expect(QUOTES.filter((q) => q.lang === "en").length).toBeGreaterThanOrEqual(100);
    expect(QUOTES.filter((q) => q.lang === "hinglish").length).toBeGreaterThanOrEqual(60);
    for (const q of QUOTES) expect(cleanAiQuote(q.text)).toBe(q.text);
  });
});

describe("pickQuote", () => {
  const pool = [
    { id: "en-1", lang: "en" as const, text: "One" },
    { id: "en-2", lang: "en" as const, text: "Two" },
    { id: "hi-1", lang: "hinglish" as const, text: "Ek" },
  ];

  it("never repeats while unseen quotes remain", () => {
    const shown = new Map<string, Date>();
    const seen = new Set<string>();
    for (let i = 0; i < 2; i++) {
      const q = pickQuote(pool, "en", shown);
      expect(seen.has(q.id)).toBe(false);
      seen.add(q.id);
      shown.set(q.id, new Date(2026, 0, i + 1));
    }
    expect(seen).toEqual(new Set(["en-1", "en-2"]));
  });

  it("brings back the one shown longest ago once all are used", () => {
    const shown = new Map([
      ["en-1", new Date("2026-12-05")],
      ["en-2", new Date("2026-12-01")],
    ]);
    expect(pickQuote(pool, "en", shown).id).toBe("en-2");
  });

  it("matches the language, and mix draws from both", () => {
    expect(pickQuote(pool, "hinglish", new Map()).id).toBe("hi-1");
    const ids = new Set([0, 0.5, 0.99].map((r) => pickQuote(pool, "mix", new Map(), () => r).id));
    expect(ids.size).toBe(3);
  });
});

describe("cleanAiQuote", () => {
  it("strips wrapping quote marks and made-up attributions", () => {
    expect(cleanAiQuote("“Small steps build big futures.” — A. P. J. Kalam")).toBe(
      "Small steps build big futures.",
    );
    expect(cleanAiQuote('"Keep going, the top is near." - Unknown')).toBe(
      "Keep going, the top is near.",
    );
  });

  it("rejects Devanagari, empty and overlong quotes", () => {
    expect(cleanAiQuote("मेहनत करो, फल मिलेगा")).toBeNull();
    expect(cleanAiQuote("")).toBeNull();
    expect(cleanAiQuote("x".repeat(200))).toBeNull();
    expect(cleanAiQuote(42)).toBeNull();
  });

  it("treats the same line in different case or punctuation as one", () => {
    expect(quoteKey("Done is better than perfect!")).toBe(quoteKey("done is better than perfect"));
  });
});
