/** Quiz questions from an AI reply (FR-21). Pure, so it can be tested without a model. */

export type QuizQuestion = {
  question: string;
  options: string[];
  /** Index of the right option. */
  answer: number;
  /** One line on why it's right. */
  why: string;
};

export const MIN_QUESTIONS = 3;
export const MAX_QUESTIONS = 5;
export const OPTIONS_PER_QUESTION = 4;

function readJson(text: string): unknown {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  // Models sometimes leave trailing commas.
  const cleaned = match[0].replace(/,\s*([\]}])/g, "$1");
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";

/**
 * Keep only well-formed questions: a question, four different options and a
 * valid answer. Returns null when fewer than three survive.
 */
export function parseQuiz(text: string): QuizQuestion[] | null {
  const data = readJson(text) as { questions?: unknown } | null;
  if (!data || !Array.isArray(data.questions)) return null;

  const questions: QuizQuestion[] = [];
  for (const raw of data.questions) {
    if (!raw || typeof raw !== "object") continue;
    const q = raw as Record<string, unknown>;
    const question = clean(q.q ?? q.question, 240);
    const options = Array.isArray(q.options) ? q.options.map((o) => clean(o, 120)) : [];
    const answer = typeof q.answer === "number" ? q.answer : Number(q.answer);
    const distinct = new Set(options.map((o) => o.toLowerCase()));
    if (
      !question ||
      options.length !== OPTIONS_PER_QUESTION ||
      options.some((o) => !o) ||
      distinct.size !== OPTIONS_PER_QUESTION ||
      !Number.isInteger(answer) ||
      answer < 0 ||
      answer >= OPTIONS_PER_QUESTION
    ) {
      continue;
    }
    questions.push({ question, options, answer, why: clean(q.why ?? q.explanation, 200) });
    if (questions.length === MAX_QUESTIONS) break;
  }
  return questions.length >= MIN_QUESTIONS ? questions : null;
}

/** Shuffle a question's options so the right answer isn't always first. */
export function shuffleOptions(q: QuizQuestion, random: () => number = Math.random): QuizQuestion {
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
}
