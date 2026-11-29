import { TEMPLATES } from "./templates";
import type { ComposedMessage, MessageContext } from "./types";

export const TITLE_MAX = 60;
export const BODY_MAX = 160;

type Random = () => number;

function pick<T>(items: T[], random: Random): T {
  return items[Math.floor(random() * items.length) % items.length];
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

function listTitles(tasks: MessageContext["tasks"]): string {
  const titles = tasks.map((t) => t.title);
  if (titles.length <= 3) return titles.join(", ");
  return `${titles.slice(0, 3).join(", ")} +${titles.length - 3} more`;
}

/** Fill {placeholders} from the context. */
export function fill(template: string, ctx: MessageContext): string {
  const first = ctx.tasks[0];
  const values: Record<string, string> = {
    name: ctx.firstName,
    task: first?.title ?? "your task",
    subject: first?.subject ?? "study",
    count: String(ctx.kind === "grouped" ? ctx.tasks.length : ctx.recentSkips),
    tasks: listTitles(ctx.tasks),
  };
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

/**
 * Pick a template for the context. Lines that would read oddly are skipped:
 * no "{subject}" without a subject, no skip counts below 2.
 */
export function renderTemplate(
  ctx: MessageContext,
  options: { random?: Random; avoidBody?: string } = {},
): ComposedMessage {
  const random = options.random ?? Math.random;
  const language = ctx.language === "mix" ? (random() < 0.5 ? "en" : "hinglish") : ctx.language;
  const templates = TEMPLATES[ctx.persona][language][ctx.kind];

  const usable = templates.bodies.filter((body) => {
    if (body.includes("{subject}") && !ctx.tasks[0]?.subject) return false;
    if (body.includes("{count}") && ctx.kind !== "grouped" && ctx.recentSkips < 2) return false;
    return true;
  });
  const fresh = usable.filter((body) => fill(body, ctx) !== options.avoidBody);
  const bodies = fresh.length ? fresh : usable.length ? usable : templates.bodies;

  return {
    title: truncate(fill(pick(templates.titles, random), ctx), TITLE_MAX),
    body: truncate(fill(pick(bodies, random), ctx), BODY_MAX),
    source: "template",
  };
}
