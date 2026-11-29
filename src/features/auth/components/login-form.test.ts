import { describe, expect, it, vi } from "vitest";

vi.mock("../client", () => ({ authClient: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));

const { describeSignInError } = await import("./login-form");

describe("describeSignInError", () => {
  it("explains each kind of failure", () => {
    expect(describeSignInError({ status: 401 })).toMatch(/don't match/);
    expect(describeSignInError({ status: 429 })).toMatch(/Too many attempts/);
    expect(describeSignInError({ status: 403, code: "INVALID_ORIGIN" })).toMatch(/APP_URL/);
    expect(describeSignInError({ status: 500 })).toMatch(/environment variable/);
    expect(describeSignInError({})).toMatch(/internet connection/);
  });
});
