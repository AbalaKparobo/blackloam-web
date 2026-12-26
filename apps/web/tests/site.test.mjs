// Checks the site in dist/, exactly as it would be deployed. Run `pnpm build` first.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { openBrowser } from "../tools/browser.mjs";
import { channels } from "../src/content/contact.ts";
import { socialLinks } from "../src/lib/contact.ts";
import { webRoot } from "../tools/paths.mjs";
import { checkAccessibility, checkLayout, inBatches, openPage } from "./browser-checks.mjs";
import { forbidden, listFiles, pagesOf, readText } from "./dist.mjs";
import { serve } from "./server.mjs";

const dist = join(webRoot, "dist");
assert.ok(existsSync(join(dist, "index.html")), "There's no built site. Run: pnpm build");
const pages = pagesOf(dist);
const { whatsapp, phone } = channels;
/** Links that may leave the site: email, and the channels in contact.ts. */
const allowed = [/^mailto:/, ...(phone ? [new RegExp(`^tel:\\+${phone}$`)] : []), ...(whatsapp ? [new RegExp(`^https://wa\\.me/${whatsapp}\\?`)] : [])];
const socials = socialLinks(channels).map((s) => s.href);

describe("files", () => {
  const text = listFiles(dist).filter((f) => /\.(html|xml|txt|js|css|svg)$|^_headers$/.test(f));
  test("nothing from the never-publish list", () => {
    // The public numbers in contact.ts are the only phone numbers allowed.
    const publicNumbers = [whatsapp, phone].filter(Boolean).flatMap((n) => [n, n.replace(/^234(\d{3})(\d{3})(\d{4})$/, "234 $1 $2 $3")]);
    for (const file of text) {
      const words = publicNumbers.reduce((t, n) => t.replaceAll(n, ""), readText(dist, file));
      for (const pattern of forbidden) assert.doesNotMatch(words, pattern, file);
      assert.doesNotMatch(words, /buy from us/i, file);
    }
  });
  test("every page has its own title and description, one h1, and a sitemap entry", () => {
    const seen = new Set();
    const sitemap = readText(dist, "sitemap-0.xml");
    for (const page of pages) {
      const html = readText(dist, page === "/" ? "index.html" : `${page.slice(1)}.html`);
      const title = /<title>(.*?)<\/title>/.exec(html)?.[1];
      assert.ok(title && !seen.has(title), `title of ${page}`);
      seen.add(title);
      assert.equal(html.match(/<h1[ >]/g)?.length, 1, `h1 on ${page}`);
      assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/, `inline script on ${page}`);
      if (page !== "/404") assert.ok(sitemap.includes(`<loc>https://blackloam.org${page}</loc>`), `${page} in the sitemap`);
    }
  });
  test("no broken internal links", () => {
    for (const page of pages) {
      const html = readText(dist, page === "/" ? "index.html" : `${page.slice(1)}.html`);
      for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
        const url = new URL(link, `https://blackloam.org${page}`);
        if (url.origin !== "https://blackloam.org") { assert.ok(socials.includes(link) || allowed.some((a) => a.test(link)), `${link} on ${page}`); continue; }
        const target = url.pathname === "/" ? "/index.html" : url.pathname;
        assert.ok(existsSync(join(dist, target.slice(1))) && target !== "/log" || existsSync(join(dist, `${target.slice(1)}.html`)), `${link} on ${page}`);
        if (url.hash) assert.ok(html.includes(`id="${url.hash.slice(1)}"`), `${link} on ${page}`);
      }
    }
  });
});

describe("in a browser", () => {
  let server, browser;
  before(async () => { [server, browser] = await Promise.all([serve(dist), openBrowser()]); });
  after(async () => { await browser?.close(); await server?.close(); });

  test("layout, accessibility and console on every page at 390, 768 and 1280 px", async () => {
    const jobs = pages.flatMap((path) => [390, 768, 1280].map((width) => ({ path, width })));
    await inBatches(jobs, 4, async ({ path, width }) => {
      const context = await browser.newContext({ viewport: { width, height: 844 } });
      const { page, problems, response } = await openPage(context, server.url + path);
      assert.ok(response.headers()["content-security-policy"].includes("script-src 'self'"));
      await checkLayout(page, `${path} at ${width}`);
      await checkAccessibility(page, `${path} at ${width}`);
      assert.deepEqual(problems, [], `${path} at ${width}`);
      await context.close();
    });
  });

  test("no hero text on the plant at any width", async () => {
    const page = await browser.newPage();
    await page.goto(server.url);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 390, 600, 768, 959, 960, 961, 1000, 1024, 1100, 1280, 1366, 1440, 1600, 1920, 2200, 2560, 3440, 3840]) {
      await page.setViewportSize({ width, height: 900 });
      const hits = await page.evaluate(() => {
        const plant = [...document.querySelectorAll(".field > use, .field > path[stroke]")].map((el) => el.getBoundingClientRect());
        const hero = document.querySelector(".hero").getBoundingClientRect();
        const out = [];
        const walker = document.createTreeWalker(document.querySelector(".over"), NodeFilter.SHOW_TEXT);
        for (let node; (node = walker.nextNode()); ) {
          if (!node.data.trim() || node.parentElement.closest("style")) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const t of range.getClientRects())
            for (const p of plant)
              if (Math.max(p.top, hero.top) < t.bottom && Math.min(p.bottom, hero.bottom) > t.top && p.left < t.right && p.right > t.left) out.push(node.data.trim());
        }
        return [...new Set(out)];
      });
      assert.deepEqual(hits, [], `at ${width}px`);
    }
    await page.close();
  });

  test("quiet farm notice: hidden on day 3, visible on day 4, and hidden without JavaScript", async () => {
    const newest = /data-last-entry="([^"]+)"/.exec(readText(dist, "log.html"))[1];
    const lagosNoon = (days) => new Date(Date.parse(`${newest}T11:00:00Z`) + days * 86_400_000);
    for (const timezoneId of ["Africa/Lagos", "UTC", "America/Los_Angeles"])
      for (const [days, visible] of [[0, false], [3, false], [4, true]]) {
        const context = await browser.newContext({ timezoneId });
        const page = await context.newPage();
        await page.clock.setFixedTime(lagosNoon(days));
        await page.goto(`${server.url}/log`);
        assert.equal(await page.getByText("No farm report since").isVisible(), visible, `day ${days} in ${timezoneId}`);
        await context.close();
      }
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${server.url}/log`);
    assert.equal(await page.getByText("No farm report since").isVisible(), false);
    await context.close();
  });
});
