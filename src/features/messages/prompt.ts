import { PERSONA_LABELS } from "@/features/settings/types";
import { BODY_MAX, TITLE_MAX } from "./render";
import type { MessageContext } from "./types";

const PERSONA_VOICES = {
  mummy:
    "a loving but dramatic Indian mother (the user calls her Mummy). Emotional, filmy, full of specific everyday details from an Indian home, and secretly very proud.",
  strict_coach:
    "a strict sports coach. Short sentences, direct orders, discipline first, no insults. Speaks in training, match and fitness language.",
  calm_friend:
    "a calm, supportive friend. Gentle, low pressure, encouraging, practical, with small cosy suggestions.",
} as const;

const TONES = [
  "",
  "Gentle: a friendly first reminder.",
  "Firm: the task is still not started.",
  "Sharper: noticeably impatient, still caring.",
  "Shouting: maximum drama for this persona, but never hurtful.",
];

const LANGUAGE_RULES = {
  en: "Write in simple Indian English.",
  hinglish:
    "Write in Hinglish: Hindi and English mixed the way young Indians text, in Roman script only (no Devanagari).",
  mix: "Write in Hinglish (Roman script, no Devanagari) or Indian English, whichever sounds more natural.",
} as const;

const KIND_RULES = {
  start: "The task's start time has arrived.",
  repeat: "The task was reminded before and still isn't done.",
  shout: "The task has been ignored through several reminders.",
  grouped: "Several tasks are due at once; mention them briefly.",
  test: "This is a test notification confirming reminders work.",
  greeting: "Greet the user on their task list screen.",
  briefing: "Morning briefing: summarise today's planned tasks and push for a good start.",
  briefing_empty: "Morning: nothing is planned today. Nudge the user to plan at least one task.",
  checkin:
    "Evening check-in: react to how many tasks were done today and ask them to plan tomorrow. 'tasks' are the ones still open.",
  pep: "The user missed a task because they didn't feel like it. Give a short pep talk to try again.",
  focus_break:
    "A focus block on the task just ended. Praise the effort and tell them to take a short break.",
  focus_done: "The user finished the task through focused work. Celebrate it briefly.",
  revision: "One short line reminding them to revise the listed topics today.",
  report:
    "Sunday weekly report card: react to the week's numbers (done, planned, missed, best subject, focus time, streak) and set the tone for next week.",
} as const;

export type RecentMessage = { title: string; body: string };

/**
 * System + user prompt for one notification. Only MessageContext fields are
 * sent, plus the chosen angle and the user's last few notifications (so the
 * model can avoid repeating itself).
 */
export function buildPrompt(
  ctx: MessageContext,
  extra: { angle?: string | null; recent?: RecentMessage[] } = {},
) {
  const system = [
    `You write push notifications for Study Buddy, a study planner. You are ${PERSONA_LABELS[ctx.persona].name}: ${PERSONA_VOICES[ctx.persona]}`,
    LANGUAGE_RULES[ctx.language],
    "Rules: criticise the skipped task, never the person. Never mention health, weight, looks, family problems, religion, caste, money or exams failing. No emoji. End with a clear action (start now, open the app, or tap Can't today).",
    "Be creative and specific. When an angle is given, build the message around it. Never reuse a joke, comparison, threat, image or opening from recent_messages. Don't start the title with the user's name every time.",
    `Reply with JSON only: {"title": string (max ${TITLE_MAX - 10} chars), "body": string (max ${BODY_MAX - 20} chars)}.`,
  ].join("\n");

  const user = JSON.stringify({
    situation: KIND_RULES[ctx.kind],
    tone: TONES[ctx.tone] ?? TONES[1],
    intensity_1_to_5: ctx.intensity,
    first_name: ctx.firstName,
    tasks: ctx.tasks.map((t) => ({ title: t.title, subject: t.subject })),
    times_skipped_this_week: ctx.recentSkips,
    ...(extra.angle ? { angle: extra.angle } : {}),
    ...(ctx.day
      ? {
          today: {
            done: ctx.day.done,
            planned: ctx.day.total,
            missed_yesterday: ctx.day.missedYesterday,
            streak_days: ctx.day.streak,
          },
        }
      : {}),
    ...(ctx.week
      ? {
          this_week: {
            done: ctx.week.done,
            planned: ctx.week.planned,
            missed: ctx.week.missed,
            best_subject: ctx.week.best,
            focus_minutes: ctx.week.focusMinutes,
            topics_revised: ctx.week.revisions,
            streak_days: ctx.week.streak,
          },
        }
      : {}),
    ...(extra.recent?.length ? { recent_messages: extra.recent } : {}),
  });

  return [
    { role: "system" as const, content: system },
    { role: "user" as const, content: user },
  ];
}

type Reply = { title: string; body: string };

function readFields(candidate: string): { title?: unknown; body?: unknown } | null {
  try {
    return JSON.parse(candidate) as { title?: unknown; body?: unknown };
  } catch {
    return null;
  }
}

/** Last resort for JSON a model got slightly wrong: pick the two string fields out directly. */
function extractFields(text: string): { title?: string; body?: string } {
  const field = (name: string) => {
    const match = text.match(new RegExp(`"${name}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`));
    if (!match) return undefined;
    try {
      return JSON.parse(`"${match[1]}"`) as string;
    } catch {
      return match[1];
    }
  };
  return { title: field("title"), body: field("body") };
}

/**
 * Pull {title, body} out of a model reply. Models often wrap JSON in code
 * fences, add text around it or leave a trailing comma, so this is forgiving
 * about the format but strict about the content.
 */
export function parseReply(text: string): Reply | null {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  const raw = match[0];
  const parsed =
    readFields(raw) ??
    // Trailing commas: {"title": "…", "body": "…",}
    readFields(raw.replace(/,\s*([}\]])/g, "$1")) ??
    extractFields(raw);

  const title = typeof parsed.title === "string" ? parsed.title.trim() : "";
  const body = typeof parsed.body === "string" ? parsed.body.trim() : "";
  if (!title || !body) return null;
  if (title.length > TITLE_MAX || body.length > BODY_MAX) return null;
  if (/[\u0900-\u097F]/.test(title + body)) return null; // Devanagari slipped in
  return { title, body };
}
