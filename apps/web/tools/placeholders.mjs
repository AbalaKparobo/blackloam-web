import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const MARK = "PLACE" + "HOLDER"; // split so this file doesn't list itself
const skip = new Set(["node_modules", "dist", ".astro", ".turbo", ".review"]);

/** Every line in app source that still holds a missing value, as "file:line: text". */
export function findPlaceholders(repoRoot, folders = ["apps", "packages"]) {
  const hits = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (skip.has(name)) continue;
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(astro|ts|js|mjs|md|json|css|html|txt|svg)$/.test(name) || name === "_headers")
        readFileSync(path, "utf8").split("\n").forEach((line, i) => {
          if (line.includes(MARK)) hits.push(`${relative(repoRoot, path)}:${i + 1}: ${line.trim()}`);
        });
    }
  };
  folders.forEach((folder) => walk(join(repoRoot, folder)));
  return hits;
}
