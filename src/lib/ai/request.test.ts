import { describe, expect, it } from "vitest";
import { buildChatRequest, DEFAULT_MAX_TOKENS, explainAiError } from "./request";

const messages = [{ role: "user" as const, content: "hi" }];

describe("buildChatRequest", () => {
  it("keeps Gemini's thinking low and leaves room for it", () => {
    const body = buildChatRequest("gemini", "gemini-flash-lite-latest", messages);
    expect(body.reasoning_effort).toBe("low");
    expect(body.max_tokens).toBe(DEFAULT_MAX_TOKENS);
    expect(DEFAULT_MAX_TOKENS).toBeGreaterThanOrEqual(1000);
  });

  it("sets reasoning effort for gpt-oss on Groq only", () => {
    expect(buildChatRequest("groq", "openai/gpt-oss-20b", messages).reasoning_effort).toBe("low");
    expect(buildChatRequest("groq", "llama-3.3-70b-versatile", messages)).not.toHaveProperty(
      "reasoning_effort",
    );
    expect(buildChatRequest("openrouter", "some/model:free", messages)).not.toHaveProperty(
      "reasoning_effort",
    );
  });
});

describe("explainAiError", () => {
  it("gives a plain-language hint for common failures", () => {
    expect(explainAiError(401)).toMatch(/key was rejected/);
    expect(explainAiError(400, '{"message":"Please pass a valid API key"}')).toMatch(
      /key was rejected/,
    );
    expect(explainAiError(503)).toMatch(/overloaded/);
    expect(explainAiError(404)).toMatch(/model wasn't found/);
    expect(explainAiError(429)).toMatch(/quota/);
    expect(explainAiError(null)).toMatch(/timeout/);
    expect(explainAiError(500)).toMatch(/temporary/);
  });
});
