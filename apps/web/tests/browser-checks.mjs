// The page checks every page must pass, whatever content it holds.
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";

/** Opens a page and fails on console errors, blocked scripts, page errors and outside requests. */
export async function openPage(context, url) {
  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(String(e)));
  page.on("request", (r) => { if (!r.url().startsWith(new URL(url).origin) && !r.url().startsWith("data:")) problems.push(`Outside request: ${r.url()}`); });
  const response = await page.goto(url, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  return { page, problems, response };
}

export async function checkLayout(page, label) {
  const found = await page.evaluate(() => {
    const out = [];
    const width = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > width) out.push(`scrolls sideways: ${document.documentElement.scrollWidth} > ${width}`);
    // Every table value must be on screen and not cut off by its container.
    for (const cell of document.querySelectorAll("tbody th, tbody td")) {
      const range = document.createRange();
      range.selectNodeContents(cell);
      for (const r of range.getClientRects()) if (r.left < 0 || r.right > width + 0.5) out.push(`cut off: ${cell.textContent.trim()}`);
      if (!cell.textContent.trim() || !cell.getClientRects().length) out.push("empty or hidden table cell");
    }
    // 44 px targets, except links inside a sentence.
    for (const link of document.querySelectorAll("a:not(.skip), button")) {
      const inline = getComputedStyle(link).display === "inline";
      const r = link.getBoundingClientRect();
      if (!inline && r.width && r.height < 43.5) out.push(`target too small (${Math.round(r.height)}px): ${link.textContent.trim()}`);
    }
    return out;
  });
  assert.deepEqual(found, [], label);
}

export async function checkAccessibility(page, label) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`), [], label);
}

/** Runs tasks a few at a time, so a small computer isn't swamped. */
export async function inBatches(items, size, task) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await task(queue.shift()); }));
}
