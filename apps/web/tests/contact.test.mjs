import assert from "node:assert/strict";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { checkChannels, emailLink, showNumber, socialLinks, whatsappLink, writeEnquiry } from "../src/lib/contact.ts";
import { openBrowser } from "../tools/browser.mjs";
import { checkAccessibility, checkLayout, openPage } from "./browser-checks.mjs";
import { readText } from "./dist.mjs";
import { contactFile, sandbox } from "./sandbox.mjs";
import { serve } from "./server.mjs";

const none = { whatsapp: null, phone: null, instagram: null, tiktok: null, x: null, youtube: null, facebook: null, linkedin: null };
// Test values only. They go into throwaway copies, never into content/contact.ts.
const all = { whatsapp: "2340000000001", phone: "2340000000002", instagram: "test_ig", tiktok: "test.tt", x: "test_x", youtube: "test-yt", facebook: "test.fb", linkedin: "test-li" };
const HARD = "50% off & #1 \"quoted\" it's + ₦ = ?\nSecond line";
const mailParts = (link) => Object.fromEntries(link.slice(link.indexOf("?") + 1).split("&").map((p) => p.split("=").map(decodeURIComponent)));

describe("lib/contact", () => {
  test("accepts empty and correct channels", () => {
    checkChannels(none);
    checkChannels(all);
  });
  test("refuses wrong numbers and handles, naming the file and channel", () => {
    for (const key of ["whatsapp", "phone"])
      for (const bad of ["08012345678", "+2348012345678", "234 801 234 5678", "123", ""]) assert.throws(() => checkChannels({ ...none, [key]: bad }), new RegExp(`contact\\.ts: ${key} must be digits`));
    for (const key of ["instagram", "tiktok", "x", "youtube", "facebook", "linkedin"])
      for (const bad of ["@test", "https://x.com/test", "x.com/test", "two words", ""]) assert.throws(() => checkChannels({ ...none, [key]: bad }), new RegExp(`contact\\.ts: ${key} must be the handle only`));
  });
  test("shows and links channels", () => {
    assert.deepEqual(socialLinks(none), []);
    assert.deepEqual(socialLinks(all).map((s) => [s.name, s.handle, s.href]), [
      ["Instagram", "@test_ig", "https://www.instagram.com/test_ig"],
      ["TikTok", "@test.tt", "https://www.tiktok.com/@test.tt"],
      ["YouTube", "@test-yt", "https://www.youtube.com/@test-yt"],
      ["X", "@test_x", "https://x.com/test_x"],
      ["Facebook", "test.fb", "https://www.facebook.com/test.fb"],
      ["LinkedIn", "test-li", "https://www.linkedin.com/company/test-li"],
    ]);
    assert.equal(showNumber("2340000000001"), "+234 000 000 0001");
    assert.equal(showNumber("447000000000"), "+447000000000");
  });
  test("special characters survive both links", () => {
    assert.equal(new URL(whatsappLink(all.whatsapp, HARD)).searchParams.get("text"), HARD);
    const mail = emailLink("a@example.invalid", HARD.split("\n")[0], HARD);
    assert.deepEqual(mailParts(mail), { subject: HARD.split("\n")[0], body: HARD.replace("\n", "\r\n") });
  });
  test("writes the enquiry, leaving out empty fields", () => {
    assert.deepEqual(writeEnquiry({ topic: "Something else", name: " Test ", message: " Hi \n", quantity: " ", place: "" }),
      { subject: "Something else: Test", body: "Hello Blackloam, my name is Test.\nAbout: Something else\n\nHi" });
    assert.match(writeEnquiry({ topic: "T", name: "N", message: "M", quantity: "5 kg", place: "Asaba" }).body, /Quantity: 5 kg\nDeliver to: Asaba\n\nM$/);
  });
});

/** A copy of the site built with these channels, served with the real _headers. */
async function siteWith(channels) {
  const box = sandbox();
  after(box.remove);
  await box.withFile("contact.ts", contactFile(channels), async () => {
    const { ok, output } = await box.build();
    assert.equal(ok, true, output);
  });
  const dist = join(box.web, "dist");
  const server = await serve(dist);
  after(server.close);
  return { box, dist, url: server.url };
}

/** Records where the form would go instead of going there, so no app opens on this computer. */
async function openForm(context, url) {
  let replaced = 0;
  await context.route("**/_astro/*.js", async (route) => {
    const response = await route.fetch();
    const code = (await response.text()).replace(/(?:window\.)?location\.href=/g, () => { replaced++; return "window.__went="; });
    await route.fulfill({ response, body: code });
  });
  const page = await context.newPage();
  await page.goto(`${url}/contact`);
  assert.equal(replaced, 1, "the test must catch the form's one exit");
  return page;
}
const went = (page) => page.evaluate(() => window.__went);

