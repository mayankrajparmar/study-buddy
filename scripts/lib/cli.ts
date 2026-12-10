import { parseArgs } from "node:util";

/** Parse --flags from argv, with a friendly error for unknown ones. */
export function flags<const T extends Record<string, { type: "string" | "boolean" }>>(options: T) {
  try {
    return parseArgs({ args: process.argv.slice(2), options, allowPositionals: false }).values;
  } catch (error) {
    fail((error as Error).message);
  }
}

/**
 * Ask for a password, showing * for each character so it's clear typing works.
 * Backspace deletes, Enter finishes, Ctrl+C cancels. Works in CMD, PowerShell
 * and Unix terminals.
 */
export function promptHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    let value = "";
    process.stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    const finish = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.off("data", onData);
      process.stdout.write("\n");
      resolve(value);
    };

    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n") return finish();
        if (char === "\u0003") {
          stdin.setRawMode(false);
          process.stdout.write("\n");
          process.exit(130);
        }
        if (char === "\u0008" || char === "\u007f") {
          if (value.length > 0) {
            value = value.slice(0, -1);
            process.stdout.write("\b \b");
          }
          continue;
        }
        if (char < " ") continue; // other control keys
        value += char;
        process.stdout.write("*");
      }
    };
    stdin.on("data", onData);
  });
}

export async function readPassword(given: string | undefined): Promise<string> {
  if (given) return given;
  if (!process.stdin.isTTY) fail("No terminal to prompt in: pass --password instead.");
  const first = await promptHidden("Password (8+ characters): ");
  const second = await promptHidden("Repeat password: ");
  if (first !== second) fail("Passwords don't match.");
  return first;
}

export function fail(message: string): never {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

export function done(message: string): never {
  console.log(`\n✔ ${message}\n`);
  process.exit(0);
}
