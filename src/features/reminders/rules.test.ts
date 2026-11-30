import { describe, expect, it } from "vitest";
import {
  capBlocks,
  digestDue,
  dayEndsAt,
  effectiveIntervalHours,
  firstReminderAt,
  isInQuietHours,
  kindForTone,
  levelForSend,
  moveOutOfQuietHours,
  nextReminderAfter,
  snoozeUntil,
  toneLevel,
  type ReminderSettings,
  type TaskTiming,
} from "./rules";

// Asia/Kolkata is UTC+05:30 with no DST, so local times are easy to check.
const settings: ReminderSettings = {
  timezone: "Asia/Kolkata",
  defaultIntervalHours: 2,
  quietStart: "23:00",
  quietEnd: "06:00",
};
/** Local IST time → UTC Date. */
const ist = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`);

const task = (over: Partial<TaskTiming> = {}): TaskTiming => ({
  date: "2026-12-01",
  startTime: "10:00",
  intervalHours: null,
  ...over,
});

describe("intervals", () => {
  it("uses the task's interval, else the user's default", () => {
    expect(effectiveIntervalHours(task(), settings)).toBe(2);
    expect(effectiveIntervalHours(task({ intervalHours: 8 }), settings)).toBe(8);
  });

  it("never goes below 1 hour or above 24", () => {
    expect(effectiveIntervalHours(task({ intervalHours: 0 }), settings)).toBe(1);
    expect(effectiveIntervalHours(task({ intervalHours: 99 }), settings)).toBe(24);
  });
});

describe("quiet hours", () => {
  it("detects times inside quiet hours that cross midnight", () => {
    expect(isInQuietHours(ist("2026-12-01", "23:30"), settings)).toBe(true);
    expect(isInQuietHours(ist("2026-12-02", "05:59"), settings)).toBe(true);
    expect(isInQuietHours(ist("2026-12-02", "06:00"), settings)).toBe(false);
    expect(isInQuietHours(ist("2026-12-01", "22:59"), settings)).toBe(false);
  });

  it("handles quiet hours within one day", () => {
    const afternoon = { ...settings, quietStart: "13:00", quietEnd: "14:00" };
    expect(isInQuietHours(ist("2026-12-01", "13:30"), afternoon)).toBe(true);
    expect(isInQuietHours(ist("2026-12-01", "14:00"), afternoon)).toBe(false);
  });

  it("is off when start or end is missing", () => {
    const off = { ...settings, quietStart: null, quietEnd: null };
    expect(isInQuietHours(ist("2026-12-01", "02:00"), off)).toBe(false);
  });

  it("moves a quiet-hours instant to the end of quiet hours", () => {
    expect(moveOutOfQuietHours(ist("2026-12-01", "23:30"), settings)).toEqual(
      ist("2026-12-02", "06:00"),
    );
    expect(moveOutOfQuietHours(ist("2026-12-02", "02:00"), settings)).toEqual(
      ist("2026-12-02", "06:00"),
    );
    const fine = ist("2026-12-01", "15:00");
    expect(moveOutOfQuietHours(fine, settings)).toEqual(fine);
  });
});

describe("end of day", () => {
  it("is the start of quiet hours that evening", () => {
    expect(dayEndsAt("2026-12-01", settings)).toEqual(ist("2026-12-01", "23:00"));
  });

  it("is the next morning when quiet hours start after midnight", () => {
    const late = { ...settings, quietStart: "01:00", quietEnd: "07:00" };
    expect(dayEndsAt("2026-12-01", late)).toEqual(ist("2026-12-02", "01:00"));
  });

  it("is midnight without quiet hours", () => {
    const off = { ...settings, quietStart: null, quietEnd: null };
    expect(dayEndsAt("2026-12-01", off)).toEqual(ist("2026-12-02", "00:00"));
  });
});

describe("first reminder", () => {
  const morning = ist("2026-12-01", "07:00");

  it("is the task's start time", () => {
    expect(firstReminderAt(task(), settings, morning)).toEqual(ist("2026-12-01", "10:00"));
  });

  it("is 09:00 for an untimed task", () => {
    expect(firstReminderAt(task({ startTime: null }), settings, morning)).toEqual(
      ist("2026-12-01", "09:00"),
    );
  });

  it("is one interval from now when the start time has passed", () => {
    const now = ist("2026-12-01", "12:00");
    expect(firstReminderAt(task(), settings, now)).toEqual(ist("2026-12-01", "14:00"));
  });

  it("is null when the day is already over", () => {
    expect(firstReminderAt(task(), settings, ist("2026-12-01", "22:30"))).toBeNull();
  });

  it("skips past quiet hours for a very early start time", () => {
    expect(
      firstReminderAt(task({ startTime: "05:00" }), settings, ist("2026-11-30", "20:00")),
    ).toEqual(ist("2026-12-01", "06:00"));
  });
});

describe("repeats", () => {
  it("repeats every interval", () => {
    expect(nextReminderAfter(ist("2026-12-01", "10:00"), task(), settings)).toEqual(
      ist("2026-12-01", "12:00"),
    );
    expect(
      nextReminderAfter(ist("2026-12-01", "10:00"), task({ intervalHours: 4 }), settings),
    ).toEqual(ist("2026-12-01", "14:00"));
  });

  it("stops when the next repeat would land after the day ends", () => {
    expect(nextReminderAfter(ist("2026-12-01", "21:30"), task(), settings)).toBeNull();
  });

  it("snoozes for one hour", () => {
    expect(snoozeUntil(ist("2026-12-01", "10:05"), task(), settings)).toEqual(
      ist("2026-12-01", "11:05"),
    );
    expect(snoozeUntil(ist("2026-12-01", "22:30"), task(), settings)).toBeNull();
  });
});

describe("levels and tone", () => {
  it("starts at 1 and caps at 4", () => {
    expect([0, 1, 2, 3, 7].map(levelForSend)).toEqual([1, 2, 3, 4, 4]);
  });

  it("keeps the start reminder gentle at every intensity", () => {
    for (const intensity of [1, 2, 3, 4, 5]) expect(toneLevel(1, intensity)).toBe(1);
  });

  it("softens low intensity and sharpens high intensity", () => {
    expect(toneLevel(4, 1)).toBe(2);
    expect(toneLevel(4, 2)).toBe(3);
    expect(toneLevel(3, 3)).toBe(3);
    expect(toneLevel(3, 4)).toBe(4);
    expect(toneLevel(4, 5)).toBe(4);
  });

  it("maps tone to message kinds", () => {
    expect([1, 2, 3, 4].map(kindForTone)).toEqual(["start", "repeat", "repeat", "shout"]);
  });
});

describe("daily cap", () => {
  it("never blocks without a cap or for a task's first reminder", () => {
    expect(capBlocks(null, 50, 3)).toBe(false);
    expect(capBlocks(5, 9, 0)).toBe(false);
  });

  it("blocks repeats once the cap is reached", () => {
    expect(capBlocks(5, 5, 1)).toBe(true);
    expect(capBlocks(5, 4, 1)).toBe(false);
  });
});

describe("briefing and check-in timing", () => {
  const rs = {
    timezone: "Asia/Kolkata",
    defaultIntervalHours: 2,
    quietStart: "23:00",
    quietEnd: "06:00",
  };
  // 08:10 in Kolkata on 2026-12-01.
  const morning = new Date("2026-12-01T02:40:00Z");

  it("is due once the time has passed today", () => {
    expect(digestDue(morning, rs, "08:00", null)).toBe(true);
    expect(digestDue(morning, rs, "08:00", "2026-11-30")).toBe(true);
  });

  it("goes out once a day", () => {
    expect(digestDue(morning, rs, "08:00", "2026-12-01")).toBe(false);
  });

  it("waits for its time and is off when the time is null", () => {
    expect(digestDue(morning, rs, "08:30", null)).toBe(false);
    expect(digestDue(morning, rs, null, null)).toBe(false);
  });

  it("is dropped for the day once the window has passed", () => {
    const afternoon = new Date("2026-12-01T08:00:00Z"); // 13:30 local
    expect(digestDue(afternoon, rs, "08:00", null)).toBe(false);
  });

  it("never goes out in quiet hours", () => {
    const late = new Date("2026-12-01T17:45:00Z"); // 23:15 local
    expect(digestDue(late, rs, "23:00", null)).toBe(false);
    expect(digestDue(late, { ...rs, quietStart: null, quietEnd: null }, "23:00", null)).toBe(true);
  });
});
