import { getCollection, getEntry } from "astro:content";

/** Published log entries, newest first. Drafts show only in `pnpm dev`. */
export async function logEntries() {
  const entries = await getCollection("log", (e) => import.meta.env.DEV || e.data.status === "published");
  return entries.sort((a, b) => b.data.date.localeCompare(a.data.date));
}

/** The newest published entry sets the day number and "last updated" everywhere. */
export async function latestEntry() {
  const newest = (await logEntries()).find((e) => e.data.status === "published");
  if (!newest) throw new Error("No published log entry in src/content/log. Publish at least one.");
  return newest;
}

export async function farmState() {
  const farm = await getEntry("farm", "blackloam");
  if (!farm) throw new Error("src/content/farm.json is missing its 'blackloam' entry.");
  return farm.data;
}
