// Every kind of broken content must stop the build with a message that names the file.
import assert from "node:assert/strict";
import { writeFileSync, rmSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { after, describe, test } from "node:test";
import sharp from "sharp";
import { publishReport, sandbox, swap } from "./sandbox.mjs";

const LOG = "log/2026-12-26.md";
const entry = (date, extra = "") => `---\ndate: "${date}"\ntitle: A test entry\nstatus: published\n${extra}---\nWords.\n`;
const withField = (line) => swap("status: published\n", `status: published\n${line}\n`);

const cases = [
  ["bad date", LOG, swap('"2026-12-26"', '"2026-02-30"'), [/2026-12-26/, /Not a real date|don't match/]],
  ["bad date with a matching file name", "log/2026-02-30.md", entry("2026-02-30"), [/2026-02-30/, /Not a real date/]],
  ["date without quotes", "log/2026-12-25.md", entry("x").replace('"x"', "12/25/2026"), [/2026-12-25/, /don't match|YYYY-MM-DD/]],
  ["more emerged than sown", LOG, withField("counts: [{ variety: Test, sown: 10, emerged: 11 }]"), [/2026-12-26/, /emerged is more than sown/]],
  ["more healthy than emerged", LOG, withField("counts: [{ variety: Test, emerged: 10, lost: 3, healthy: 8 }]"), [/2026-12-26/, /healthy is more than emerged minus lost/]],
  ["unknown field", LOG, withField("buyer: Someone"), [/2026-12-26/, /buyer/, /[Uu]nrecognized/]],
  ["wrong file name", "log/2026-12-24.md", entry("2026-12-25"), [/log\/2026-12-24\.md/, /Rename the file to 2026-12-25\.md/]],
  ["wrong report file name", "reports/002.md", (t) => t ?? '---\nnumber: "003"\n---\n', [/reports\/002\.md/, /Rename the file to 003\.md/]],
  ["shared date", "log/2026-12-24.md", entry("2026-12-26"), [/Has the same date \(2026-12-26\)/]],
  ["shared report month", "reports/002.md", '---\nnumber: "002"\nmonth: "2026-12"\n---\n', [/reports\/002\.md/, /same month/]],
  ["future date", "log/2099-01-01.md", entry("2099-01-01"), [/log\/2099-01-01\.md/, /in the future/]],
  ["future publishedOn on a paper", "papers/01.md", swap("status: waiting", 'status: published\npublishedOn: "2099-01-01"'), [/papers\/01\.md/, /in the future/]],
  ["published entry with no words", LOG, (t) => t.replace(/---\n[^-]+$/, "---\n"), [/2026-12-26\.md/, /no words/]],
  ["published report with blank money", "reports/001.md", swap("status: draft", 'status: published\npublishedOn: "2026-12-26"'), [/reports\/001\.md/, /blank amount/, /Layer pen/]],
  ["published report with no PDF", "reports/001.md", publishReport, [/reports\/001\.md/, /no PDF/, /pnpm report:pdf 001/]],
  ["photo with facesCleared: false", LOG, withField('photo: { src: ./photos/test.jpg, alt: A test photo, facesCleared: false }'), [/2026-12-26/, /facesCleared/]],
];

describe("broken content fails the build", { concurrency: true }, () => {
  // Five copies share the cases, so builds run side by side without touching each other's files.
  for (const lane of [0, 1, 2, 3, 4])
    test(`copy ${lane + 1}`, async (t) => {
      const box = sandbox();
      after(box.remove);
      const photos = join(box.content, "log/photos");
      mkdirSync(photos, { recursive: true });
      const plain = sharp({ create: { width: 40, height: 30, channels: 3, background: "#080" } }).jpeg();
      writeFileSync(join(photos, "test.jpg"), await plain.clone().toBuffer());

      for (const [name, path, change, expected] of cases.filter((_, i) => i % 5 === lane))
        await t.test(name, () => box.withFile(path, change, async () => {
          const { ok, output } = await box.build();
          assert.equal(ok, false, "the build should have failed");
          for (const pattern of expected) assert.match(output, pattern);
        }));

      if (lane === 4) await t.test("photo with EXIF data", async () => {
        const bad = join(photos, "gps.jpg");
        writeFileSync(bad, await plain.clone().withExif({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "6/1 12/1 0/1" } }).toBuffer());
        const { ok, output } = await box.build();
        rmSync(bad);
        assert.equal(ok, false);
        assert.match(output, /photos\/gps\.jpg: Still has hidden data \(EXIF/);
      });
      if (lane === 3) await t.test("missing values stop only Cloudflare's main build", async () => {
        const main = await box.build({ CF_PAGES: "1", CF_PAGES_BRANCH: "main" });
        assert.equal(main.ok, false);
        assert.match(main.output, /site\.ts:\d+: address/);
        const preview = await box.build({ CF_PAGES: "1", CF_PAGES_BRANCH: "daylight-site" });
        assert.equal(preview.ok, true, preview.output);
      });
      if (lane === 2) await t.test("untouched content builds", async () => {
        const { ok, output } = await box.build();
        assert.equal(ok, true, output);
      });
    });
});
