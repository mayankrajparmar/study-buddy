import { addDays } from "@/lib/time";

/** Reviews happen this many days after the topic was studied (FR-20). */
export const REVIEW_OFFSETS = [1, 3, 7, 14] as const;
export const REVIEW_STAGES = REVIEW_OFFSETS.length;

/** The first review date for a topic studied on `learnedOn`. */
export function firstReviewOn(learnedOn: string): string {
  return addDays(learnedOn, REVIEW_OFFSETS[0]);
}

/**
 * After a review: move to the next stage. The next date stays on the original
 * 1-3-7-14 schedule, but a late review never schedules the next one for today
 * or earlier. After the last stage the topic is finished (null).
 */
export function afterReview(
  learnedOn: string,
  stage: number,
  today: string,
): { stage: number; nextReviewOn: string | null } {
  const next = stage + 1;
  if (next >= REVIEW_STAGES) return { stage: REVIEW_STAGES, nextReviewOn: null };
  const scheduled = addDays(learnedOn, REVIEW_OFFSETS[next]);
  const earliest = addDays(today, 1);
  return { stage: next, nextReviewOn: scheduled > earliest ? scheduled : earliest };
}

/** "Review 2 of 4" style label for the stage about to be done. */
export function reviewLabel(stage: number): string {
  return `Review ${Math.min(stage + 1, REVIEW_STAGES)} of ${REVIEW_STAGES}`;
}
