import { describe, expect, it } from "vitest";
import { blockLength, focusedMinutes, focusPhase, formatCountdown, settledEnd } from "./timer";

const at = (hhmm: string) => new Date(`2026-12-01T${hhmm}:00Z`);
const session = (start: string, end: string | null, planned = 25, brk = 5) => ({
  startedAt: at(start),
  endedAt: end ? at(end) : null,
  plannedMinutes: planned,
  breakMinutes: brk,
});

describe("focus phase", () => {
  it("is idle with no session", () => {
    expect(focusPhase(null, at("10:00"))).toEqual({ phase: "idle" });
  });

  it("counts down a running block from its start time", () => {
    const p = focusPhase(session("10:00", null), at("10:10"));
    expect(p).toMatchObject({ phase: "work", remainingMs: 15 * 60_000 });
  });

  it("moves to the break once the block has run out, even if nobody marked it", () => {
    const p = focusPhase(session("10:00", null), at("10:27"));
    expect(p).toMatchObject({ phase: "break", remainingMs: 3 * 60_000 });
  });

  it("is idle after the break", () => {
    expect(focusPhase(session("10:00", "10:25"), at("10:31"))).toEqual({ phase: "idle" });
  });

  it("gives no break when the block was stopped early", () => {
    expect(focusPhase(session("10:00", "10:12"), at("10:13"))).toEqual({ phase: "idle" });
  });
});

describe("focused minutes", () => {
  it("adds finished blocks and the running one up to now", () => {
    const sessions = [session("09:00", "09:25"), session("09:30", "09:40"), session("10:00", null)];
    expect(focusedMinutes(sessions, at("10:07"))).toBe(25 + 10 + 7);
  });

  it("never counts a running block past its planned length", () => {
    expect(focusedMinutes([session("10:00", null)], at("12:00"))).toBe(25);
  });
});

describe("helpers", () => {
  it("settles a stop at now, or at the planned end if later", () => {
    expect(settledEnd(session("10:00", null), at("10:05"))).toEqual(at("10:05"));
    expect(settledEnd(session("10:00", null), at("11:00"))).toEqual(at("10:25"));
  });

  it("formats the countdown", () => {
    expect(formatCountdown(25 * 60_000)).toBe("25:00");
    expect(formatCountdown(61_500)).toBe("01:02");
    expect(formatCountdown(-5)).toBe("00:00");
  });
});

describe("block length", () => {
  it("is the chosen length while plenty of the task is left", () => {
    expect(blockLength(25, 60, 0)).toBe(25);
  });

  it("is only what's left of the task, so it ends exactly on time", () => {
    expect(blockLength(25, 45, 25)).toBe(20);
  });

  it("is at least 5 minutes", () => {
    expect(blockLength(25, 45, 43)).toBe(5);
  });

  it("is a full block once the task's time is used up", () => {
    expect(blockLength(25, 30, 30)).toBe(25);
  });
});
