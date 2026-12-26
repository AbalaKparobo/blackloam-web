// pnpm report:pdf 001
// Prints the report page to an A4 PDF. Published reports go to public/reports; drafts go to a
// git-ignored folder for review.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { dev } from "astro";
import { checkContent } from "./check-content.mjs";
import { openBrowser } from "./browser.mjs";
import { readFrontmatter } from "./frontmatter.mjs";
import { repoRoot, stop, webRoot } from "./paths.mjs";
import { hashPdf, hashReport, pdfFile, reportFile, saveRecord } from "./pdf-record.mjs";

const number = process.argv.slice(2).find((a) => a !== "--");
if (!/^\d{3}$/.test(number ?? "")) stop("Use it like this:\n  pnpm report:pdf 001");
const source = reportFile(webRoot, number);
if (!existsSync(source)) stop(`There's no report at ${relative(repoRoot, source)}.`);
const published = readFrontmatter(readFileSync(source, "utf8")).data.status === "published";
const target = published ? pdfFile(webRoot, number) : join(webRoot, ".review", `${number}.pdf`);
const hash = hashReport(source);

const problems = await checkContent(webRoot, { pdfs: false });
if (problems.length) stop(`Fix this first:\n\n${problems.map((p) => `  - ${p}`).join("\n")}`);

const SITE = "https://blackloam.org";
let server, browser, failure;
try {
  // The dev server is used because a build refuses a published report until its PDF exists.
  server = await dev({ root: webRoot, logLevel: "error", devToolbar: { enabled: false }, server: { port: 4391, host: "127.0.0.1" } });
  const local = `http://127.0.0.1:${server.address.port}`;
  browser = await openBrowser();
  const page = await browser.newPage();
  // Serve the local site under its real address, so links in the PDF point at blackloam.org.
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== SITE) return route.abort();
    await route.fulfill({ response: await route.fetch({ url: local + url.pathname + url.search }) });
  });
  const response = await page.goto(`${SITE}/reports/${number}`, { waitUntil: "load" });
  if (!response?.ok() || !(await page.getByText(`Report ${number}, `).first().isVisible()))
    throw new Error(`The page for Report ${number} didn't load. Run "pnpm check" and "pnpm dev" to see what's wrong with ${relative(repoRoot, source)}.`);
  if (published && (await page.locator("body").innerText()).includes("PLACE" + "HOLDER"))
    throw new Error('The page still shows a missing value, and it would end up in the public PDF. Run "pnpm placeholders" to find it, fill it in, then run this again.');
  await page.evaluate(() => document.fonts.ready);
  const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true, tagged: true });
  if (hashReport(source) !== hash) throw new Error("The report changed while it was being printed. Run this again.");
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, pdf);
  if (published) saveRecord(webRoot, number, { source: hash, pdf: hashPdf(target) });
} catch (error) {
  failure = error;
} finally {
  await browser?.close();
  await server?.stop();
}
if (failure) stop(failure.message);
console.log(`Saved ${relative(repoRoot, target)}`);
console.log(published ? "Look at it, then commit it together with apps/web/report-pdfs.json." : "This report is a draft, so the PDF is for review only. Git ignores it.");
process.exit(0);
