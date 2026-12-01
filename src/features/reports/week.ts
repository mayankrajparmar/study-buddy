/** Weekly report card maths (FR-22). */

export type SubjectWeek = { subject: string; planned: number; done: number };

/**
 * The subject with the most tasks done; ties go to the better completion rate,
 * then alphabetically. Null when nothing was done.
 */
export function bestSubject(rows: SubjectWeek[]): string | null {
  const candidates = rows.filter((r) => r.done > 0);
  if (candidates.length === 0) return null;
  candidates.sort(
    (a, b) =>
      b.done - a.done ||
      b.done / b.planned - a.done / a.planned ||
      a.subject.localeCompare(b.subject),
  );
  return candidates[0].subject;
}

/** Hours-and-minutes label for focus time: "2 h 15 min", "40 min". */
export function formatFocusTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** Sunday is ISO weekday 7. The report goes out on Sunday for the week starting Monday. */
export const REPORT_WEEKDAY = 7;
