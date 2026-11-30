import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { createProvider, AiRequestError } = await import("./providers");

const messages = [{ role: "user" as const, content: "hi" }];

function reply(status: number, body: unknown) {
  return vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

afterEach(() => vi.unstubAllGlobals());

describe("createProvider", () => {
  it("sends an OpenAI-style request to Gemini with low reasoning effort", async () => {
    const fetchMock = reply(200, {
      choices: [{ message: { content: '{"title":"Beta!","body":"Start now."}' } }],
    });
    vi.stubGlobal("fetch", fetchMock);
    const provider = createProvider("gemini", "key-123", undefined)!;

    await expect(provider.complete(messages)).resolves.toContain("Beta!");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions");
    expect(init.headers.Authorization).toBe("Bearer key-123");
    expect(JSON.parse(init.body)).toMatchObject({
      model: "gemini-flash-lite-latest",
      reasoning_effort: "low",
      max_tokens: 1024,
    });
  });

  it("explains an empty reply caused by thinking using the token budget", async () => {
    vi.stubGlobal(
      "fetch",
      reply(200, { choices: [{ message: { content: null }, finish_reason: "length" }] }),
    );
    const provider = createProvider("gemini", "k", undefined)!;
    await expect(provider.complete(messages)).rejects.toThrow(/finish_reason: length/);
  });

  it("turns quota and key errors into readable messages", async () => {
    vi.stubGlobal("fetch", reply(429, { error: "RESOURCE_EXHAUSTED" }));
    await expect(createProvider("gemini", "k", undefined)!.complete(messages)).rejects.toThrow(
      /daily free quota/,
    );

    vi.stubGlobal("fetch", reply(401, { error: "bad key" }));
    const error = await createProvider("groq", "k", undefined)!
      .complete(messages)
      .catch((e) => e);
    expect(error).toBeInstanceOf(AiRequestError);
    expect(error.status).toBe(401);
    expect(error.message).toMatch(/key was rejected/);
  });

  it("reports network failures and timeouts", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("The operation was aborted due to timeout")),
    );
    await expect(createProvider("gemini", "k", undefined)!.complete(messages)).rejects.toThrow(
      /no response/,
    );
  });

  it("needs an explicit model for OpenRouter", () => {
    expect(createProvider("openrouter", "k", undefined)).toBeNull();
    expect(createProvider("openrouter", "k", "some/model:free")?.model).toBe("some/model:free");
  });
});
