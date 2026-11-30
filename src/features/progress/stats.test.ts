import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/time";
import {
  computeStreak,
  isOverplanned,
  mondayOf,
  typicalDailyCapacity,
  weeklyCompletion,
  type DayCounts,
  type DayMap,
} from "./stats";

const TODAY = "2026-12-10"; // a Thursday
const FROM = "2026-10-01";

const good: DayCounts = { total: 3, done: 2, unexplainedMissed: 0 };
const missed: DayCounts = { total: 3, done: 2, unexplainedMissed: 1 };
const nothingDone: DayCounts = { total: 2, done: 0, unexplainedMissed: 0 };

/** Build a day map from a pattern, newest day last: "G" good, "M" missed, "-" empty, "S" skips only. */
function days(pattern: string, end = TODAY): DayMap {
  const map: DayMap = new Map();
  [...pattern].forEach((ch, i) => {
    const date = addDays(end, i - (pattern.length - 1));
    if (ch === "G") map.set(date, good);
    if (ch === "M") map.set(date, missed);
    if (ch === "S") map.set(date, nothingDone);
  });
  return map;
}

describe("computeStreak", () => {
  it("counts consecutive good days ending today", () => {
    expect(computeStreak(days("-GGGG"), TODAY, FROM)).toMatchObject({
      current: 4,
      todayCounted: true,
    });
  });

  it("doesn't break while today is still in progress", () => {
    const streak = computeStreak(days("GGG-"), TODAY, FROM);
    expect(streak).toMatchObject({ current: 3, todayCounted: false });
  });

  it("forgives one bad day with a freeze", () => {
    const streak = computeStreak(days("GGMGG"), TODAY, FROM);
    expect(streak.current).toBe(4);
    expect(streak.freezeUsedOn).toBe(addDays(TODAY, -2));
  });

  it("allows only one freeze per 7 days", () => {
    expect(computeStreak(days("GMGGMGG"), TODAY, FROM).current).toBe(2); // second miss 3 days after the first
    expect(computeStreak(days("GMGGGGGGMG"), TODAY, FROM).current).toBe(8); // 7 days apart: both forgiven
  });

  it("breaks on two bad days in a row", () => {
    expect(computeStreak(days("GGGMMG"), TODAY, FROM).current).toBe(1);
  });

  it("treats empty days as bad", () => {
    expect(computeStreak(days("GGG--G"), TODAY, FROM).current).toBe(1);
    expect(computeStreak(days("GGG-G"), TODAY, FROM).current).toBe(4); // one empty day: freeze
  });

  it("pauses, without breaking, on days of only Can't today or explained misses", () => {
    const streak = computeStreak(days("GSSG"), TODAY, FROM);
    expect(streak).toMatchObject({ current: 2, freezeUsedOn: null });
  });

  it("can't freeze before a streak has started", () => {
    expect(computeStreak(days("MG"), TODAY, FROM).current).toBe(1);
  });

  it("remembers the best streak", () => {
    const streak = computeStreak(days("GGGGGMM-GG"), TODAY, FROM);
    expect(streak).toMatchObject({ current: 2, best: 5 });
  });
});

describe("typicalDailyCapacity", () => {
  it("is the median done per active day over the last 14 days", () => {
    const map: DayMap = new Map([
      [addDays(TODAY, -1), { total: 5, done: 4, unexplainedMissed: 0 }],
      [addDays(TODAY, -2), { total: 5, done: 2, unexplainedMissed: 0 }],
      [addDays(TODAY, -3), { total: 4, done: 3, unexplainedMissed: 0 }],
      [addDays(TODAY, -20), { total: 9, done: 9, unexplainedMissed: 0 }], // too old
      [TODAY, { total: 9, done: 9, unexplainedMissed: 0 }], // today isn't over
    ]);
    expect(typicalDailyCapacity(map, TODAY)).toBe(3);
  });

  it("needs at least 3 active days", () => {
    expect(typicalDailyCapacity(days("GG", addDays(TODAY, -1)), TODAY)).toBeNull();
  });

  it("flags plans 2 or more above the usual", () => {
    expect(isOverplanned(5, 3)).toBe(true);
    expect(isOverplanned(4, 3)).toBe(false);
    expect(isOverplanned(9, null)).toBe(false);
  });
});

describe("weeklyCompletion", () => {
  it("groups Monday to Sunday, this week last", () => {
    expect(mondayOf(TODAY)).toBe("2026-12-07");
    const weeks = weeklyCompletion(days("GGGG"), TODAY, 2); // Mon–Thu this week
    expect(weeks).toHaveLength(2);
    expect(weeks[1]).toMatchObject({ weekStart: "2026-12-07", planned: 12, done: 8 });
    expect(weeks[1].rate).toBeCloseTo(8 / 12);
    expect(weeks[0]).toMatchObject({ weekStart: "2026-11-30", planned: 0, rate: null });
  });
});
