/**
 * Set a new password for an existing account and sign out its sessions.
 *
 *   npm run user:reset-password -- --email you@example.com
 *   npm run user:reset-password -- --email you@example.com --password "new password"
 */
import "dotenv/config";
import { auth } from "@/features/auth/server/auth";
import { done, fail, flags, readPassword } from "./lib/cli";

async function main() {
  const args = flags({ email: { type: "string" }, password: { type: "string" } });
  const email = args.email?.trim().toLowerCase();
  if (!email) fail("Usage: npm run user:reset-password -- --email you@example.com");

  const ctx = await auth().$context;
  const found = await ctx.internalAdapter.findUserByEmail(email);
  if (!found) fail(`No account for ${email}.`);

  const password = await readPassword(args.password);
  if (password.length < 8) fail("Password must be at least 8 characters.");

  await ctx.internalAdapter.updatePassword(found.user.id, await ctx.password.hash(password));
  await ctx.internalAdapter.deleteUserSessions(found.user.id);

  done(`Password updated for ${email}. Existing sessions were signed out.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
