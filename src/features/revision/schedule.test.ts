import { describe, expect, it } from "vitest";
import { afterReview, firstReviewOn, reviewLabel } from "./schedule";

describe("revision schedule", () => {
  it("first review is the next day", () => {
    expect(firstReviewOn("2026-12-01")).toBe("2026-12-02");
  });

  it("follows 1, 3, 7, 14 days from when it was studied", () => {
    expect(afterReview("2026-12-01", 0, "2026-12-02")).toEqual({
      stage: 1,
      nextReviewOn: "2026-12-04",
    });
    expect(afterReview("2026-12-01", 1, "2026-12-04")).toEqual({
      stage: 2,
      nextReviewOn: "2026-12-08",
    });
    expect(afterReview("2026-12-01", 2, "2026-12-08")).toEqual({
      stage: 3,
      nextReviewOn: "2026-12-15",
    });
  });

  it("finishes after the fourth review", () => {
    expect(afterReview("2026-12-01", 3, "2026-12-15")).toEqual({ stage: 4, nextReviewOn: null });
  });

  it("never schedules the next review for today or earlier after a late review", () => {
    // Review 1 done 5 days late: day 3 has passed, so the next is tomorrow.
    expect(afterReview("2026-12-01", 0, "2026-12-07")).toEqual({
      stage: 1,
      nextReviewOn: "2026-12-08",
    });
  });

  it("labels the review about to be done", () => {
    expect(reviewLabel(0)).toBe("Review 1 of 4");
    expect(reviewLabel(3)).toBe("Review 4 of 4");
  });
});
