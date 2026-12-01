import { formatFocusTime } from "@/features/reports/week";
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

/** Kinds where {count} means "how many tasks" rather than "how many skips". */
const COUNTS_TASKS = new Set<MessageContext["kind"]>(["grouped", "briefing", "revision"]);

function missedCount(ctx: MessageContext): number {
  return ctx.week ? ctx.week.missed : (ctx.day?.missedYesterday ?? 0);
}

function streakOf(ctx: MessageContext): number {
  return ctx.week?.streak ?? ctx.day?.streak ?? 0;
}

/** Fill {placeholders} from the context. */
export function fill(template: string, ctx: MessageContext): string {
  const first = ctx.tasks[0];
  const values: Record<string, string> = {
    name: ctx.firstName,
    task: first?.title ?? "your task",
    subject: first?.subject ?? "study",
    count: String(COUNTS_TASKS.has(ctx.kind) ? ctx.tasks.length : ctx.recentSkips),
    tasks: listTitles(ctx.tasks),
    done: String(ctx.week?.done ?? ctx.day?.done ?? 0),
    total: String(ctx.week?.planned ?? ctx.day?.total ?? 0),
    missed: String(missedCount(ctx)),
    streak: String(streakOf(ctx)),
    minutes: String(ctx.focus?.minutes ?? 0),
    break: String(ctx.focus?.breakMinutes ?? 5),
    best: ctx.week?.best ?? "",
    focus: formatFocusTime(ctx.week?.focusMinutes ?? 0),
  };
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

/** Whether a template line makes sense for this context. */
function fits(line: string, ctx: MessageContext): boolean {
  const has = (key: string) => line.includes(`{${key}}`);
  if (has("subject") && !ctx.tasks[0]?.subject) return false;
  if (has("count") && !COUNTS_TASKS.has(ctx.kind) && ctx.recentSkips < 2) return false;
  if (has("tasks") && ctx.tasks.length === 0) return false;
  // "Revise 1 old topics" reads badly; the {tasks}-only lines cover a single one.
  if (has("count") && ctx.kind === "revision" && ctx.tasks.length < 2) return false;
  if ((has("done") || has("total")) && !(ctx.week?.planned ?? ctx.day?.total)) return false;
  if (has("missed") && missedCount(ctx) === 0) return false;
  if (has("streak") && streakOf(ctx) < 2) return false;
  if (has("minutes") && !ctx.focus?.minutes) return false;
  if (has("best") && !ctx.week?.best) return false;
  if (has("focus") && !ctx.week?.focusMinutes) return false;
  return true;
}

/**
 * Pick a template for the context. Lines that would read oddly are skipped:
 * no "{subject}" without a subject, no skip counts below 2, no "0 days in a row".
 */
export function renderTemplate(
  ctx: MessageContext,
  options: { random?: Random; avoidBody?: string } = {},
): ComposedMessage {
  const random = options.random ?? Math.random;
  const language = ctx.language === "mix" ? (random() < 0.5 ? "en" : "hinglish") : ctx.language;
  const templates = TEMPLATES[ctx.persona][language][ctx.kind];

  const usable = templates.bodies.filter((body) => fits(body, ctx));
  const fresh = usable.filter((body) => fill(body, ctx) !== options.avoidBody);
  const bodies = fresh.length ? fresh : usable.length ? usable : templates.bodies;

  return {
    title: truncate(fill(pick(templates.titles, random), ctx), TITLE_MAX),
    body: truncate(fill(pick(bodies, random), ctx), BODY_MAX),
    source: "template",
  };
}
