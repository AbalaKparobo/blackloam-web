// pnpm log:new 2026-12-27 "Title"
import { readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { isRealDay } from "./days.mjs";
import { repoRoot, stop, webRoot } from "./paths.mjs";

const usage = 'Use it like this:\n  pnpm log:new 2026-12-27 "What happened, in a few words"';
const [date, ...words] = process.argv.slice(2).filter((a) => a !== "--");
const title = words.join(" ").trim();
if (!isRealDay(date)) stop(`"${date ?? ""}" isn't a real date. ${usage}`);
if (title.length < 5 || title.length > 90) stop(`The title must be 5 to 90 characters. ${usage}`);

const { unit } = JSON.parse(readFileSync(join(webRoot, "src/content/farm.json"), "utf8")).blackloam;
const path = join(webRoot, "src/content/log", `${date}.md`);
const text = `---
date: "${date}"
title: ${JSON.stringify(title)}
status: draft
# If this is about the ${unit.name.toLowerCase()}, remove the # below so the page shows the day number.
# unit: ${unit.id}
---
`;
try {
  writeFileSync(path, text, { flag: "wx" }); // wx: fail if the file exists
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  stop(`${relative(repoRoot, path)} already exists. Nothing was changed. Edit that file instead.`);
}
console.log(`Created ${relative(repoRoot, path)}

Next:
  1. Write what happened under the second --- line.
  2. See it with: pnpm dev, then open http://localhost:4321/log/${date}
  3. Change "status: draft" to "status: published".`);
