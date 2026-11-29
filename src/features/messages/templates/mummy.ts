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
