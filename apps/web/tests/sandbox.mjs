// A throwaway copy of the repo, so tests can break content without touching the real files.
import { execFile, execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { mkdirSync } from "node:fs";
import { repoRoot } from "../tools/paths.mjs";

export function sandbox() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "blackloam-test-")));
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: repoRoot, encoding: "utf8" }).split("\0").filter(Boolean);
  for (const file of files) {
    if (file.startsWith("docs/")) continue;
    try {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      cpSync(join(repoRoot, file), join(root, file));
    } catch (error) {
      if (error.code !== "ENOENT") throw error; // deleted but not yet committed
    }
  }
  execFileSync("pnpm", ["install", "--frozen-lockfile", "--prefer-offline", "--silent"], { cwd: root, stdio: "ignore" });
  const web = join(root, "apps/web");
  const content = join(web, "src/content");
  const run = (command, args, env = {}, cwd = web) =>
    new Promise((done) => {
      const clean = { ...process.env, NO_COLOR: "1", ASTRO_TELEMETRY_DISABLED: "1" };
      for (const key of ["CF_PAGES", "CF_PAGES_BRANCH", "INIT_CWD", "NODE_TEST_CONTEXT", "FORCE_COLOR"]) delete clean[key];
      execFile(command, args, { cwd, env: { ...clean, ...env }, encoding: "utf8", maxBuffer: 1e8 }, (error, stdout, stderr) =>
        done({ ok: !error, output: stdout + stderr }));
    });
  return {
    root, web, content, run,
    build: (env) => run("pnpm", ["exec", "astro", "build"], env),
    tool: (name, ...args) => run("node", [join(web, "tools", `${name}.mjs`), ...args], {}, root),
    /** Changes one file, runs the callback, then puts the file back. */
    async withFile(path, text, callback) {
      const full = join(content, path);
      let before;
      try { before = readFileSync(full, "utf8"); } catch { /* new file */ }
      writeFileSync(full, typeof text === "function" ? text(before) : text);
      try { return await callback(); } finally {
        if (before === undefined) rmSync(full); else writeFileSync(full, before);
      }
    },
    remove: () => rmSync(root, { recursive: true, force: true }),
  };
}

/** Replaces text and fails if it wasn't there, so a test can't pass by changing nothing. */
export const swap = (from, to) => (text) => {
  if (!text.includes(from)) throw new Error(`Test setup: "${from}" not found`);
  return text.replace(from, to);
};

/** Report 001 with invented amounts. Only ever used in a throwaway copy. */
export const publishReport = (text) =>
  swap("status: draft", 'status: published\npublishedOn: "2026-12-26"')(text)
    .replaceAll("amount: null", "amount: 1000").replace("owed: null", "owed: 0").replace('asOf: "2026-12-31"', 'asOf: "2026-12-26"');
