import "server-only";
import { aiProviders } from "@/lib/ai/providers";
import {
  MAX_QUESTIONS,
  MIN_QUESTIONS,
  parseQuiz,
  type QuizQuestion,
  shuffleOptions,
} from "../parse";

/** Quizzes need an AI key; without one the Quiz me button is hidden. */
export function quizAvailable(): boolean {
  return aiProviders().length > 0;
}

export class QuizUnavailableError extends Error {}

/** 3–5 multiple-choice questions on a topic, from its title and notes. */
export async function generateQuiz(topic: {
  title: string;
  subject: string | null;
  notes: string | null;
}): Promise<QuizQuestion[]> {
  const providers = aiProviders();
  if (providers.length === 0) throw new QuizUnavailableError("Quizzes need an AI key.");

  const messages = [
    {
      role: "system" as const,
      content: [
        `You write short revision quizzes for a student. Write ${MIN_QUESTIONS} to ${MAX_QUESTIONS} multiple-choice questions that check real understanding of the topic, not trivia.`,
        "Use the notes when given. Each question has exactly 4 different options and one correct answer. Keep questions under 200 characters and options under 100.",
        "Write in the same language as the topic. If the topic is too vague to quiz, write questions on its core ideas.",
        'Reply with JSON only: {"questions": [{"q": string, "options": [string, string, string, string], "answer": index 0-3, "why": one short sentence}]}',
      ].join("\n"),
    },
    {
      role: "user" as const,
      content: JSON.stringify({ topic: topic.title, subject: topic.subject, notes: topic.notes }),
    },
  ];

  for (const provider of providers) {
    try {
      const reply = await provider.complete(messages, { timeoutMs: 25_000, maxTokens: 3072 });
      const quiz = parseQuiz(reply);
      if (quiz) return quiz.map((q) => shuffleOptions(q));
      console.warn(`[quiz] ${provider.id} reply had too few usable questions`);
    } catch (error) {
      console.warn(`[quiz] ${provider.id} failed: ${(error as Error).message}`);
    }
  }
  throw new QuizUnavailableError("Couldn't write a quiz right now. Try again in a minute.");
}
