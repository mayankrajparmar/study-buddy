import type { PersonaTemplates } from "../types";

/**
 * Strict Coach: short, direct, discipline first. No insults, only orders.
 * Placeholders: {name} {task} {subject} {count} {tasks}
 */
export const strictCoach: PersonaTemplates = {
  en: {
    start: {
      titles: ["Start: {task}", "Go time", "Session starts now"],
      bodies: [
        "{task}. Timer on. Start now.",
        "Warm-up's over. {task} begins now.",
        "{subject} block starts now. Focus.",
        "No waiting for motivation. Start {task}.",
        "Clock's running. {task}, go.",
      ],
    },
    repeat: {
      titles: ["{task}: not started", "Reminder", "Back on track"],
      bodies: [
        "{task} is still open. Start in the next 5 minutes.",
        "Discipline beats mood. Begin {task}.",
        "You planned {task}. Execute the plan.",
        "Every delay costs you. Start {task} now.",
        "Close the other tabs. {task}. Now.",
      ],
    },
    shout: {
      titles: ["Final call", "{task}. Now.", "No more delays"],
      bodies: [
        "Skipped {count} times this week. That ends today. Start {task}.",
        "Last warning. {task}. Start immediately.",
        "Champions don't negotiate with laziness. {task}, now!",
        "Stop scrolling. Start {task}. This minute.",
        "{task} or Can't today. Decide now.",
      ],
    },
    grouped: {
      titles: ["{count} tasks open", "Backlog alert"],
      bodies: [
        "Open: {tasks}. Pick the first. Start.",
        "{count} pending: {tasks}. One at a time. Go.",
        "{tasks}. Clear the list.",
        "Backlog: {tasks}. Start with the hardest.",
        "{tasks}. Plan made. Now execute.",
      ],
    },
    test: {
      titles: ["Coach online"],
      bodies: ["Notifications work. Expect me on schedule."],
    },
    greeting: {
      titles: ["Ready, {name}?"],
      bodies: [
        "Plan's set. Execute it.",
        "Today's target: everything on this list.",
        "Small wins, all day. Start with the first task.",
        "No excuses today. Let's go.",
        "Show up, do the work, tick it off.",
      ],
    },
  },
  hinglish: {
    start: {
      titles: ["Start: {task}", "Chalo, shuru", "Session abhi shuru"],
      bodies: [
        "{task}. Timer on. Abhi start.",
        "Warm-up khatam. {task} abhi shuru.",
        "{subject} block abhi start. Focus.",
        "Motivation ka wait mat karo. {task} start karo.",
        "Ghadi chal rahi hai. {task}, chalo.",
      ],
    },
    repeat: {
      titles: ["{task}: shuru nahi hua", "Reminder", "Track pe aao"],
      bodies: [
        "{task} abhi bhi open hai. Agle 5 minute mein start karo.",
        "Mood se nahi, discipline se. {task} shuru karo.",
        "Plan tumne banaya tha: {task}. Ab execute karo.",
        "Har delay ka nuksaan hai. {task} abhi.",
        "Baaki tabs band. {task}. Abhi.",
      ],
    },
    shout: {
      titles: ["Final call", "{task}. Abhi.", "Bas, aur delay nahi"],
      bodies: [
        "Is hafte {count} baar skip. Aaj band. {task} start karo.",
        "Last warning. {task}. Turant shuru.",
        "Champion aalas se negotiate nahi karte. {task}, abhi!",
        "Scrolling band. {task} shuru. Isi minute.",
        "{task} ya Can't today. Abhi decide karo.",
      ],
    },
    grouped: {
      titles: ["{count} kaam open", "Backlog alert"],
      bodies: [
        "Open: {tasks}. Pehla uthao. Start.",
        "{count} pending: {tasks}. Ek ek karke. Chalo.",
        "{tasks}. List clear karo.",
        "Backlog: {tasks}. Sabse mushkil se shuru karo.",
        "{tasks}. Plan ban gaya. Ab execute.",
      ],
    },
    test: {
      titles: ["Coach online"],
      bodies: ["Notifications chal rahe hain. Main time pe aaunga."],
    },
    greeting: {
      titles: ["Ready ho, {name}?"],
      bodies: [
        "Plan set hai. Execute karo.",
        "Aaj ka target: ye poori list.",
        "Chhoti jeet, poora din. Pehle task se shuru.",
        "Aaj koi bahana nahi. Chalo.",
        "Aao, kaam karo, tick karo.",
      ],
    },
  },
};
