import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const webRoot = fileURLToPath(new URL("..", import.meta.url));
export const repoRoot = resolve(webRoot, "../..");
/** pnpm runs scripts from the repo root; this is where the person actually typed the command. */
export const typedFrom = process.env.INIT_CWD ?? process.cwd();

/** Prints a plain message and stops, without a stack trace. */
export function stop(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}
