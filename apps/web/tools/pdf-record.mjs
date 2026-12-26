// apps/web/report-pdfs.json remembers which version of a report each PDF was made from.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const recordFile = (webRoot) => join(webRoot, "report-pdfs.json");
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

export const reportFile = (webRoot, number) => join(webRoot, "src/content/reports", `${number}.md`);
export const pdfFile = (webRoot, number) => join(webRoot, "public/reports", `${number}.pdf`);
/** Line endings are ignored, so a Windows checkout gives the same hash. */
export const hashReport = (path) => sha256(readFileSync(path, "utf8").replaceAll("\r\n", "\n"));
export const hashPdf = (path) => sha256(readFileSync(path));

export function readRecord(webRoot) {
  const path = recordFile(webRoot);
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
}
export function saveRecord(webRoot, number, entry) {
  const all = { ...readRecord(webRoot), [number]: entry };
  const sorted = Object.fromEntries(Object.entries(all).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(recordFile(webRoot), JSON.stringify(sorted, null, 2) + "\n");
}
