import { describe, expect, it } from "vitest";
import { datesToMaterialize, MATERIALIZE_DAYS, occursOn } from "./recurrence";

// 2026-11-30 is a Monday.
const rule = { pattern: "daily" as const, daysOfWeek: [], startsOn: "2026-11-30", endsOn: null };

describe("occursOn", () => {
  it("repeats daily from the start date", () => {
    expect(occursOn(rule, "2026-11-29")).toBe(false);
    expect(occursOn(rule, "2026-11-30")).toBe(true);
    expect(occursOn(rule, "2026-12-25")).toBe(true);
  });

  it("repeats on chosen weekdays", () => {
    const monWedFri = { ...rule, pattern: "weekdays" as const, daysOfWeek: [1, 3, 5] };
    expect(occursOn(monWedFri, "2026-11-30")).toBe(true); // Mon
    expect(occursOn(monWedFri, "2026-12-01")).toBe(false); // Tue
    expect(occursOn(monWedFri, "2026-12-02")).toBe(true); // Wed
  });

  it("repeats weekly on the start date's weekday", () => {
    const weekly = { ...rule, pattern: "weekly" as const };
    expect(occursOn(weekly, "2026-12-07")).toBe(true);
    expect(occursOn(weekly, "2026-12-08")).toBe(false);
  });

  it("stops after the end date", () => {
    expect(occursOn({ ...rule, endsOn: "2026-12-05" }, "2026-12-06")).toBe(false);
  });
});

describe("datesToMaterialize", () => {
  it("fills the horizon on first run", () => {
    const { dates, horizon } = datesToMaterialize(
      { ...rule, materializedUntil: null },
      "2026-11-30",
    );
    expect(dates).toHaveLength(MATERIALIZE_DAYS);
    expect(dates[0]).toBe("2026-11-30");
    expect(horizon).toBe("2026-12-13");
  });

  it("only adds days after what's already there", () => {
    const { dates } = datesToMaterialize(
      { ...rule, materializedUntil: "2026-12-12" },
      "2026-11-30",
    );
    expect(dates).toEqual(["2026-12-13"]);
  });

  it("never creates rows in the past", () => {
    const { dates } = datesToMaterialize({ ...rule, materializedUntil: null }, "2026-12-10");
    expect(dates[0]).toBe("2026-12-10");
  });
});
