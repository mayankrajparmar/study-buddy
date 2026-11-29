import { describe, expect, it } from "vitest";
import { normalizeEnv } from "./env-normalize";

describe("normalizeEnv", () => {
  it("strips spaces and surrounding quotes", () => {
    expect(normalizeEnv({ A: '  "value"  ', B: "'other'", C: " plain " })).toEqual({
      A: "value",
      B: "other",
      C: "plain",
    });
  });

  it("drops empty and undefined values", () => {
    expect(normalizeEnv({ A: "", B: "   ", C: '""', D: undefined })).toEqual({});
  });

  it("keeps quotes that are part of the value", () => {
    expect(normalizeEnv({ A: 'say "hi"' })).toEqual({ A: 'say "hi"' });
  });

  it("accepts a bare email as the VAPID contact", () => {
    expect(normalizeEnv({ VAPID_SUBJECT: "you@example.com" }).VAPID_SUBJECT).toBe(
      "mailto:you@example.com",
    );
    expect(normalizeEnv({ VAPID_SUBJECT: '"mailto:you@example.com"' }).VAPID_SUBJECT).toBe(
      "mailto:you@example.com",
    );
    expect(normalizeEnv({ VAPID_SUBJECT: "https://example.com" }).VAPID_SUBJECT).toBe(
      "https://example.com",
    );
  });

  it("removes a trailing slash from APP_URL", () => {
    expect(normalizeEnv({ APP_URL: "https://study.example.com/" }).APP_URL).toBe(
      "https://study.example.com",
    );
  });
});
