import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

beforeAll(() => {
  Object.assign(process.env, {
    DATABASE_URL: "postgres://x",
    BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-123",
    APP_URL: "http://localhost:3000",
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: "pub",
    VAPID_PRIVATE_KEY: "priv",
    VAPID_SUBJECT: "mailto:test@example.com",
    CRON_SECRET: "cron-secret-cron-secret",
  });
});

describe("action tokens", () => {
  it("round-trips valid claims", async () => {
    const { createActionToken, verifyActionToken } = await import("./action-token");
    const token = createActionToken("user-1", ["t1", "t2"], 1_000);
    expect(verifyActionToken(token, 2_000)).toMatchObject({ uid: "user-1", tids: ["t1", "t2"] });
  });

  it("rejects tampered or expired tokens", async () => {
    const { createActionToken, verifyActionToken } = await import("./action-token");
    const token = createActionToken("user-1", ["t1"], 1_000);
    const [data, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ uid: "user-2", tids: ["t1"], exp: 9e15 })).toString(
      "base64url",
    );
    expect(verifyActionToken(`${forged}.${sig}`, 2_000)).toBeNull();
    expect(verifyActionToken(`${data}.${sig}x`, 2_000)).toBeNull();
    expect(verifyActionToken(token, 1_000 + 37 * 60 * 60 * 1000)).toBeNull();
    expect(verifyActionToken("garbage", 2_000)).toBeNull();
  });
});
