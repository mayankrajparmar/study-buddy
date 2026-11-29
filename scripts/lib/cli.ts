import { createInterface } from "node:readline";
import { parseArgs } from "node:util";

/** Parse --flags from argv, with a friendly error for unknown ones. */
export function flags<const T extends Record<string, { type: "string" | "boolean" }>>(options: T) {
  try {
    return parseArgs({ args: process.argv.slice(2), options, allowPositionals: false }).values;
  } catch (error) {
    fail((error as Error).message);
  }
}

/** Ask for a password without echoing it to the terminal. */
export function promptHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const output = rl as unknown as {
      _writeToOutput: (s: string) => void;
      output: NodeJS.WriteStream;
    };
    let muted = false;
    output._writeToOutput = (text: string) => {
      if (!muted) output.output.write(text);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
    muted = true;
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
