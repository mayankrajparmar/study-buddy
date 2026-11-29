import { PERSONA_LABELS } from "@/features/settings/types";
import { BODY_MAX, TITLE_MAX } from "./render";
import type { MessageContext } from "./types";

const PERSONA_VOICES = {
  mummy:
    "a loving but dramatic Indian mother (the user calls her Mummy). Emotional, a little filmy, compares with Sharma ji's son, threatens to switch off the wifi, secretly proud.",
  strict_coach:
    "a strict sports coach. Short sentences, direct orders, discipline first, no insults.",
  calm_friend: "a calm, supportive friend. Gentle, low pressure, encouraging, practical.",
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
} as const;

/** System + user prompt for one notification. Only MessageContext fields are sent. */
export function buildPrompt(ctx: MessageContext) {
  const system = [
    `You write push notifications for Study Buddy, a study planner. You are ${PERSONA_LABELS[ctx.persona].name}: ${PERSONA_VOICES[ctx.persona]}`,
    LANGUAGE_RULES[ctx.language],
    "Rules: criticise the skipped task, never the person. Never mention health, weight, looks, family problems, religion, caste, money or exams failing. No emoji. End with a clear action (start now, open the app, or tap Can't today).",
    `Reply with JSON only: {"title": string (max ${TITLE_MAX - 10} chars), "body": string (max ${BODY_MAX - 20} chars)}.`,
  ].join("\n");

  const user = JSON.stringify({
    situation: KIND_RULES[ctx.kind],
    tone: TONES[ctx.tone] ?? TONES[1],
    intensity_1_to_5: ctx.intensity,
    first_name: ctx.firstName,
    tasks: ctx.tasks.map((t) => ({ title: t.title, subject: t.subject })),
    times_skipped_this_week: ctx.recentSkips,
  });

  return [
    { role: "system" as const, content: system },
    { role: "user" as const, content: user },
  ];
}

/** Pull {title, body} out of a model reply, tolerating code fences or extra text. */
export function parseReply(text: string): { title: string; body: string } | null {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]) as { title?: unknown; body?: unknown };
    const title = typeof parsed.title === "string" ? parsed.title.trim() : "";
    const body = typeof parsed.body === "string" ? parsed.body.trim() : "";
    if (!title || !body) return null;
    if (title.length > TITLE_MAX || body.length > BODY_MAX) return null;
    if (/[ऀ-ॿ]/.test(title + body)) return null; // Devanagari slipped in
    return { title, body };
  } catch {
    return null;
  }
}
