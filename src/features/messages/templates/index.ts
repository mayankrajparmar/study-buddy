import type { Persona } from "@/features/settings/types";
import type { PersonaTemplates } from "../types";
import { calmFriend } from "./calm-friend";
import { mummy } from "./mummy";
import { strictCoach } from "./strict-coach";

export const TEMPLATES: Record<Persona, PersonaTemplates> = {
  mummy,
  strict_coach: strictCoach,
  calm_friend: calmFriend,
};
