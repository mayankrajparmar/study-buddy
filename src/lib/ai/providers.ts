import "server-only";
import { env } from "@/lib/env";

/**
 * A minimal OpenAI-compatible chat client. Gemini, Groq and OpenRouter all
 * expose the same /chat/completions endpoint, so one adapter covers them;
 * switching providers is a config change.
 */

export type ProviderId = "gemini" | "groq" | "openrouter";

export type ChatMessage = { role: "system" | "user"; content: string };

export interface AiProvider {
  id: ProviderId;
  model: string;
  complete(
    messages: ChatMessage[],
    options?: { timeoutMs?: number; maxTokens?: number },
  ): Promise<string>;
}

const PRESETS: Record<ProviderId, { baseUrl: string; defaultModel?: string }> = {
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    // Alias that tracks Google's current Flash model, so it doesn't go stale.
    defaultModel: "gemini-flash-latest",
  },
  groq: { baseUrl: "https://api.groq.com/openai/v1", defaultModel: "openai/gpt-oss-20b" },
  // OpenRouter's free models change often, so the model must be set explicitly.
  openrouter: { baseUrl: "https://openrouter.ai/api/v1" },
};

function createProvider(
  id: ProviderId,
  apiKey: string,
  model: string | undefined,
): AiProvider | null {
  const preset = PRESETS[id];
  const resolvedModel = model ?? preset.defaultModel;
  if (!resolvedModel) return null;

  return {
    id,
    model: resolvedModel,
    async complete(messages, { timeoutMs = 5000, maxTokens = 300 } = {}) {
      const response = await fetch(`${preset.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: resolvedModel,
          messages,
          max_tokens: maxTokens,
          temperature: 0.9,
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new Error(`${id} responded ${response.status}: ${detail.slice(0, 200)}`);
      }
      const data = (await response.json()) as {
        choices?: { message?: { content?: string | null } }[];
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error(`${id} returned an empty message`);
      return text;
    },
  };
}

let cached: AiProvider[] | undefined;

/** Configured providers in the order to try them: primary, then fallback. Empty = templates only. */
export function aiProviders(): AiProvider[] {
  if (cached) return cached;
  const config = env();
  const list: AiProvider[] = [];
  if (config.AI_PROVIDER !== "none" && config.AI_API_KEY) {
    const primary = createProvider(config.AI_PROVIDER, config.AI_API_KEY, config.AI_MODEL);
    if (primary) list.push(primary);
  }
  if (
    config.AI_FALLBACK_PROVIDER &&
    config.AI_FALLBACK_PROVIDER !== "none" &&
    config.AI_FALLBACK_API_KEY
  ) {
    const fallback = createProvider(
      config.AI_FALLBACK_PROVIDER,
      config.AI_FALLBACK_API_KEY,
      config.AI_FALLBACK_MODEL,
    );
    if (fallback) list.push(fallback);
  }
  cached = list;
  return list;
}
