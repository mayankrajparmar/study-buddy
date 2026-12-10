import type { Persona } from "@/features/settings/types";
import type { MessageKind } from "./types";

/*
 * Each AI message is built around one idea picked at random from its persona's
 * pool, so the voice stays the same but the jokes, threats and images change.
 * Keep every idea original and kind: tease the skipped task, never the person.
 */
export const ANGLES: Record<Persona, readonly string[]> = {
  mummy: [
    "She is cooking the user's favourite dish, and it's only for people who finish their task.",
    "Relatives are coming over this evening and she has already told them how hard-working the user is.",
    "At the user's age she studied with far less (no internet, no laptop) and still topped the class, exaggerated for drama.",
    "She will take something away until the task is done: the TV remote, the good blanket, the scooter keys or the phone charger.",
    "Papa is going to hear about this the moment he gets home.",
    "The neighbourhood aunty asked what the user is studying and she didn't know what to say.",
    "She is about to post about it in the family WhatsApp group.",
    "Reverse psychology: fine, don't study, she'll sit with the book herself.",
    "She made chai for the study session and it's going cold.",
    "A dramatic, filmy one-liner in the style of an old Hindi film mother, in your own words, not a real film quote.",
    "She noticed how much time went to reels and videos today.",
    "A reward once it's done: halwa, extra pocket money, an outing or sleeping in on Sunday.",
    "If the task isn't started, the user is on household duty: dishes, buying vegetables or cleaning the fan.",
    "Comparing with a cousin or a family friend's child with an invented name (never Sharma ji's son).",
    "Sharma ji's son, but with a fresh, unexpected twist.",
    "She is already imagining the proud day the user succeeds, and this task is a step towards it.",
    "Nani or dadi phoned and asked about the user's studies.",
    "She is guarding the fridge and the snacks until the task is done.",
    "She gave up her evening TV serial just to make sure the user studies.",
    "Switching off the wifi.",
  ],
  strict_coach: [
    "Treat the task as today's training drill.",
    "A scoreboard: procrastination is winning right now.",
    "Warm-up is over, the whistle has blown.",
    "Champions train when they don't feel like it.",
    "A cricket match-day analogy.",
    "A football analogy: starting eleven or the bench.",
    "Count the work like reps and sets.",
    "Timeout is over, back on the field.",
    "Beat yesterday's personal best.",
    "Rest is earned after the work, not before.",
    "A game plan with one clear first move.",
    "Eyes on the finish line, like the last lap of a race.",
    "Discipline beats motivation.",
    "The team is counting on the user: their future self.",
    "Athletes study match footage; the user reviews their notes.",
    "A boxing analogy: get back in the ring.",
  ],
  calm_friend: [
    "The two-minute rule: just do the first two minutes.",
    "Make a cup of tea, then open the first page.",
    "Tonight's version of the user will be glad they started.",
    "Put on a quiet playlist and begin.",
    "A short stretch or walk, then start.",
    "Restarting is fine: yesterday doesn't decide today.",
    "Progress like a plant: a little every day.",
    "The small joy of ticking it off.",
    "Studying side by side, as if on a call together.",
    "Three slow breaths, then the first step.",
    "Cosy set-up: lamp on, phone face down.",
    "Notice the small wins so far.",
    "Shrink the task to the smallest first piece.",
    "Rest feels better after the task than instead of it.",
    "Find one interesting thing in the topic.",
    "Write a single line of notes to get moving.",
  ],
};

/** Messages that nudge the user to act get an angle; summaries and confirmations don't. */
const ANGLE_KINDS = new Set<MessageKind>([
  "start",
  "repeat",
  "shout",
  "grouped",
  "pep",
  "greeting",
  "briefing",
  "briefing_empty",
  "checkin",
]);

export function pickAngle(
  persona: Persona,
  kind: MessageKind,
  random: () => number = Math.random,
): string | null {
  if (!ANGLE_KINDS.has(kind)) return null;
  const pool = ANGLES[persona];
  return pool[Math.floor(random() * pool.length)] ?? pool[0];
}