describe("contact page", { concurrency: true }, () => {
  let browser;
  before(async () => { browser = await openBrowser(); });
  after(() => browser?.close());

  for (const [name, channels] of [["no channels", none], ["every channel", all]])
    test(`${name}: links, layout, accessibility and console`, async () => {
      const { dist, url } = await siteWith(channels);
      const full = channels === all;
      for (const width of [320, 390, 768, 1280]) {
        const context = await browser.newContext({ viewport: { width, height: 844 } });
        const { page, problems } = await openPage(context, `${url}/contact`);
        await checkLayout(page, `/contact at ${width}`);
        await checkAccessibility(page, `/contact at ${width}`);
        assert.deepEqual(problems, []);
        await context.close();
      }
      const page = await browser.newPage();
      await page.goto(`${url}/contact`);
      assert.equal(await page.locator('header [aria-current="page"]').innerText(), "Contact");
      assert.deepEqual(await page.locator("aside dt").allInnerTexts(),
        full ? ["WhatsApp", "Email", "Phone", "Instagram", "TikTok", "YouTube", "X", "Facebook", "LinkedIn", "Farm"] : ["Email", "Farm"]);
      assert.deepEqual(await page.locator(".top .button").allInnerTexts(), full ? ["Chat on WhatsApp", "Email us", "Call us"] : ["Email us"]);
      assert.deepEqual(await page.locator("form button").allInnerTexts(), full ? ["Continue on WhatsApp", "Continue by email"] : ["Continue by email"]);
      for (const link of await page.locator("main a").all()) assert.match(await link.getAttribute("href"), /^(mailto:hello@blackloam\.org|https:\/\/|tel:\+2340000000002$)/);
      const social = socialLinks(channels).map((s) => s.href);
      assert.deepEqual(await page.locator('footer a[rel~="me"]').evaluateAll((a) => a.map((x) => x.href)), social);
      const html = readText(dist, "contact.html");
      if (full) assert.ok(html.includes('href="https://wa.me/2340000000001?text='));
      else assert.doesNotMatch(html, /whatsapp|wa\.me|tel:|social media|href=""|null/i);
      assert.match(html, /<link rel="canonical" href="https:\/\/blackloam\.org\/contact"/);
      await page.close();
    });

  test("the form checks, hides fields and writes the message", async () => {
    const { url } = await siteWith(all);
    const context = await browser.newContext();
    const page = await openForm(context, url);
    const whatsapp = page.getByRole("button", { name: "Continue on WhatsApp" });
    const email = page.getByRole("button", { name: "Continue by email" });

    // Empty, only spaces, then one of the two missing.
    for (const [name, message] of [["", ""], ["  ", "  "], ["Test", " "], [" ", "Hello"]])
      for (const button of [whatsapp, email]) {
        await page.fill("[name=name]", name);
        await page.fill("[name=message]", message);
        await button.click();
        assert.equal(await went(page), undefined, `continued with "${name}" and "${message}"`);
      }

    await page.fill("[name=name]", "Test & Co");
    await page.fill("[name=message]", HARD);
    await page.fill("[name=quantity]", "10 kg");
    await page.fill("[name=place]", "Test town");
    const lines = `Hello Blackloam, my name is Test & Co.\nAbout: Buying from the farm\nQuantity: 10 kg\nDeliver to: Test town\n\n${HARD}`;
    await whatsapp.click();
    const chat = new URL(await went(page));
    assert.equal(chat.origin + chat.pathname, "https://wa.me/2340000000001");
    assert.equal(chat.searchParams.get("text"), lines);
    await email.click();
    const mail = await went(page);
    assert.ok(mail.startsWith("mailto:hello@blackloam.org?"));
    assert.deepEqual(mailParts(mail), { subject: "Buying from the farm: Test & Co", body: lines.replaceAll("\n", "\r\n") });

    for (const topic of ["Supplying the farm", "Working together", "Something else"]) {
      await page.getByLabel(topic).check();
      assert.equal(await page.locator("[name=quantity]").isVisible(), false, topic);
      assert.equal(await page.locator("[name=place]").isVisible(), false, topic);
      await email.click();
      assert.doesNotMatch(mailParts(await went(page)).body, /Quantity|Deliver to/);
    }
    await page.getByLabel("Buying from the farm").check();
    assert.equal(await page.locator("[name=quantity]").isVisible(), true);
    assert.equal(await page.locator("[name=place]").isVisible(), true);
    await context.close();
  });

  test("without JavaScript the form is hidden and the links are there", async () => {
    const { url } = await siteWith(all);
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${url}/contact`);
    assert.equal(await page.locator("form").isVisible(), false);
    for (const name of ["Chat on WhatsApp", "Email us", "Call us"]) assert.ok(await page.getByRole("link", { name }).isVisible());
    await context.close();
  });

  test("a wrong channel fails the build", async () => {
    const box = sandbox();
    after(box.remove);
    for (const [bad, message] of [[{ whatsapp: "08012345678" }, /contact\.ts: whatsapp must be digits with the country code/], [{ instagram: "@test" }, /contact\.ts: instagram must be the handle only, without @/]])
      await box.withFile("contact.ts", contactFile(bad), async () => {
        const { ok, output } = await box.build();
        assert.equal(ok, false);
        assert.match(output, message);
      });
  });
});
