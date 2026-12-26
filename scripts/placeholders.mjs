// Lists every value still marked as missing in app source. Exits 1 if any remain.
import { fileURLToPath } from "node:url";
import { findPlaceholders } from "../apps/web/tools/placeholders.mjs";

const hits = findPlaceholders(fileURLToPath(new URL("..", import.meta.url)));
if (hits.length) {
  console.log(`${hits.length} placeholder line(s) left:\n` + hits.join("\n"));
  process.exit(1);
}
console.log("No placeholders left.");
