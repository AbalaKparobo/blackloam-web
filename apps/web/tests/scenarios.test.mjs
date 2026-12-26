// Builds throwaway copies with extra content, to test what the starter content can't show yet.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, describe, test } from "node:test";
import sharp from "sharp";
import { openBrowser } from "../tools/browser.mjs";
import { lagosToday } from "../tools/days.mjs";
import { checkAccessibility, checkLayout, inBatches, openPage } from "./browser-checks.mjs";
import { listFiles, pagesOf, readText } from "./dist.mjs";
import { MISSING, publishReport, sandbox, swap } from "./sandbox.mjs";
import { serve } from "./server.mjs";

const edit = (box, path, change) => {
  const full = join(box.content, path);
  writeFileSync(full, change(readFileSync(full, "utf8")));
};

describe("scenarios", { concurrency: true }, () => {
  test("starter content: four entries, Day 3, no trace of draft Report 001, same in every time zone", async () => {
    const box = sandbox();
    after(box.remove);
    const starter = ["2026-11-22", "2026-12-20", "2026-12-23", "2026-12-26"];
    const dist = join(box.web, "dist");
    const builds = [];
    for (const TZ of ["Africa/Lagos", "UTC", "America/Los_Angeles"]) {
      const { ok, output } = await box.build({ TZ });
      assert.equal(ok, true, output);
      builds.push(Object.fromEntries(listFiles(dist).filter((f) => /\.(html|xml)$/.test(f)).map((f) => [f, readText(dist, f)])));
    }
    assert.deepEqual(builds[1], builds[0]);
    assert.deepEqual(builds[2], builds[0]);

    const site = builds[0];
    assert.deepEqual([...site["log.html"].matchAll(/<h3[^>]*><a href="\/log\/([\d-]+)"/g)].map((m) => m[1]), starter.toReversed());
    for (const page of ["index.html", "log.html"]) {
      assert.match(site[page], /Day 3\b/);
      assert.match(site[page], /26 December 2026/);
    }
    assert.match(site["log/2026-12-26.html"], /Day 3, /);
    assert.match(site["log/2026-12-23.html"], /Day 0, /);
    assert.doesNotMatch(site["log/2026-12-20.html"], /Day \d/);
    assert.equal(listFiles(dist).some((f) => /reports\/|001/.test(f)), false);
    for (const [name, html] of Object.entries(site)) assert.doesNotMatch(html, /We bury seeds|reports\/001/, name);
    assert.match(site["reports.html"], /Report 001 is being prepared\./);
    assert.match(site["reports.html"], /Paper 01, waiting for data/);
    assert.equal(existsSync(join(dist, "papers")), false);
  });

  test("a new entry becomes the newest everywhere with no code change", async () => {
    const box = sandbox({ realContent: true });
    after(box.remove);
    // In this copy only, it replaces any entry already written today.
    const date = lagosToday();
    writeFileSync(join(box.content, `log/${date}.md`), `---\ndate: "${date}"\ntitle: A brand new test entry\nstatus: published\nunit: habanero-1\n---\nTest words.\n`);
    const { ok, output } = await box.build();
    assert.equal(ok, true, output);
    const dist = join(box.web, "dist");
    const shown = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));
    assert.match(readText(dist, "index.html"), new RegExp(`Updated ${shown}`));
    assert.match(/<h3[^>]*>.*?<\/h3>/s.exec(readText(dist, "log.html"))[0], /A brand new test entry/);
    assert.match(/<item>.*?<\/item>/s.exec(readText(dist, "feed.xml"))[0], /A brand new test entry/);
  });

  test("published report, paper, photo, counts, corrections and no open problems", async () => {
    const box = sandbox({ install: true });
    after(box.remove);
    mkdirSync(join(box.content, "log/photos"), { recursive: true });
    await sharp({ create: { width: 1600, height: 1200, channels: 3, background: "#3f8f3a" } }).jpeg().toFile(join(box.content, "log/photos/2026-12-26.jpg"));
    edit(box, "log/2026-12-26.md", swap("status: published\n", `status: published
photo: { src: ./photos/2026-12-26.jpg, alt: A plain green test photo, facesCleared: true }
counts:
  - { variety: Super Habanero F1, sown: 100, emerged: 80, lost: 5, healthy: 75 }
  - { variety: Mawenzili RZ F1, emerged: 70 }
`));
    edit(box, "farm.json", (t) => t.replaceAll(/("since": "[\d-]+")/g, '$1, "fixedOn": "2026-12-26"'));
    edit(box, "papers/01.md", (t) => swap("status: waiting", 'status: published\npublishedOn: "2026-12-26"')(t) + "\n## Method\n\nTest words.\n\n| Tray | Came up |\n|---|---|\n| 1 | 40 |\n");
    edit(box, "reports/001.md", (t) => publishReport(t).replace("corrections: []", 'corrections:\n  - { date: "2026-12-26", what: Layer pen spending, was: "₦900", now: "₦1,000", why: We missed a receipt }'));

    const refused = await box.tool("report-pdf", "001");
    assert.equal(refused.ok, false, "the address is still missing, so no public PDF");
    assert.match(refused.output, /missing value/);
    edit(box, "site.ts", (t) => t.replace(MISSING, "1 Test Street"));
    const printed = await box.tool("report-pdf", "001");
    assert.equal(printed.ok, true, printed.output);
    const pdf = readFileSync(join(box.web, "public/reports/001.pdf"));
    assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
    assert.equal(pdf.includes("127.0.0.1"), false);

    const built = await box.build({ CF_PAGES: "1", CF_PAGES_BRANCH: "main" });
    assert.equal(built.ok, true, built.output);

    const dist = join(box.web, "dist");
    assert.match(readText(dist, "log.html"), /href="\/reports\/001"[^>]*>Read Report 001/);
    assert.doesNotMatch(readText(dist, "log.html"), /What we still owe you/);
    assert.doesNotMatch(readText(dist, "reports.html"), /being prepared/);
    for (const path of ["/reports/001", "/papers/01", "/log/2026-12-26"])
      for (const file of ["feed.xml", "sitemap-0.xml"]) assert.ok(readText(dist, file).includes(`https://blackloam.org${path}<`), `${path} in ${file}`);
    const report = readText(dist, "reports/001.html");
    for (const words of ["₦900", "₦1,000", "We missed a receipt", 'href="/reports/001.pdf"']) assert.ok(report.includes(words), words);
    const share = /property="og:image" content="https:\/\/blackloam\.org\/([^"]+)"/.exec(readText(dist, "log/2026-12-26.html"))[1];
    const meta = await sharp(join(dist, share)).metadata();
    assert.deepEqual([meta.width, meta.height, meta.exif], [1200, 630, undefined]);

    const [server, browser] = await Promise.all([serve(dist), openBrowser()]);
    try {
      const jobs = pagesOf(dist).filter((p) => /^\/(log|reports|papers)/.test(p)).flatMap((path) => [390, 1280].map((width) => ({ path, width })));
      await inBatches(jobs, 3, async ({ path, width }) => {
        const context = await browser.newContext({ viewport: { width, height: 844 } });
        const { page, problems } = await openPage(context, server.url + path);
        await checkLayout(page, `${path} at ${width}`);
        await checkAccessibility(page, `${path} at ${width}`);
        assert.deepEqual(problems, [], path);
        for (const image of await page.locator("main img").all())
          assert.ok((await image.getAttribute("width")) && (await image.getAttribute("height")) && (await image.getAttribute("alt")), `image on ${path}`);
        await context.close();
      });
    } finally {
      await browser.close();
      await server.close();
    }

    // Editing the published report makes its PDF out of date.
    edit(box, "reports/001.md", (t) => t.replace("We missed a receipt", "We missed two receipts"));
    const stale = await box.build();
    assert.equal(stale.ok, false);
    assert.match(stale.output, /reports\/001\.md: Changed since its PDF was made\. Run: pnpm report:pdf 001/);
  });
});
