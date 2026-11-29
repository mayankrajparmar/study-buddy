import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/lib/db/client";
import { env } from "@/lib/env";

function createAuth() {
  const config = env();
  return betterAuth({
    baseURL: config.APP_URL,
    secret: config.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db(), {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
        rateLimit: schema.rateLimit,
      },
    }),
    emailAndPassword: {
      enabled: true,
      // There is no sign-up page. Accounts are created by the deployment
      // owner with `npm run user:create`.
      disableSignUp: true,
      minPasswordLength: 8,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days
      updateAge: 60 * 60 * 24, // refresh the expiry once a day of use
    },
    rateLimit: {
      enabled: true,
      // Serverless instances don't share memory, so keep counters in Postgres.
      storage: "database",
      customRules: {
        // 5 login attempts per 15 minutes.
        "/sign-in/email": { window: 15 * 60, max: 5 },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-in/email") return;
        const email = String((ctx.body as { email?: unknown })?.email ?? "").toLowerCase();
        if (!config.ALLOWED_EMAILS.includes(email)) {
          // Same message as a wrong password, so the allowlist isn't discoverable.
          throw new APIError("UNAUTHORIZED", { message: "Invalid email or password" });
        }
      }),
    },
    plugins: [nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let instance: Auth | undefined;

/** Lazily created so a build without env vars never constructs it. */
export function auth(): Auth {
  instance ??= createAuth();
  return instance;
}
