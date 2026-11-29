import type { PersonaTemplates } from "../types";

/**
 * Calm Friend: supportive, low pressure, for tough days. Even the
 * "shout" stays kind; it just gets more direct.
 * Placeholders: {name} {task} {subject} {count} {tasks}
 */
export const calmFriend: PersonaTemplates = {
  en: {
    start: {
      titles: ["Hey {name}", "Ready when you are", "{task} time"],
      bodies: [
        "It's time for {task}. Even 10 minutes counts.",
        "Grab some water and open {task}. You've got this.",
        "{subject} time. Start small, the rest follows.",
        "Let's begin {task} together. One page at a time.",
        "A calm start beats a perfect start. {task}?",
      ],
    },
    repeat: {
      titles: ["Gentle nudge", "Still there, {name}?", "Quick check-in"],
      bodies: [
        "{task} is still waiting. How about just 10 minutes?",
        "No pressure, just a nudge: {task}.",
        "If {task} feels big, start with the easiest part.",
        "Take a breath, then give {task} a try.",
        "Future you will thank you for starting {task} now.",
      ],
    },
    shout: {
      titles: ["Let's not skip this one", "{name}, real talk", "This one matters"],
      bodies: [
        "{task} has slipped {count} times this week. Let's break the streak today.",
        "I know it's hard. Start {task} for 10 minutes, then decide.",
        "You planned {task} for a reason. Let's honour that.",
        "Skipping is easy; you're better than easy. {task}?",
        "If today isn't the day, tap Can't today. Otherwise, start {task}.",
      ],
    },
    grouped: {
      titles: ["{count} things on your plate", "Your list for now"],
      bodies: [
        "{tasks}. Pick whichever feels easiest and start there.",
        "A few things waiting: {tasks}. One at a time.",
        "{tasks}. You don't have to do them all at once.",
        "{count} tasks: {tasks}. Start with one small win.",
        "{tasks}. Breathe, pick one, begin.",
      ],
    },
    test: {
      titles: ["We're connected"],
      bodies: ["Notifications work. I'll check in at the right times."],
    },
    greeting: {
      titles: ["Hi {name}"],
      bodies: [
        "Your plan for today is here. Go easy, keep going.",
        "Small steps still move you forward.",
        "Whatever you finish today counts.",
        "Let's make today a good one.",
        "One task at a time. I'm with you.",
      ],
    },
  },
  hinglish: {
    start: {
      titles: ["Hey {name}", "Jab ready ho", "{task} ka time"],
      bodies: [
        "{task} ka time ho gaya. 10 minute bhi kaafi hain.",
        "Paani pi lo aur {task} khol lo. Tum kar loge.",
        "{subject} ka time. Chhota shuru karo, baaki ho jayega.",
        "Chalo saath mein {task} shuru karte hain. Ek page at a time.",
        "Perfect start ki zarurat nahi. {task}?",
      ],
    },
    repeat: {
      titles: ["Halka sa nudge", "{name}, ho na?", "Quick check-in"],
      bodies: [
        "{task} abhi bhi wait kar raha hai. Sirf 10 minute try karein?",
        "Koi pressure nahi, bas yaad dila raha hoon: {task}.",
        "{task} bada lag raha hai toh sabse aasaan part se shuru karo.",
        "Ek lambi saans lo, phir {task} try karo.",
        "Kal wale tum shukriya bolenge agar abhi {task} shuru karo.",
      ],
    },
    shout: {
      titles: ["Ise skip mat karte hain", "{name}, seedhi baat", "Ye zaroori hai"],
      bodies: [
        "Is hafte {task} {count} baar chhoot gaya. Aaj ye silsila todte hain.",
        "Pata hai mushkil hai. 10 minute {task} karo, phir dekhna.",
        "{task} tumne kisi wajah se plan kiya tha. Usko poora karte hain.",
        "Skip karna aasaan hai; tum usse behtar ho. {task}?",
        "Aaj nahi ho payega toh Can't today dabao. Warna {task} shuru karo.",
      ],
    },
    grouped: {
      titles: ["{count} kaam pending", "Abhi ki list"],
      bodies: [
        "{tasks}. Jo sabse aasaan lage, wahan se shuru karo.",
        "Kuch kaam wait kar rahe hain: {tasks}. Ek ek karke.",
        "{tasks}. Sab ek saath karne ki zarurat nahi.",
        "{count} kaam: {tasks}. Ek chhoti jeet se shuru karo.",
        "{tasks}. Saans lo, ek chuno, shuru karo.",
      ],
    },
    test: {
      titles: ["Hum connected hain"],
      bodies: ["Notifications chal rahe hain. Sahi time pe check-in karunga."],
    },
    greeting: {
      titles: ["Hi {name}"],
      bodies: [
        "Aaj ka plan yahan hai. Aaram se, par chalte raho.",
        "Chhote kadam bhi aage le jaate hain.",
        "Aaj jo bhi khatam karo, wo count hota hai.",
        "Chalo aaj ka din achha banate hain.",
        "Ek kaam at a time. Main saath hoon.",
      ],
    },
  },
};
