// Checks that content.config.ts can't do, because they look across files.
// Each problem names the file and says how to fix it.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, extname, join, relative } from "node:path";
import sharp from "sharp";
import { isRealDay, lagosToday } from "./days.mjs";
import { readFrontmatter } from "./frontmatter.mjs";
import { hashPdf, hashReport, pdfFile, readRecord } from "./pdf-record.mjs";

const files = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true, recursive: true }).filter((f) => f.isFile() && f.name !== ".DS_Store").map((f) => join(f.parentPath, f.name)).sort()
    : [];

export async function checkContent(webRoot, { today = lagosToday(), pdfs = true } = {}) {
  const problems = [];
  const content = join(webRoot, "src/content");
  const add = (path, message) => problems.push(`${relative(webRoot, path)}: ${message}`);
  const notFuture = (path, field, day) => {
    if (isRealDay(day) && day > today)
      add(path, `${field} is ${day}, which is in the future (today is ${today} in Lagos). Fix the date, or keep it as a draft until then.`);
  };

  /** Reads one collection, checking that each file is named after its key field. */
  function collection(folder, key) {
    const seen = new Map();
    const items = [];
    for (const path of files(join(content, folder))) {
      if (folder === "log" && relative(content, path).startsWith(join("log", "photos"))) continue;
      if (extname(path) !== ".md" || relative(join(content, folder), path) !== basename(path)) {
        add(path, `Only .md files directly inside content/${folder} are published. Move, rename or delete this file.`);
        continue;
      }
      let parsed;
      try {
        parsed = readFrontmatter(readFileSync(path, "utf8"));
      } catch (error) {
        add(path, `Can't read the fields at the top. ${error.message}`);
        continue;
      }
      const value = parsed.data[key];
      const name = basename(path, ".md");
      if (value !== undefined && String(value) !== name)
        add(path, `The file name and the ${key} don't match. Rename the file to ${value}.md, or change ${key} to "${name}".`);
      if (value !== undefined && seen.has(String(value)))
        add(path, `Has the same ${key} (${value}) as ${relative(webRoot, seen.get(String(value)))}. Change or delete one of them.`);
      else seen.set(String(value), path);
      items.push({ path, ...parsed });
    }
    return items;
  }

  const log = collection("log", "date");
  const publishedLog = log.filter((e) => e.data.status === "published");
  for (const { path, data, body } of publishedLog) {
    notFuture(path, "date", data.date);
    if (!body) add(path, "A published entry has no words. Write what happened under the second --- line, or set status to draft.");
  }

  const reports = collection("reports", "number");
  const months = new Map();
  const record = readRecord(webRoot);
  const publishedReports = new Set();
  for (const { path, data } of reports) {
    const { number, month } = data;
    if (month && months.has(month)) add(path, `Covers the same month (${month}) as ${relative(webRoot, months.get(month))}. Change the month of one of them.`);
    else months.set(month, path);
    if (data.status !== "published") continue;
    publishedReports.add(`${number}.pdf`);
    notFuture(path, "publishedOn", data.publishedOn);
    notFuture(path, "money.asOf", data.money?.asOf);
    for (const c of Array.isArray(data.corrections) ? data.corrections : []) notFuture(path, "A correction date", c?.date);
    const { spent, owed, earned } = data.money ?? {};
    const blank = [...(Array.isArray(spent) ? spent : []).map((l) => [l?.label, l?.amount]), ["owed", owed], ["earned", earned]].filter(([, a]) => a === null);
    if (blank.length) {
      add(path, `A published report can't have a blank amount. Fill in: ${blank.map(([label]) => label).join("; ")}. Or set status to draft.`);
      continue;
    }
    if (!pdfs) continue;
    const pdf = pdfFile(webRoot, number);
    const fix = `Run: pnpm report:pdf ${number}`;
    if (!existsSync(pdf)) add(path, `Published, but it has no PDF. ${fix}`);
    else if (record[number]?.source !== hashReport(path)) add(path, `Changed since its PDF was made. ${fix}`);
    else if (record[number]?.pdf !== hashPdf(pdf)) add(pdf, `Isn't the PDF that report:pdf made. ${fix}`);
  }
  for (const path of files(join(webRoot, "public/reports")))
    if (pdfs && !publishedReports.has(basename(path))) add(path, "Would be public, but no published report owns it. Delete this file.");

  for (const { path, data } of collection("papers", "number"))
    if (data.status === "published") notFuture(path, "publishedOn", data.publishedOn);

  const farmPath = join(content, "farm.json");
  try {
    const farm = JSON.parse(readFileSync(farmPath, "utf8")).blackloam ?? {};
    notFuture(farmPath, "updated", farm.updated);
    notFuture(farmPath, "unit.startDate", farm.unit?.startDate);
    for (const p of Array.isArray(farm.openProblems) ? farm.openProblems : []) {
      notFuture(farmPath, `openProblems "${p?.id}" since`, p?.since);
      notFuture(farmPath, `openProblems "${p?.id}" fixedOn`, p?.fixedOn);
    }
    const newest = publishedLog.map((e) => String(e.data.date)).sort().at(-1);
    if (newest && isRealDay(farm.unit?.startDate) && newest < farm.unit.startDate)
      add(farmPath, `unit.startDate (${farm.unit.startDate}) is after the newest published entry (${newest}), so the day number would be below zero. Publish an entry for the new unit first.`);
  } catch (error) {
    add(farmPath, `Isn't valid JSON. ${error.message}`);
  }

  for (const path of [...files(content), ...files(join(webRoot, "public"))]) {
    const isContent = path.startsWith(content);
    const type = extname(path).toLowerCase();
    if ([".md", ".json", ".ts"].includes(type)) continue;
    if (![".jpg", ".jpeg", ".png", ".webp", ".avif", ".tif", ".tiff", ".gif", ".heic", ".heif"].includes(type)) {
      if (isContent) add(path, "Isn't a content file or a photo. Delete it.");
      continue;
    }
    const fix = "Delete it and add the photo again with: pnpm photo:add <photo> <date>";
    try {
      const m = await sharp(path).metadata();
      const found = ["exif", "xmp", "iptc"].filter((kind) => m[kind]);
      if (found.length) add(path, `Still has hidden data (${found.join(", ").toUpperCase()}), which can include where it was taken. ${fix}`);
    } catch {
      add(path, `Can't be read as a photo, so it can't be checked for location data. ${fix}`);
    }
  }
  return problems;
}
