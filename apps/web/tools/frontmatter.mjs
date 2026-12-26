import { parse } from "yaml";

/** Splits a content file into its fields and its words. Throws if the top block can't be read. */
export function readFrontmatter(text) {
  const match = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n([\s\S]*))?$/.exec(text);
  if (!match) throw new Error("It must start with a block of fields between two lines of ---");
  const data = parse(match[1]);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("The block between the --- lines has no fields");
  return { data, body: (match[2] ?? "").trim() };
}
