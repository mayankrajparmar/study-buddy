import { describe, expect, it } from "vitest";
import { parseQuiz, shuffleOptions } from "./parse";

const q = (n: number, extra: object = {}) => ({
  q: `Question ${n}?`,
  options: ["A", "B", "C", "D"].map((o) => `${o}${n}`),
  answer: 1,
  why: "Because.",
  ...extra,
});

describe("parseQuiz", () => {
  it("reads questions from a JSON reply, even inside prose or with trailing commas", () => {
    const text = `Here you go:\n{"questions": [${JSON.stringify(q(1))}, ${JSON.stringify(q(2))}, ${JSON.stringify(q(3))},]}`;
    const quiz = parseQuiz(text);
    expect(quiz).toHaveLength(3);
    expect(quiz?.[0]).toEqual({
      question: "Question 1?",
      options: ["A1", "B1", "C1", "D1"],
      answer: 1,
      why: "Because.",
    });
  });

  it("drops malformed questions and needs at least three good ones", () => {
    const text = JSON.stringify({
      questions: [q(1), q(2), q(3, { options: ["x", "y", "z"] }), q(4, { answer: 7 })],
    });
    expect(parseQuiz(text)).toBeNull();
  });

  it("drops questions with repeated options", () => {
    const text = JSON.stringify({
      questions: [q(1), q(2), q(3), q(4, { options: ["a", "a", "b", "c"] })],
    });
    expect(parseQuiz(text)).toHaveLength(3);
  });

  it("keeps at most five", () => {
    const text = JSON.stringify({ questions: [1, 2, 3, 4, 5, 6, 7].map((n) => q(n)) });
    expect(parseQuiz(text)).toHaveLength(5);
  });

  it("returns null for a reply that isn't JSON", () => {
    expect(parseQuiz("Sorry, I can't help with that.")).toBeNull();
  });
});

describe("shuffleOptions", () => {
  it("moves the options and keeps the answer pointing at the same text", () => {
    const original = parseQuiz(JSON.stringify({ questions: [q(1), q(2), q(3)] }))![0];
    for (let seed = 0; seed < 10; seed++) {
      let x = seed / 10;
      const shuffled = shuffleOptions(original, () => (x = (x * 9301 + 0.49297) % 1));
      expect(shuffled.options.slice().sort()).toEqual(original.options.slice().sort());
      expect(shuffled.options[shuffled.answer]).toBe(original.options[original.answer]);
    }
  });
});
