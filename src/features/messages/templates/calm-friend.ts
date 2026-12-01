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
    briefing: {
      titles: ["Morning, {name}", "Here's today", "A fresh day"],
      bodies: [
        "{count} things today: {tasks}. One at a time.",
        "Today's plan: {tasks}. Start with whichever feels easiest.",
        "{count} tasks planned. You've got this.",
        "Here's your day: {tasks}. Small steps count.",
        "{count} today. A few slipped yesterday ({missed}); today is a fresh start.",
      ],
    },
    briefing_empty: {
      titles: ["Nothing planned yet", "Want to plan today?"],
      bodies: [
        "No tasks today yet. Want to add one small thing?",
        "An empty plan is fine for a rest day. If not, add one task.",
        "Nothing planned. Even 20 minutes of study counts.",
      ],
    },
    checkin: {
      titles: ["How did today go?", "Evening check-in", "Winding down, {name}"],
      bodies: [
        "{done} of {total} done today. Nice work. Want to plan tomorrow?",
        "You finished {done} of {total}. That counts. Plan tomorrow when ready.",
        "{done} of {total} done. Still open: {tasks}. Move them to tomorrow?",
        "{streak} days in a row. Be proud of that.",
      ],
    },
    pep: {
      titles: ["It's okay, {name}"],
      bodies: [
        "Some days are heavy. Try just 10 minutes; you can stop after that.",
        "You don't need motivation to start, just a small first step.",
        "Be kind to yourself. Pick the easiest part and begin there.",
        "Missing one day doesn't undo your progress. Let's try again.",
      ],
    },
    focus_break: {
      titles: ["Nice focus, {name}", "Time to breathe"],
      bodies: [
        "{minutes} minutes on {task}. Take {break} minutes, you earned it.",
        "Block done. Stretch, sip water, {break} minutes.",
        "Lovely work. Rest for {break} minutes, then we'll continue.",
      ],
    },
    focus_done: {
      titles: ["{task} is done", "You did it, {name}"],
      bodies: [
        "{task} finished with {minutes} minutes of focus. Well done.",
        "That's {task} done. Take a moment to feel good about it.",
        "{minutes} calm, focused minutes. {task} complete.",
      ],
    },
    revision: {
      titles: ["A little revision"],
      bodies: [
        "Also, a quick look at: {tasks}.",
        "{count} topics to revisit today: {tasks}. Five easy minutes each.",
        "Revising {tasks} today helps it stick.",
      ],
    },
    report: {
      titles: ["Your week", "Weekly report, {name}"],
      bodies: [
        "{done} of {total} done this week. Every one of them counts.",
        "{done} of {total} done this week. {best} went best. Be proud.",
        "This week: {done} of {total} done, {missed} missed. {best} shone. Next week, gently better.",
        "{done} of {total} done and {focus} of focus. That's real progress.",
        "{streak} days in a row. {done} of {total} done this week. Keep the rhythm.",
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
    briefing: {
      titles: ["Morning, {name}", "Aaj ka din", "Naya din"],
      bodies: [
        "Aaj {count} kaam: {tasks}. Ek ek karke.",
        "Aaj ka plan: {tasks}. Jo aasaan lage, wahan se shuru karo.",
        "Aaj {count} kaam planned hain. Tum kar loge.",
        "Aaj ka din: {tasks}. Chhote kadam bhi count hote hain.",
        "Aaj {count}. Kal kuch chhoot gaye ({missed}); aaj naya start hai.",
      ],
    },
    briefing_empty: {
      titles: ["Abhi kuch plan nahi", "Aaj plan karein?"],
      bodies: [
        "Aaj abhi tak koi task nahi. Ek chhota sa add karein?",
        "Rest day hai toh khaali plan theek hai. Warna ek task add karo.",
        "Kuch plan nahi. 20 minute padhai bhi count hoti hai.",
      ],
    },
    checkin: {
      titles: ["Aaj kaisa raha?", "Shaam ka check-in", "Din khatam, {name}"],
      bodies: [
        "Aaj {total} mein se {done} ho gaye. Badhiya. Kal ka plan banayein?",
        "{done} of {total} khatam kiye. Ye count hota hai. Kal ka plan jab ready ho.",
        "{done} of {total} hue. Abhi baaki: {tasks}. Kal pe daal dein?",
        "{streak} din lagaatar. Is pe garv karo.",
      ],
    },
    pep: {
      titles: ["Koi baat nahi, {name}"],
      bodies: [
        "Kuch din bhaari hote hain. Bas 10 minute try karo; phir ruk sakte ho.",
        "Shuru karne ke liye motivation nahi, bas ek chhota kadam chahiye.",
        "Apne saath narmi rakho. Sabse aasaan part chuno aur wahan se shuru karo.",
        "Ek din chhootne se tumhari progress khatam nahi hoti. Phir try karte hain.",
      ],
    },
    focus_break: {
      titles: ["Badhiya focus, {name}", "Saans lo"],
      bodies: [
        "{task} pe {minutes} minute. {break} minute ka break lo, deserve karte ho.",
        "Block done. Thoda stretch, paani, {break} minute.",
        "Achha kaam. {break} minute aaram, phir aage badhte hain.",
      ],
    },
    focus_done: {
      titles: ["{task} ho gaya", "Kar dikhaya, {name}"],
      bodies: [
        "{minutes} minute focus ke saath {task} khatam. Well done.",
        "{task} done. Ek pal khud pe khush ho lo.",
        "{minutes} shaant, focused minute. {task} complete.",
      ],
    },
    revision: {
      titles: ["Thoda revision"],
      bodies: [
        "Aur ek nazar: {tasks}.",
        "Aaj {count} topics dobara dekho: {tasks}. Har ek pe paanch aasaan minute.",
        "Aaj {tasks} revise karne se yaad rahega.",
      ],
    },
    report: {
      titles: ["Tumhara hafta", "Weekly report, {name}"],
      bodies: [
        "Is hafte {total} mein se {done} done. Har ek count karta hai.",
        "Is hafte {total} mein se {done} done. {best} sabse achha raha. Garv karo.",
        "Is hafte: {done} of {total} done, {missed} miss. {best} chamka. Agla hafta thoda aur achha.",
        "{done} of {total} done aur {focus} focus. Yeh asli progress hai.",
        "{streak} din lagaatar. Is hafte {done} of {total} done. Rhythm banaye rakho.",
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
