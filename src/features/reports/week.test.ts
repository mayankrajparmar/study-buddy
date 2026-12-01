import { describe, expect, it } from "vitest";
import { bestSubject, formatFocusTime } from "./week";

describe("best subject", () => {
  it("picks the subject with the most done", () => {
    expect(
      bestSubject([
        { subject: "DBMS", planned: 6, done: 3 },
        { subject: "DSA", planned: 5, done: 5 },
      ]),
    ).toBe("DSA");
  });

  it("breaks ties on completion rate", () => {
    expect(
      bestSubject([
        { subject: "DBMS", planned: 8, done: 4 },
        { subject: "OS", planned: 4, done: 4 },
      ]),
    ).toBe("OS");
  });

  it("is null when nothing was done", () => {
    expect(bestSubject([{ subject: "DBMS", planned: 3, done: 0 }])).toBeNull();
    expect(bestSubject([])).toBeNull();
  });
});

describe("focus time label", () => {
  it("formats hours and minutes", () => {
    expect(formatFocusTime(40)).toBe("40 min");
    expect(formatFocusTime(120)).toBe("2 h");
    expect(formatFocusTime(135)).toBe("2 h 15 min");
  });
});
