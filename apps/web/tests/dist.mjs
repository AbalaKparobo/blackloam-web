import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

/** Every file in a built site, as paths like "log/2026-12-26.html". */
export const listFiles = (dist) =>
  readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => relative(dist, join(f.parentPath, f.name))).sort();
/** Addresses of every page. */
export const pagesOf = (dist) => listFiles(dist).filter((f) => f.endsWith(".html")).map((f) => (f === "index.html" ? "/" : `/${f.slice(0, -5)}`));
export const readText = (dist, file) => readFileSync(join(dist, file), "utf8");

// The "never put these on the site" list, as far as words can catch it. Names of staff, buyers and
// former partners can't be listed here, because this repo shouldn't hold them either.
export const forbidden = [
  /1\s*billion/i, /₦\s*1\s*bn/i, /1,000,000,000/, /aggregat/i, /fundrais/i, /investor/i, /\bseries a\b/i, /pitch deck/i, /\bsalar(y|ies)\b/i, /\bwages?\b/i,
  /account (number|no)/i, /\bloans?\b/i, /\blender/i, /former partner/i, /co-?founder/i, /maps\.(google|app)/i, /goo\.gl/i, /\b\d{1,2}\.\d{4,}\s*,\s*\d{1,2}\.\d{4,}\b/, /\+?234\s?\d{3}/,
];
