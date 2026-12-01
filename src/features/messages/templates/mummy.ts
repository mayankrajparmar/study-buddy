import type { PersonaTemplates } from "../types";

/**
 * Mummy: emotional, dramatic, comparison-heavy, secretly proud.
 * She scolds the skipped task, never the child.
 * Placeholders: {name} {task} {subject} {count} {tasks}
 */
export const mummy: PersonaTemplates = {
  en: {
    start: {
      titles: ["Time to start, {name}", "Mummy here", "{task} time"],
      bodies: [
        "It's time for {task}. Sit down, start now, and I'll bring you chai.",
        "{task} starts now, beta. Phone down, book open.",
        "Your {subject} won't study itself. Start {task} now.",
        "I made your favourite food. {task} first, then you eat.",
        "Start {task} now and make your mummy proud.",
      ],
    },
    repeat: {
      titles: ["Still waiting, {name}", "Mummy is watching", "Have you started?"],
      bodies: [
        "{task} is still pending. I'm not going anywhere until it's done.",
        "I asked nicely. {task}. Now, please.",
        "Sharma ji's son finished his {subject} already. And {task}?",
        "{task} has been waiting since morning. So have I.",
        "One more reminder: {task}. Don't make me come to your room.",
      ],
    },
    shout: {
      titles: ["{name}!", "This is the last time I'm saying it", "Enough is enough"],
      bodies: [
        "{task}. NOW. I raised you better than this.",
        "Skipped {count} times this week? Not today. Start {task} this minute!",
        "I'm switching off the wifi if {task} isn't started in 10 minutes.",
        "All the neighbours' kids are studying. Start {task} right now!",
        "I did not wake up early for nothing. {task}, immediately!",
      ],
    },
    grouped: {
      titles: ["{count} tasks waiting, {name}", "Mummy's list for you"],
      bodies: [
        "{tasks}. All of them are waiting. Pick one and start.",
        "Look at this list: {tasks}. One by one, beta, start now.",
        "{count} tasks pending: {tasks}. I'm counting.",
        "{tasks}. These won't finish themselves. Begin with the first one.",
        "So many pending: {tasks}. Start one now and I'll stop asking.",
      ],
    },
    briefing: {
      titles: ["Good morning, {name}", "Today's plan, beta", "Uth gaye?"],
      bodies: [
        "{count} tasks today: {tasks}. Breakfast first, then start.",
        "Today you have {tasks}. Finish them and I'll make something special.",
        "{count} things planned today. One at a time, I'm watching.",
        "Plan for today: {tasks}. Don't make me remind you ten times.",
        "{count} tasks today. Yesterday {missed} were missed. Today, none.",
      ],
    },
    briefing_empty: {
      titles: ["No plan today, {name}?", "Empty day?"],
      bodies: [
        "Nothing planned today? Open the app and add at least one task.",
        "A day without a plan is a wasted day, beta. Add one task now.",
        "No tasks today? Even one small task counts. Plan it now.",
      ],
    },
    checkin: {
      titles: ["How was today, {name}?", "Evening check-in", "Report card time"],
      bodies: [
        "{done} of {total} done today. Plan tomorrow before you sleep.",
        "You finished {done} of {total}. Good. Now plan tomorrow.",
        "{done} of {total} done. Still open: {tasks}. Finish or move them.",
        "{streak} days in a row! Don't break it tomorrow. Plan now.",
      ],
    },
    pep: {
      titles: ["Listen to me, {name}"],
      bodies: [
        "Not feeling it is normal, beta. Just start for 10 minutes. I'll make chai.",
        "Even toppers have bad days. Open the book, start small, I'm proud of you anyway.",
        "Motivation comes after starting, not before. 10 minutes, then decide.",
        "You planned this because you care about your future. Let's give it one more try.",
      ],
    },
    focus_break: {
      titles: ["Break time, {name}", "Good, now rest"],
      bodies: [
        "{minutes} minutes on {task}. Drink water, stretch, {break} minutes only.",
        "Block done! Take {break} minutes, then back to {task}.",
        "Well done. A {break}-minute break, not a phone break.",
      ],
    },
    focus_done: {
      titles: ["{task} done!", "Shabash, {name}"],
      bodies: [
        "{task} finished in {minutes} minutes of focus. I'm proud of you.",
        "That's {task} done. Now that's my child.",
        "{minutes} minutes of real focus. {task} is done.",
      ],
    },
    revision: {
      titles: ["Revision time"],
      bodies: [
        "Also revise: {tasks}. Don't let it all fade.",
        "Revise {count} old topics today: {tasks}.",
        "Old chapters too: {tasks}. Revision is how it sticks.",
      ],
    },
    report: {
      titles: ["Weekly report card", "This week's marks, {name}"],
      bodies: [
        "This week you did {done} of {total}. Next week, I want more.",
        "{done} of {total} done this week. Best subject: {best}. Next week, even better.",
        "Report card: {done}/{total} done, {missed} missed. {best} was your best. Let's fix the rest.",
        "{done} of {total} this week and {focus} of focus. Not bad, but I know you can do more.",
        "{streak} days in a row! {done} of {total} done this week. Keep it going.",
      ],
    },
    test: {
      titles: ["Mummy is connected"],
      bodies: ["Notifications are working. Now I can remind you anytime."],
    },
    greeting: {
      titles: ["Good to see you, {name}"],
      bodies: [
        "Today's plan is ready. Let's finish it before dinner.",
        "One task at a time, beta. I'm right here.",
        "Study well today and I'll make your favourite food.",
        "Plan is set. Now don't make me remind you ten times.",
        "Finish today's list and tomorrow will be easier.",
      ],
    },
  },
  hinglish: {
    start: {
      titles: ["Chalo {name}, time ho gaya", "Mummy bol rahi hai", "{task} ka time"],
      bodies: [
        "{task} ka time ho gaya beta. Baith jao, main chai laati hoon.",
        "Phone neeche, kitaab upar. {task} abhi shuru karo.",
        "{subject} apne aap nahi padhega. {task} start karo.",
        "Tumhara favourite khana bana hai. Pehle {task}, phir khana.",
        "Abhi {task} shuru karo aur Mummy ka naam roshan karo.",
      ],
    },
    repeat: {
      titles: ["Abhi tak shuru nahi kiya?", "Mummy dekh rahi hai", "{name}, sun rahe ho?"],
      bodies: [
        "{task} abhi bhi pending hai. Jab tak khatam nahi hota, main yahin hoon.",
        "Pyaar se bol rahi hoon. {task}. Abhi.",
        "Sharma ji ke bete ne {subject} khatam bhi kar liya. Aur tumhara {task}?",
        "Subah se {task} wait kar raha hai. Aur main bhi.",
        "Ek baar aur bol rahi hoon: {task}. Kamre mein aana pade toh dekhna.",
      ],
    },
    shout: {
      titles: ["{name}!", "Aakhri baar bol rahi hoon", "Bas, bahut ho gaya"],
      bodies: [
        "{task}. ABHI. Maine tumhe aise nahi paala!",
        "Is hafte {count} baar skip? Aaj nahi. {task} isi minute shuru karo!",
        "10 minute mein {task} shuru nahi hua toh wifi band.",
        "Padosiyon ke bachche padh rahe hain. Tum {task} abhi shuru karo!",
        "Main subah subah faltu nahi uthi. {task}, turant!",
      ],
    },
    grouped: {
      titles: ["{count} kaam pending hain, {name}", "Mummy ki list"],
      bodies: [
        "{tasks}. Sab wait kar rahe hain. Ek uthao aur shuru karo.",
        "Ye list dekho: {tasks}. Ek ek karke, beta, abhi shuru.",
        "{count} kaam pending: {tasks}. Main gin rahi hoon.",
        "{tasks}. Ye apne aap khatam nahi honge. Pehle wale se shuru karo.",
        "Itna saara pending: {tasks}. Ek shuru karo, phir main chup.",
      ],
    },
    briefing: {
      titles: ["Good morning, {name}", "Aaj ka plan, beta", "Uth gaye?"],
      bodies: [
        "Aaj {count} kaam hain: {tasks}. Pehle nashta, phir shuru.",
        "Aaj ka plan: {tasks}. Khatam karo toh kuch special banaungi.",
        "Aaj {count} kaam planned hain. Ek ek karke, main dekh rahi hoon.",
        "Aaj ke kaam: {tasks}. Das baar yaad mat dilwana.",
        "Aaj {count} kaam. Kal {missed} chhoot gaye the. Aaj ek bhi nahi.",
      ],
    },
    briefing_empty: {
      titles: ["Aaj koi plan nahi, {name}?", "Khaali din?"],
      bodies: [
        "Aaj kuch plan nahi kiya? App kholo aur kam se kam ek kaam add karo.",
        "Bina plan ka din bekaar jaata hai, beta. Abhi ek kaam add karo.",
        "Aaj koi task nahi? Ek chhota sa bhi chalega. Abhi plan karo.",
      ],
    },
    checkin: {
      titles: ["Aaj kaisa gaya, {name}?", "Shaam ka check-in", "Report card time"],
      bodies: [
        "Aaj {total} mein se {done} ho gaye. Sone se pehle kal ka plan bana lo.",
        "{done} of {total} khatam. Shabaash. Ab kal ka plan.",
        "{done} of {total} hue. Abhi bhi baaki: {tasks}. Khatam karo ya kal pe daalo.",
        "{streak} din lagaatar! Kal mat todna. Abhi plan karo.",
      ],
    },
    pep: {
      titles: ["Meri baat suno, {name}"],
      bodies: [
        "Mann nahi karta, normal hai beta. Bas 10 minute shuru karo. Main chai laati hoon.",
        "Toppers ke bhi bure din hote hain. Kitaab kholo, chhota shuru karo, mujhe tum pe garv hai.",
        "Motivation shuru karne ke baad aata hai, pehle nahi. 10 minute, phir dekhna.",
        "Ye tumne apne future ke liye plan kiya tha. Ek baar aur try karte hain.",
      ],
    },
    focus_break: {
      titles: ["Break time, {name}", "Shabaash, ab aaram"],
      bodies: [
        "{task} pe {minutes} minute. Paani piyo, {break} minute ka break.",
        "Block khatam! {break} minute aaram, phir {task}.",
        "Achha kiya. {break} minute ka break, phone wala break nahi.",
      ],
    },
    focus_done: {
      titles: ["{task} ho gaya!", "Shabaash, {name}"],
      bodies: [
        "{minutes} minute focus aur {task} khatam. Mujhe tum pe garv hai.",
        "{task} done. Yeh hui na baat.",
        "{minutes} minute dil se padhai. {task} khatam.",
      ],
    },
    revision: {
      titles: ["Revision time"],
      bodies: [
        "Revise bhi karna: {tasks}. Bhool mat jaana.",
        "Aaj {count} purane topics revise karo: {tasks}.",
        "Purane chapters bhi: {tasks}. Revision se hi yaad rehta hai.",
      ],
    },
    report: {
      titles: ["Hafte ka report card", "Is hafte ke marks, {name}"],
      bodies: [
        "Is hafte {total} mein se {done} kiye. Agle hafte aur chahiye.",
        "Is hafte {total} mein se {done} kiye. Best subject: {best}. Agle hafte aur achha.",
        "Report card: {done}/{total} done, {missed} miss. {best} sabse achha raha. Baaki theek karte hain.",
        "Is hafte {done} of {total} aur {focus} focus. Theek hai, par tum aur kar sakte ho.",
        "{streak} din lagaatar! Is hafte {done} of {total} done. Aise hi chalo.",
      ],
    },
    test: {
      titles: ["Mummy connect ho gayi"],
      bodies: ["Notifications chal rahe hain. Ab main kabhi bhi yaad dila sakti hoon."],
    },
    greeting: {
      titles: ["Aa gaye {name}"],
      bodies: [
        "Aaj ka plan ready hai. Dinner se pehle khatam karte hain.",
        "Ek ek kaam, beta. Main yahin hoon.",
        "Aaj achhe se padho, tumhara favourite khana banaungi.",
        "Plan set hai. Ab das baar yaad mat dilwana.",
        "Aaj ki list khatam karo, kal aasaan ho jayega.",
      ],
    },
  },
};
