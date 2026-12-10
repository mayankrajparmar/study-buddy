import type { Language, Persona } from "@/features/settings/types";

/** Kinds of message the app sends or shows. */
export type MessageKind =
  | "start"
  | "repeat"
  | "shout"
  | "grouped"
  | "test"
  | "greeting"
  | "briefing"
  | "briefing_empty"
  | "checkin"
  | "pep"
  | "focus_break"
  | "focus_done"
  | "revision"
  | "report";

/** Template text for one kind: titles and bodies are picked independently. */
export type KindTemplates = { titles: string[]; bodies: string[] };

/** A persona's templates in one language (Hinglish is Roman script). */
export type TemplatePack = Record<MessageKind, KindTemplates>;

export type PersonaTemplates = { en: TemplatePack; hinglish: TemplatePack };

/** Everything a message may mention. Only these fields ever reach an AI provider. */
export type MessageContext = {
  persona: Persona;
  language: Language;
  intensity: number;
  kind: MessageKind;
  /** 1–4 after intensity is applied. */
  tone: number;
  firstName: string;
  tasks: { title: string; subject: string | null }[];
  /** Times this task was skipped or missed in the last 7 days. */
  recentSkips: number;
  /** Day summary for briefings and check-ins. */
  day?: { done: number; total: number; missedYesterday: number; streak: number };
  /** Focus block that just ended: minutes focused on the task so far, and the break length. */
  focus?: { minutes: number; breakMinutes: number };
  /** Week summary for the Sunday report card. */
  week?: {
    done: number;
    planned: number;
    missed: number;
    best: string | null;
    streak: number;
    focusMinutes: number;
    revisions: number;
  };
};

export type ComposedMessage = {
  title: string;
  body: string;
  /** A motivational line the AI wrote; checked and recorded at delivery. */
  quote?: string;
  source: "template" | "ai";
  provider?: string;
};
