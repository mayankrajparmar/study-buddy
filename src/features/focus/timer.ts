/**
 * Focus timer maths (FR-19). Everything is worked out from timestamps, so the
 * timer is right after the app was closed, the phone slept or the page reloaded.
 */

export const WORK_MINUTE_OPTIONS = [25, 50] as const;
export const BREAK_MINUTE_OPTIONS = [5, 10] as const;
export const DEFAULT_WORK_MINUTES = 25;
export const DEFAULT_BREAK_MINUTES = 5;

const MINUTE = 60_000;

export type FocusSessionTimes = {
  startedAt: Date;
  endedAt: Date | null;
  plannedMinutes: number;
  breakMinutes: number;
};

export type FocusPhase =
  | { phase: "work"; endsAt: Date; remainingMs: number }
  | { phase: "break"; endsAt: Date; remainingMs: number }
  | { phase: "idle" };

/** When a block runs out if nobody stops it. */
export function plannedEnd(session: Pick<FocusSessionTimes, "startedAt" | "plannedMinutes">): Date {
  return new Date(session.startedAt.getTime() + session.plannedMinutes * MINUTE);
}

/** The end a running block should get: now if stopped early, never later than planned. */
export function settledEnd(session: FocusSessionTimes, now: Date): Date {
  const end = plannedEnd(session);
  return now < end ? now : end;
}

/**
 * Where the timer is, given the latest session: working, on a break after a
 * finished block, or idle. A block stopped early gets no break.
 */
export function focusPhase(latest: FocusSessionTimes | null, now: Date): FocusPhase {
  if (!latest) return { phase: "idle" };
  const workEnd = plannedEnd(latest);
  if (latest.endedAt === null && now < workEnd) {
    return { phase: "work", endsAt: workEnd, remainingMs: workEnd.getTime() - now.getTime() };
  }
  const ended = latest.endedAt ?? workEnd;
  const ranFull = ended.getTime() >= workEnd.getTime();
  if (!ranFull) return { phase: "idle" };
  const breakEnd = new Date(ended.getTime() + latest.breakMinutes * MINUTE);
  if (now < breakEnd) {
    return { phase: "break", endsAt: breakEnd, remainingMs: breakEnd.getTime() - now.getTime() };
  }
  return { phase: "idle" };
}

/** Whole minutes focused across sessions; a running one counts up to now. */
export function focusedMinutes(sessions: FocusSessionTimes[], now: Date): number {
  const ms = sessions.reduce((total, s) => {
    const end = s.endedAt ?? settledEnd(s, now);
    return total + Math.max(0, end.getTime() - s.startedAt.getTime());
  }, 0);
  return Math.floor(ms / MINUTE);
}

/** "mm:ss" for the countdown. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Shortest block worth starting when only a little of the task is left. */
export const MIN_BLOCK_MINUTES = 5;

/**
 * Length of the next block: the chosen length, but no longer than what's left
 * of the task, so the task is done exactly when its planned time is reached.
 * Once the task's time is used up (e.g. it was reopened), a full block.
 */
export function blockLength(chosen: number, taskMinutes: number, focused: number): number {
  const left = taskMinutes - focused;
  if (left <= 0) return chosen;
  return Math.min(chosen, Math.max(left, MIN_BLOCK_MINUTES));
}
