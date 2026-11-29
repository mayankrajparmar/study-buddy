/**
 * Clean up environment values pasted into a host dashboard: stray spaces,
 * surrounding quotes (Vercel keeps them as part of the value) and empty
 * strings copied from .env.example.
 */
export function normalizeEnv(raw: Record<string, string | undefined>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined) continue;
    let cleaned = value.trim();
    const quoted =
      cleaned.length >= 2 &&
      ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
        (cleaned.startsWith("'") && cleaned.endsWith("'")));
    if (quoted) cleaned = cleaned.slice(1, -1).trim();
    if (cleaned !== "") out[key] = cleaned;
  }

  // A bare email is accepted as the VAPID contact.
  const subject = out.VAPID_SUBJECT;
  if (subject && !/^(mailto:|https:)/i.test(subject) && subject.includes("@")) {
    out.VAPID_SUBJECT = `mailto:${subject}`;
  }
  // "https://app.example.com/" and "https://app.example.com" are the same app.
  if (out.APP_URL) out.APP_URL = out.APP_URL.replace(/\/+$/, "");

  return out;
}
