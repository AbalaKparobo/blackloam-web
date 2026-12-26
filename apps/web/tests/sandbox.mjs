// A throwaway copy of the repo, so tests can break content without touching the real files.
import { execFile, execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { repoRoot, webRoot } from "../tools/paths.mjs";

/** The marker for a missing value, split so `pnpm placeholders` doesn't list this file. */
export const MISSING = "PLACE" + "HOLDER_REGISTERED_ADDRESS";

/** The contact file with every channel empty except the ones given. */
export const contactFile = (given = {}) => {
  const empty = { whatsapp: null, phone: null, instagram: null, tiktok: null, x: null, youtube: null, facebook: null, linkedin: null };
  return `import type { Channels } from "../lib/contact";\nexport const channels: Channels = ${JSON.stringify({ ...empty, ...given })};\n`;
};

/** Links a workspace's packages to the ones already installed. Build caches stay separate. */
function linkPackages(root, workspace) {
  const from = join(repoRoot, workspace, "node_modules");
  const to = join(root, workspace, "node_modules");
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    if (name === "@blackloam") {
      mkdirSync(join(to, name));
      symlinkSync(join(root, "packages/brand"), join(to, name, "brand"));
    } else if (!name.startsWith(".") || name === ".bin") symlinkSync(realpathSync(join(from, name)), join(to, name));
  }
}

/** Uses the frozen starter content in tests/starter, so tests keep passing as the farm publishes.
 *  `realContent: true` keeps today's content.
 *  `install: true` runs a real install. The dev server needs it, because it won't serve fonts from outside the copy. */
export function sandbox({ install = false, realContent = false } = {}) {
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
  if (!install) ["apps/web", "packages/brand"].forEach((workspace) => linkPackages(root, workspace));
  else execFileSync("pnpm", ["install", "--frozen-lockfile", "--prefer-offline", "--silent"], { cwd: root, stdio: "ignore" });
  const web = join(root, "apps/web");
  const content = join(web, "src/content");
  if (!realContent) {
    for (const path of ["src/content/log", "src/content/reports", "src/content/papers", "public/reports", "report-pdfs.json"]) rmSync(join(web, path), { recursive: true, force: true });
    cpSync(join(webRoot, "tests/starter"), content, { recursive: true });
    writeFileSync(join(content, "contact.ts"), contactFile());
    const site = join(content, "site.ts");
    writeFileSync(site, readFileSync(site, "utf8").replace(/address: ".*"/, `address: "${MISSING}, Asaba"`));
  }
  const run = (command, args, env = {}, cwd = web) =>
    new Promise((done) => {
      const clean = { ...process.env, NO_COLOR: "1", ASTRO_TELEMETRY_DISABLED: "1" };
      for (const key of ["CF_PAGES", "CF_PAGES_BRANCH", "INIT_CWD", "NODE_TEST_CONTEXT", "FORCE_COLOR"]) delete clean[key];
      execFile(command, args, { cwd, env: { ...clean, ...env }, encoding: "utf8", maxBuffer: 1e8 }, (error, stdout, stderr) =>
        done({ ok: !error, output: stdout + stderr }));
    });
  return {
    root, web, content, run,
    build: (env) => run("node", [join(web, "node_modules/astro/bin/astro.mjs"), "build"], env),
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
