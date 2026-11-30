export const PERSONAS = ["mummy", "strict_coach", "calm_friend"] as const;
export type Persona = (typeof PERSONAS)[number];

export const LANGUAGES = ["en", "hinglish", "mix"] as const;
export type Language = (typeof LANGUAGES)[number];

/** Preset reminder intervals in hours. Custom values are any whole hour from 1 to 24. */
export const INTERVAL_PRESETS = [1, 2, 3, 4, 8] as const;
export const MIN_INTERVAL_HOURS = 1;
export const MAX_INTERVAL_HOURS = 24;

export type Settings = {
  timezone: string;
  persona: Persona;
  intensity: number;
  language: Language;
  defaultIntervalHours: number;
  /** "HH:mm" or null when quiet hours are off. */
  quietStart: string | null;
  quietEnd: string | null;
  dailyCap: number | null;
  /** Morning briefing and evening check-in times "HH:mm"; null = off. */
  briefingTime: string | null;
  checkinTime: string | null;
  onboarded: boolean;
};

export const PERSONA_LABELS: Record<Persona, { name: string; tagline: string }> = {
  mummy: { name: "Mummy", tagline: "Emotional, dramatic, secretly proud" },
  strict_coach: { name: "Strict Coach", tagline: "Short, direct, discipline first" },
  calm_friend: { name: "Calm Friend", tagline: "Supportive and low pressure" },
};

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  hinglish: "Hinglish",
  mix: "Mix",
};
