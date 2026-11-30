import { describe, expect, it } from "vitest";
import { buildSessions, goalInputSchema, MAX_SESSIONS, sessionDates } from "./plan";

const TODAY = "2026-12-07"; // Monday

describe("sessionDates", () => {
  it("picks the chosen weekdays up to the deadline", () => {
    expect(sessionDates(TODAY, "2026-12-13", [1, 3, 5])).toEqual([
      "2026-12-07",
      "2026-12-09",
      "2026-12-11",
    ]);
  });

  it("starts tomorrow once today's session time has passed", () => {
    expect(sessionDates(TODAY, "2026-12-09", [1, 3], true)).toEqual(["2026-12-09"]);
    expect(sessionDates(TODAY, "2026-12-07", [1], true)).toEqual([]);
  });

  it("returns nothing for a past deadline and caps long plans", () => {
    expect(sessionDates(TODAY, "2026-12-01", [1])).toEqual([]);
    expect(sessionDates(TODAY, "2027-12-31", [1, 2, 3, 4, 5, 6, 7])).toHaveLength(MAX_SESSIONS);
  });
});

describe("buildSessions", () => {
  const input = goalInputSchema.parse({
    title: "Finish Striver's graph series",
    subject: "DSA",
    deadline: "2026-12-13",
    startTime: "19:00",
    minutesPerSession: 60,
    daysOfWeek: [1, 3],
  });

  it("numbers sessions when there are no AI titles", () => {
    expect(buildSessions(input, ["2026-12-07", "2026-12-09"])).toEqual([
      {
        title: "Finish Striver's graph series (1/2)",
        date: "2026-12-07",
        startTime: "19:00",
        durationMinutes: 60,
      },
      {
        title: "Finish Striver's graph series (2/2)",
        date: "2026-12-09",
        startTime: "19:00",
        durationMinutes: 60,
      },
    ]);
  });

  it("uses AI titles in order and fills any gaps", () => {
    const sessions = buildSessions(input, ["2026-12-07", "2026-12-09"], ["BFS and DFS"]);
    expect(sessions.map((s) => s.title)).toEqual([
      "BFS and DFS",
      "Finish Striver's graph series (2/2)",
    ]);
  });
});

describe("goalInputSchema", () => {
  it("requires at least one weekday", () => {
    const result = goalInputSchema.safeParse({
      title: "Revise OS",
      deadline: "2026-12-20",
      startTime: "18:00",
      minutesPerSession: 30,
      daysOfWeek: [],
    });
    expect(result.success).toBe(false);
  });
});
