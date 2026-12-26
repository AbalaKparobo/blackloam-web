// pnpm check:published
// A report that's already public can only change with a new correction. Compares with origin/main.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readFrontmatter } from "./frontmatter.mjs";
import { stop } from "./paths.mjs";

const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const FOLDER = "apps/web/src/content/reports";
const unix = (text) => text.replaceAll("\r\n", "\n");

/** Problems with published reports in the repo at `root`, or null when there's no origin/main. */
export function checkPublished(root) {
  try {
    git(root, "rev-parse", "--verify", "--quiet", "origin/main^{commit}");
  } catch {
    return null;
  }
  const problems = [];
  const names = git(root, "ls-tree", "--name-only", "origin/main", `${FOLDER}/`).split("\n").filter((n) => n.endsWith(".md"));
  for (const name of names) {
    const before = unix(git(root, "show", `origin/main:${name}`));
    const old = readFrontmatter(before).data;
    if (old.status !== "published") continue;
    const path = join(root, name);
    if (!existsSync(path)) {
      problems.push(`${name}: This report is public and was deleted. Put it back with: git checkout origin/main -- ${name}`);
      continue;
    }
    const after = unix(readFileSync(path, "utf8"));
    if (after === before) continue;
    let now;
    try {
      now = readFrontmatter(after).data;
    } catch (error) {
      problems.push(`${name}: Can't read the fields at the top. ${error.message}`);
      continue;
    }
    if (now.status !== "published") problems.push(`${name}: This report is public, so it can't go back to draft. Set status to published.`);
    const list = (corrections) => (Array.isArray(corrections) ? corrections : []).map((c) => JSON.stringify(c));
    const was = list(old.corrections);
    const is = list(now.corrections);
    const kept = was.every((c) => is.includes(c));
    if (!kept) problems.push(`${name}: An earlier correction was changed or removed. Put it back, and add a new one instead.`);
    else if (is.length <= was.length)
      problems.push(`${name}: This report is public and was changed without a correction. Add one under corrections: with date, what, was, now and why.`);
  }
  return problems;
}

if (process.argv[1] && import.meta.filename === process.argv[1]) {
  let root;
  try {
    root = git(process.cwd(), "rev-parse", "--show-toplevel").trim();
  } catch {
    stop("This isn't a git repo, so published reports can't be compared.");
  }
  const problems = checkPublished(root);
  if (problems === null) console.log("Skipped: there's no origin/main here to compare published reports with.");
  else if (problems.length) stop(`${problems.length} problem(s) with published reports:\n\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  else console.log("Published reports match origin/main, or their changes have corrections.");
}
