import { describe, expect, it } from "vitest";
import { PERSONAS } from "@/features/settings/types";
import { ANGLES, pickAngle } from "./angles";

describe("message angles", () => {
  it.each(PERSONAS)("%s has a big pool of different ideas", (persona) => {
    expect(ANGLES[persona].length).toBeGreaterThanOrEqual(15);
    expect(new Set(ANGLES[persona]).size).toBe(ANGLES[persona].length);
  });

  it("keeps Sharma ji and the wifi to one idea each", () => {
    const sharma = ANGLES.mummy.filter((a) => /sharma ji's son, but/i.test(a));
    const wifi = ANGLES.mummy.filter((a) => /wifi/i.test(a));
    expect(sharma).toHaveLength(1);
    expect(wifi).toHaveLength(1);
  });

  it("picks across the whole pool", () => {
    const n = ANGLES.mummy.length;
    expect(pickAngle("mummy", "shout", () => 0)).toBe(ANGLES.mummy[0]);
    expect(pickAngle("mummy", "shout", () => 0.9999)).toBe(ANGLES.mummy[n - 1]);
  });

  it("gives no angle to summaries and confirmations", () => {
    expect(pickAngle("mummy", "report")).toBeNull();
    expect(pickAngle("mummy", "test")).toBeNull();
  });
});
