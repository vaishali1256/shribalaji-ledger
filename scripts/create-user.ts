/**
 * Creates the single allowed user. Refuses to run if a user already exists.
 * Usage: npm run user:create
 */
import readline from "node:readline";
import { closeDb, col, getDb } from "../lib/db";
import { hashPassword } from "../lib/password";
import { newId } from "../lib/validate";

/** Prompts on stdin. Password input is not echoed when stdin is a terminal. */
function prompter() {
  const tty = Boolean(process.stdin.isTTY);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: tty });
  const queue: string[] = [];
  let waiting: ((line: string) => void) | null = null;
  let muted = false;

  rl.on("line", (line) => {
    if (waiting) {
      const resolve = waiting;
      waiting = null;
      resolve(line);
    } else queue.push(line);
  });
  if (tty) {
    const write = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput.bind(rl);
    (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s: string) => {
      if (!muted) write(s);
    };
  }

  return {
    ask(question: string, hidden = false): Promise<string> {
      process.stdout.write(question);
      muted = hidden;
      return new Promise<string>((resolve) => {
        const done = (line: string) => {
          muted = false;
          if (hidden) process.stdout.write("\n");
          resolve(line.trim());
        };
        const next = queue.shift();
        if (next !== undefined) done(next);
        else waiting = done;
      });
    },
    close: () => rl.close(),
  };
}

async function main() {
  const io = prompter();
  const ask = io.ask;
  const db = await getDb();
  const users = col<{ username: string; email: string; passwordHash: string; createdAt: Date }>(db, "users");
  if ((await users.countDocuments({})) > 0) {
    console.error("A user already exists. This ledger is restricted to a single user.");
    process.exit(1);
  }

  const username = await ask("Username: ");
  if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username)) {
    console.error("Username must be 3–32 characters: letters, numbers, dot, underscore or hyphen.");
    process.exit(1);
  }

  const email = await ask("Email: ");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error("Enter a valid email address.");
    process.exit(1);
  }

  const password = await ask("Password (min 8 characters): ", true);
  const confirm = await ask("Confirm password: ", true);
  if (password.length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exit(1);
  }
  if (password !== confirm) {
    console.error("Passwords do not match.");
    process.exit(1);
  }

  // Stored lowercased so sign-in (which lowercases its input) matches regardless of case.
  await users.insertOne({
    _id: newId(),
    username: username.toLowerCase(),
    email: email.toLowerCase(),
    passwordHash: await hashPassword(password),
    createdAt: new Date(),
  });

  io.close();
  await closeDb();
  console.log(`Created user "${username}". You can now sign in with the username or email.`);
}

main().catch(async (err) => {
  console.error(err);
  await closeDb();
  process.exit(1);
});
