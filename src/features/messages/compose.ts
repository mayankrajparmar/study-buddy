import "server-only";
import { aiProviders } from "@/lib/ai/providers";
import { buildPrompt, parseReply } from "./prompt";
import { renderTemplate } from "./render";
import type { ComposedMessage, MessageContext } from "./types";

/** Start reminders are frequent and simple; templates keep AI quota for the rest. */
/** Instant or tiny messages: no AI round-trip. */
const TEMPLATE_ONLY_KINDS = new Set<MessageContext["kind"]>([
  "start",
  "test",
  "focus_break",
  "focus_done",
  "revision",
]);

/**
 * Build one message. Tries each configured AI provider in order and falls back
 * to the persona templates on any error, timeout or unusable reply, so the
 * user always gets a message.
 */
export async function composeMessage(
  ctx: MessageContext,
  options: { avoidBody?: string } = {},
): Promise<ComposedMessage> {
  if (!TEMPLATE_ONLY_KINDS.has(ctx.kind)) {
    const prompt = buildPrompt(ctx);
    for (const provider of aiProviders()) {
      try {
        const reply = await provider.complete(prompt);
        const parsed = parseReply(reply);
        if (parsed)
          return { ...parsed, source: "ai", provider: `${provider.id}:${provider.model}` };
        console.warn(`[messages] ${provider.id} reply was unusable, trying next option`);
      } catch (error) {
        console.warn(`[messages] ${provider.id} failed: ${(error as Error).message}`);
      }
    }
  }
  return renderTemplate(ctx, options);
}
