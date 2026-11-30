import "server-only";
import { env } from "@/lib/env";
import {
  buildChatRequest,
  DEFAULT_MAX_TOKENS,
  explainAiError,
  PROVIDER_PRESETS,
  type ChatMessage,
  type ProviderId,
} from "./request";

/**
 * A minimal OpenAI-compatible chat client. Gemini, Groq and OpenRouter all
 * expose the same /chat/completions endpoint, so one adapter covers them;
 * switching providers is a config change.
 */

export type { ChatMessage, ProviderId };

export class AiRequestError extends Error {
  constructor(
    readonly provider: ProviderId,
    readonly status: number | null,
    detail: string,
  ) {
    super(
      `${provider} ${status ?? "no response"}: ${explainAiError(status, detail)} ${detail.slice(0, 200)}`.trim(),
    );
  }
}

export interface AiProvider {
  id: ProviderId;
  model: string;
  complete(
    messages: ChatMessage[],
    options?: { timeoutMs?: number; maxTokens?: number },
  ): Promise<string>;
}

export function createProvider(
  id: ProviderId,
  apiKey: string,
  model: string | undefined,
): AiProvider | null {
  const preset = PROVIDER_PRESETS[id];
  const resolvedModel = model ?? preset.defaultModel;
  if (!resolvedModel) return null;

  return {
    id,
    model: resolvedModel,
    async complete(messages, { timeoutMs = 7000, maxTokens = DEFAULT_MAX_TOKENS } = {}) {
      let response: Response;
      try {
        response = await fetch(`${preset.baseUrl}/chat/completions`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify(buildChatRequest(id, resolvedModel, messages, maxTokens)),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (error) {
        throw new AiRequestError(id, null, (error as Error).message);
      }
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new AiRequestError(id, response.status, detail);
      }
      const data = (await response.json()) as {
        choices?: { message?: { content?: string | null }; finish_reason?: string }[];
      };
      const choice = data.choices?.[0];
      const text = choice?.message?.content?.trim();
      if (!text) {
        throw new AiRequestError(
          id,
          response.status,
          `empty reply (finish_reason: ${choice?.finish_reason ?? "unknown"}); the model may have used its whole token budget thinking`,
        );
      }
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
