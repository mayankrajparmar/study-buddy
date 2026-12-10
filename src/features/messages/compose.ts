import "server-only";
import { aiProviders } from "@/lib/ai/providers";
import { pickAngle } from "./angles";
import { buildPrompt, parseReply, type RecentMessage } from "./prompt";
import { renderTemplate } from "./render";
import type { ComposedMessage, MessageContext } from "./types";

/** Frequent, instant or tiny messages: templates, no AI round-trip. */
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
  options: { recent?: RecentMessage[] } = {},
): Promise<ComposedMessage> {
  if (!TEMPLATE_ONLY_KINDS.has(ctx.kind)) {
    const prompt = buildPrompt(ctx, {
      angle: pickAngle(ctx.persona, ctx.kind),
      recent: options.recent,
    });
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
  return renderTemplate(ctx, { avoidBody: options.recent?.[0]?.body });
}
