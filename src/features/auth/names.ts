/** First word of a display name, for friendly messages ("there" when blank). */
export function firstName(fullName: string | null | undefined): string {
  return fullName?.trim().split(/\s+/)[0] || "there";
}
