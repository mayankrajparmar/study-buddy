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
    briefing: {
      titles: ["Today's targets", "Morning brief", "Up and at it, {name}"],
      bodies: [
        "{count} tasks today: {tasks}. Execute.",
        "Targets: {tasks}. First one starts on time.",
        "{count} on the board today. No excuses.",
        "Today: {tasks}. Plan made. Now deliver.",
        "{count} today. {missed} missed yesterday. Not today.",
      ],
    },
    briefing_empty: {
      titles: ["No plan?", "Empty board"],
      bodies: [
        "Nothing planned today. Add at least one task. Now.",
        "No targets, no progress. Plan one task.",
        "Empty day. Fix it: add a task.",
      ],
    },
    checkin: {
      titles: ["Daily review", "Score for today", "Check-in, {name}"],
      bodies: [
        "{done}/{total} done. Plan tomorrow before bed.",
        "Score: {done} of {total}. Set tomorrow's targets.",
        "{done}/{total}. Still open: {tasks}. Finish or reschedule.",
        "{streak}-day streak. Protect it. Plan tomorrow.",
      ],
    },
    pep: {
      titles: ["Reset, {name}"],
      bodies: [
        "Mood doesn't matter. Start for 10 minutes. Then decide.",
        "Champions train on bad days too. Small session. Go.",
        "Don't wait to feel ready. Start, and readiness follows.",
        "You set this goal for a reason. Show up for it.",
      ],
    },
    focus_break: {
      titles: ["Block complete", "Rest, {name}"],
      bodies: [
        "{minutes} min on {task}. {break} minutes rest. Then back.",
        "Block done. {break}-minute break. The timer's watching.",
        "Good block. {break} minutes. Not one more.",
      ],
    },
    focus_done: {
      titles: ["{task}: complete", "Target hit"],
      bodies: [
        "{task} done in {minutes} focused minutes. Next.",
        "{task} complete. That's how it's done.",
        "{minutes} minutes, zero excuses. {task} done.",
      ],
    },
    revision: {
      titles: ["Revision drill"],
      bodies: [
        "Also revise: {tasks}.",
        "{count} topics due for revision: {tasks}.",
        "Revision due: {tasks}. Five minutes each.",
      ],
    },
    report: {
      titles: ["Weekly scorecard", "Week in review, {name}"],
      bodies: [
        "Week: {done}/{total} done. Plan next week tonight.",
        "Week: {done}/{total} done. Best: {best}. Raise the bar.",
        "{done}/{total} done, {missed} missed. {best} led. Fix the gaps.",
        "{done}/{total} and {focus} focused. Good. Not great yet.",
        "{streak}-day streak. {done}/{total} done. Keep the standard.",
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
    briefing: {
      titles: ["Aaj ke targets", "Morning brief", "Uth jao, {name}"],
      bodies: [
        "Aaj {count} kaam: {tasks}. Execute karo.",
        "Targets: {tasks}. Pehla time pe shuru.",
        "Aaj board pe {count} kaam. Koi bahana nahi.",
        "Aaj: {tasks}. Plan ban gaya. Ab deliver karo.",
        "Aaj {count}. Kal {missed} chhoote. Aaj nahi.",
      ],
    },
    briefing_empty: {
      titles: ["Plan nahi?", "Board khaali"],
      bodies: [
        "Aaj kuch plan nahi. Kam se kam ek task add karo. Abhi.",
        "Target nahi, toh progress nahi. Ek task plan karo.",
        "Khaali din. Theek karo: ek task add karo.",
      ],
    },
    checkin: {
      titles: ["Daily review", "Aaj ka score", "Check-in, {name}"],
      bodies: [
        "{done}/{total} done. Sone se pehle kal ka plan.",
        "Score: {total} mein se {done}. Kal ke targets set karo.",
        "{done}/{total}. Abhi baaki: {tasks}. Khatam ya reschedule.",
        "{streak} din ka streak. Bachao. Kal ka plan banao.",
      ],
    },
    pep: {
      titles: ["Reset, {name}"],
      bodies: [
        "Mood se kuch nahi hota. 10 minute shuru karo. Phir decide.",
        "Champion bure din pe bhi train karte hain. Chhota session. Chalo.",
        "Ready feel hone ka wait mat karo. Shuru karo, ready ho jaoge.",
        "Ye goal tumne kisi wajah se set kiya. Uske liye aao.",
      ],
    },
    focus_break: {
      titles: ["Block complete", "Rest, {name}"],
      bodies: [
        "{task} pe {minutes} min. {break} minute rest. Phir wapas.",
        "Block done. {break} min break. Timer dekh raha hai.",
        "Achha block. {break} minute. Ek bhi zyada nahi.",
      ],
    },
    focus_done: {
      titles: ["{task}: complete", "Target hit"],
      bodies: [
        "{minutes} focused minute mein {task} done. Next.",
        "{task} complete. Aise hota hai kaam.",
        "{minutes} minute, zero excuses. {task} done.",
      ],
    },
    revision: {
      titles: ["Revision drill"],
      bodies: [
        "Revise bhi: {tasks}.",
        "{count} topics revision ke liye due: {tasks}.",
        "Revision due: {tasks}. Har ek pe paanch minute.",
      ],
    },
    report: {
      titles: ["Weekly scorecard", "Hafte ka review, {name}"],
      bodies: [
        "Hafta: {done}/{total} done. Aaj raat agle hafte ka plan.",
        "Hafta: {done}/{total} done. Best: {best}. Bar upar karo.",
        "{done}/{total} done, {missed} miss. {best} aage raha. Gaps fix karo.",
        "{done}/{total} aur {focus} focus. Achha. Abhi great nahi.",
        "{streak} din ka streak. {done}/{total} done. Standard banaye rakho.",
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
