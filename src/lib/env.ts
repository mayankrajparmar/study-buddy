import "server-only";
import { z } from "zod";

const aiProvider = z.enum(["gemini", "groq", "openrouter", "none"]);

const emailList = z
  .string()
  .default("")
  .transform((value) =>
    value
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );

const schema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  APP_URL: z.url("APP_URL must be a full URL such as https://study.example.com"),
  ALLOWED_EMAILS: emailList,
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().min(1, "NEXT_PUBLIC_VAPID_PUBLIC_KEY is required"),
  VAPID_PRIVATE_KEY: z.string().min(1, "VAPID_PRIVATE_KEY is required"),
  VAPID_SUBJECT: z
    .string()
    .startsWith("mailto:", "VAPID_SUBJECT must look like mailto:you@example.com"),
  CRON_SECRET: z.string().min(16, "CRON_SECRET must be at least 16 characters"),
  DEFAULT_TIMEZONE: z.string().default("Asia/Kolkata"),
  AI_PROVIDER: aiProvider.default("none"),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().optional(),
  AI_FALLBACK_PROVIDER: aiProvider.optional(),
  AI_FALLBACK_API_KEY: z.string().optional(),
  AI_FALLBACK_MODEL: z.string().optional(),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/**
 * Validated server environment. Throws one readable error listing every
 * missing or invalid variable, so a self-hoster can fix .env in one pass.
 */
export function env(): Env {
  if (cached) return cached;
  // Treat empty values (e.g. "AI_MODEL=" copied from .env.example) as unset.
  const raw = Object.fromEntries(
    Object.entries(process.env).filter(([, value]) => value !== undefined && value !== ""),
  );
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${problems}\nSee .env.example.`);
  }
  cached = parsed.data;
  return cached;
}
