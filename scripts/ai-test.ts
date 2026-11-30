/**
 * Check your AI settings before deploying: sends one sample reminder through
 * each configured provider and prints what came back.
 *
 *   npm run ai:test
 */
import "dotenv/config";
import { buildPrompt, parseReply } from "@/features/messages/prompt";
import type { MessageContext } from "@/features/messages/types";
import { AiRequestError, aiProviders } from "@/lib/ai/providers";
import { PROVIDER_PRESETS } from "@/lib/ai/request";
import { env } from "@/lib/env";
import { done, fail } from "./lib/cli";

const sample: MessageContext = {
  persona: "mummy",
  language: "hinglish",
  intensity: 4,
  kind: "shout",
  tone: 4,
  firstName: "Mayank",
  tasks: [{ title: "Solve 3 graph problems", subject: "DSA" }],
  recentSkips: 3,
};

async function main() {
  const config = env();
  const providers = aiProviders();
  if (providers.length === 0) {
    fail(
      `No AI provider configured (AI_PROVIDER=${config.AI_PROVIDER}). Set AI_PROVIDER and AI_API_KEY in .env.\n` +
        `  Gemini key: ${PROVIDER_PRESETS.gemini.keyUrl}\n  Groq key:   ${PROVIDER_PRESETS.groq.keyUrl}`,
    );
  }

  let working = 0;
  for (const [index, provider] of providers.entries()) {
    const role = index === 0 ? "primary" : "fallback";
    console.log(`\n→ ${role}: ${provider.id} (model ${provider.model})`);
    const started = Date.now();
    try {
      const reply = await provider.complete(buildPrompt(sample));
      const parsed = parseReply(reply);
      const ms = Date.now() - started;
      if (parsed) {
        working++;
        console.log(`  ✔ works (${ms} ms)\n  Title: ${parsed.title}\n  Body:  ${parsed.body}`);
      } else {
        console.log(
          `  ✖ replied, but not in the expected format, so templates would be used (${ms} ms):\n  ${reply.slice(0, 300)}`,
        );
      }
    } catch (error) {
      const message = error instanceof AiRequestError ? error.message : (error as Error).message;
      console.log(`  ✖ ${message}`);
    }
  }

  if (working === 0)
    fail("No provider produced a usable message. Reminders will use the built-in templates.");
  done(
    `${working} of ${providers.length} provider(s) working. Add the same AI_* values in Vercel and redeploy.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
