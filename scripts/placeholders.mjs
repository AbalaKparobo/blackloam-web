// Lists every value still marked PLACEHOLDER in app source. Exits 1 if any remain.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const skip = new Set(["node_modules", "dist", ".astro", ".turbo"]);
const hits = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(astro|ts|js|mjs|md|json)$/.test(name))
      readFileSync(p, "utf8").split("\n").forEach((line, i) => {
        if (line.includes("PLACEHOLDER")) hits.push(`${p}:${i + 1}: ${line.trim()}`);
      });
  }
}
["apps", "packages"].forEach(walk);
if (hits.length) {
  console.log(`${hits.length} placeholder line(s) left:\n` + hits.join("\n"));
  process.exit(1);
}
console.log("No placeholders left.");
