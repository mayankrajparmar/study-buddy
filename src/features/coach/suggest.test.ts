import { describe, expect, it } from "vitest";
import { intervalAfterMiss, suggestSlot, suggestSplit } from "./suggest";

const TODAY = "2026-12-10";

describe("suggestSlot", () => {
  it("uses today when it's early enough and not full", () => {
    const slot = suggestSlot({
      today: TODAY,
      nowTime: "10:20",
      originalStartTime: "18:00",
      plannedCounts: new Map(),
      capacity: 3,
    });
    expect(slot).toEqual({ date: TODAY, startTime: "18:00" });
  });

  it("never suggests a time that has already passed today", () => {
    const slot = suggestSlot({
      today: TODAY,
      nowTime: "15:40",
      originalStartTime: "09:00",
      plannedCounts: new Map(),
      capacity: 3,
    });
    expect(slot).toEqual({ date: TODAY, startTime: "16:00" });
  });

  it("moves to tomorrow late in the evening", () => {
    const slot = suggestSlot({
      today: TODAY,
      nowTime: "21:00",
      originalStartTime: "09:00",
      plannedCounts: new Map(),
      capacity: 3,
    });
    expect(slot).toEqual({ date: "2026-12-11", startTime: "09:00" });
  });

  it("skips days that are already full", () => {
    const slot = suggestSlot({
      today: TODAY,
      nowTime: "09:00",
      originalStartTime: null,
      plannedCounts: new Map([
        [TODAY, 3],
        ["2026-12-11", 5],
      ]),
      capacity: 3,
    });
    expect(slot).toEqual({ date: "2026-12-12", startTime: "18:00" });
  });
});

describe("suggestSplit", () => {
  const start = { date: TODAY, startTime: "18:00" };

  it("splits into parts on consecutive days with shorter durations", () => {
    const parts = suggestSplit({ title: "Graphs", durationMinutes: 90 }, 2, start);
    expect(parts).toEqual([
      { title: "Graphs (part 1 of 2)", date: TODAY, startTime: "18:00", durationMinutes: 45 },
      {
        title: "Graphs (part 2 of 2)",
        date: "2026-12-11",
        startTime: "18:00",
        durationMinutes: 45,
      },
    ]);
  });

  it("uses AI titles when given, and keeps parts at 15 minutes or more", () => {
    const parts = suggestSplit({ title: "BFS", durationMinutes: 30 }, 3, start, [
      "Read BFS",
      "",
      "Solve 2 problems",
    ]);
    expect(parts.map((p) => p.title)).toEqual([
      "Read BFS",
      "BFS (part 2 of 3)",
      "Solve 2 problems",
    ]);
    expect(parts.every((p) => p.durationMinutes === 15)).toBe(true);
  });

  it("keeps between 2 and 4 parts", () => {
    expect(suggestSplit({ title: "X", durationMinutes: 60 }, 9, start)).toHaveLength(4);
    expect(suggestSplit({ title: "X", durationMinutes: 60 }, 1, start)).toHaveLength(2);
  });
});

describe("intervalAfterMiss", () => {
  it("reminds every hour after forgetting", () => {
    expect(intervalAfterMiss("forgot", 4)).toBe(1);
    expect(intervalAfterMiss("no_time", 4)).toBe(4);
  });
});
