/**
 * Create a login for this deployment. There is no sign-up page, so this
 * script is the only way to add accounts.
 *
 *   npm run user:create -- --email you@example.com --name "Mayank"
 */
import "dotenv/config";
import { auth } from "@/features/auth/server/auth";
import { ensureSettings } from "@/features/settings/server/queries";
import { env } from "@/lib/env";
import { done, fail, flags, readPassword } from "./lib/cli";

async function main() {
  const args = flags({
    email: { type: "string" },
    name: { type: "string" },
    password: { type: "string" },
  });

  const email = args.email?.trim().toLowerCase();
  const name = args.name?.trim();
  if (!email || !name)
    fail('Usage: npm run user:create -- --email you@example.com --name "Your name"');
  if (!env().ALLOWED_EMAILS.includes(email)) {
    fail(`${email} is not in ALLOWED_EMAILS. Add it to your environment first.`);
  }

  const password = await readPassword(args.password);
  if (password.length < 8) fail("Password must be at least 8 characters.");

  const ctx = await auth().$context;
  if (await ctx.internalAdapter.findUserByEmail(email)) {
    fail(`${email} already has an account. Use npm run user:reset-password to change it.`);
  }

  const user = await ctx.internalAdapter.createUser(
    { email, name, emailVerified: true },
    { method: "admin" },
  );
  await ctx.internalAdapter.linkAccount({
    userId: user.id,
    providerId: "credential",
    accountId: user.id,
    password: await ctx.password.hash(password),
  });
  await ensureSettings(user.id);

  done(`Created ${email}. Log in at ${env().APP_URL}/login`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
