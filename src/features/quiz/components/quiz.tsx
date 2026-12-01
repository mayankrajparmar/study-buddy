"use client";

import { Check, LoaderCircle, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { markReviewedAction, quizAction } from "@/features/revision/actions";
import { cn } from "@/lib/utils";
import type { QuizQuestion } from "../parse";

type State =
  | { status: "loading" }
  | { status: "error"; error: string }
  | { status: "ready"; questions: QuizQuestion[] };

/** A short multiple-choice quiz on one revision topic, one question at a time. */
export function Quiz({ itemId, canMarkReviewed }: { itemId: string; canMarkReviewed: boolean }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [reviewed, setReviewed] = useState(!canMarkReviewed);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    quizAction(itemId).then((result) => {
      if (cancelled) return;
      setState(
        result.ok
          ? { status: "ready", questions: result.questions }
          : { status: "error", error: result.error },
      );
    });
    return () => {
      cancelled = true;
    };
  }, [itemId, attempt]);

  function retry() {
    setState({ status: "loading" });
    setIndex(0);
    setPicked(null);
    setScore(0);
    setAttempt((n) => n + 1);
  }

  if (state.status === "loading") {
    return (
      <Card className="flex items-center gap-3">
        <LoaderCircle className="text-accent-text size-5 animate-spin" aria-hidden />
        <p className="text-sm">Writing your questions…</p>
      </Card>
    );
  }
  if (state.status === "error") {
    return (
      <Card className="flex flex-col gap-3">
        <p className="text-sm">{state.error}</p>
        <Button variant="secondary" className="self-start" onClick={retry}>
          <RotateCcw aria-hidden /> Try again
        </Button>
      </Card>
    );
  }

  const { questions } = state;
  if (index >= questions.length) {
    const good = score / questions.length >= 0.6;
    return (
      <Card className="flex flex-col items-center gap-3 text-center">
        <p className="font-display text-[40px] leading-none font-extrabold">
          {score}/{questions.length}
        </p>
        <p className="text-fg-muted text-sm">
          {good ? "Nicely remembered." : "Worth another look at your notes before the next review."}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {!reviewed ? (
            <Button
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await markReviewedAction(itemId);
                  if (result.ok) {
                    setReviewed(true);
                    toast.success(result.message ?? "Reviewed");
                  } else toast.error(result.error);
                })
              }
            >
              <Check aria-hidden /> Mark reviewed
            </Button>
          ) : null}
          <Button variant="secondary" onClick={retry}>
            <RotateCcw aria-hidden /> New questions
          </Button>
          <Button asChild variant="ghost">
            <Link href="/revision">Back to revision</Link>
          </Button>
        </div>
      </Card>
    );
  }

  const q = questions[index];
  const answered = picked !== null;
  return (
    <Card className="flex flex-col gap-4">
      <p className="text-fg-muted text-sm">
        Question {index + 1} of {questions.length}
      </p>
      <h2 className="font-display text-lg leading-snug font-bold">{q.question}</h2>
      <ul className="flex flex-col gap-2">
        {q.options.map((option, i) => {
          const right = answered && i === q.answer;
          const wrong = answered && i === picked && i !== q.answer;
          return (
            <li key={option}>
              <button
                type="button"
                disabled={answered}
                onClick={() => {
                  setPicked(i);
                  if (i === q.answer) setScore((s) => s + 1);
                }}
                className={cn(
                  "border-line-strong flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-left text-sm transition-colors disabled:cursor-default",
                  !answered && "hover:bg-surface-raised",
                  right && "border-success bg-success-subtle",
                  wrong && "border-danger bg-danger-subtle",
                )}
              >
                <span className="flex-1">{option}</span>
                {right ? <Check className="text-success size-4" aria-label="Right answer" /> : null}
                {wrong ? <X className="text-danger size-4" aria-label="Your answer" /> : null}
              </button>
            </li>
          );
        })}
      </ul>
      {answered ? (
        <>
          {q.why ? <p className="text-fg-muted text-sm">{q.why}</p> : null}
          <Button
            className="self-end"
            onClick={() => {
              setIndex((n) => n + 1);
              setPicked(null);
            }}
          >
            {index + 1 === questions.length ? "See score" : "Next"}
          </Button>
        </>
      ) : null}
    </Card>
  );
}
