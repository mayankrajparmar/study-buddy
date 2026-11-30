/**
 * Request details for OpenAI-compatible chat endpoints. Pure, so the
 * per-provider differences are unit-tested.
 */

export type ProviderId = "gemini" | "groq" | "openrouter";

export type ChatMessage = { role: "system" | "user"; content: string };

export const PROVIDER_PRESETS: Record<
  ProviderId,
  { baseUrl: string; defaultModel?: string; keyUrl: string }
> = {
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    // Tracks Google's current Flash-Lite: fast, plenty for short messages, and
    // usually the most generous free quota. Pin an exact ID with AI_MODEL.
    defaultModel: "gemini-flash-lite-latest",
    keyUrl: "https://aistudio.google.com/apikey",
  },
  groq: {
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "openai/gpt-oss-20b",
    keyUrl: "https://console.groq.com/keys",
  },
  // OpenRouter's free models change often, so the model must be set explicitly.
  openrouter: { baseUrl: "https://openrouter.ai/api/v1", keyUrl: "https://openrouter.ai/keys" },
};

/**
 * Room for the reply. Newer Gemini and gpt-oss models think before answering,
 * and that thinking counts against this budget, so it is far larger than the
 * ~60 tokens a notification needs.
 */
export const DEFAULT_MAX_TOKENS = 1024;

/**
 * Thinking can't be switched off on current Gemini models, but "low" keeps it
 * short. gpt-oss on Groq accepts the same setting; other models may reject it.
 */
function reasoningEffort(id: ProviderId, model: string): "low" | undefined {
  if (id === "gemini") return "low";
  if (id === "groq" && model.startsWith("openai/gpt-oss")) return "low";
  return undefined;
}

export function buildChatRequest(
  id: ProviderId,
  model: string,
  messages: ChatMessage[],
  maxTokens = DEFAULT_MAX_TOKENS,
) {
  const effort = reasoningEffort(id, model);
  return {
    model,
    messages,
    max_tokens: maxTokens,
    temperature: 0.9,
    ...(effort ? { reasoning_effort: effort } : {}),
  };
}

/** A plain-language hint for a failed AI call, for logs and `npm run ai:test`. */
export function explainAiError(status: number | null, detail = ""): string {
  if (status === 401 || status === 403 || (status === 400 && /api key/i.test(detail))) {
    return "The API key was rejected. Check AI_API_KEY (no quotes or spaces).";
  }
  if (status === 404 || (status === 400 && /model/i.test(detail))) {
    return "The model wasn't found. Set AI_MODEL to a model ID your account can use.";
  }
  if (status === 429)
    return "Rate limit or daily free quota reached. Messages fall back to templates until it resets.";
  if (status === null)
    return "No response in time (timeout or network). Messages fall back to templates.";
  if (status === 503) {
    return "The model is overloaded right now. Try again later, or set another AI_MODEL or a fallback provider.";
  }
  if (status >= 500) return "The provider had a temporary error. Messages fall back to templates.";
  return "The provider refused the request.";
}
