import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import sharp from "sharp";
import { sandbox, swap } from "./sandbox.mjs";

let box, outside;
before(() => {
  box = sandbox();
  outside = mkdtempSync(join(tmpdir(), "blackloam-photos-"));
});
after(() => {
  box?.remove();
  rmSync(outside, { recursive: true, force: true });
});

describe("log:new", () => {
  test("creates a draft and refuses to overwrite it", async () => {
    const path = join(box.content, "log/2026-12-25.md");
    const made = await box.tool("log-new", "2026-12-25", 'Quotes " and: colons');
    assert.equal(made.ok, true, made.output);
    const text = readFileSync(path, "utf8");
    assert.match(text, /status: draft/);
    assert.equal((await box.build()).ok, true, "a fresh draft must not break the build");
    assert.equal(existsSync(join(box.web, "dist/log/2026-12-25.html")), false);
    const again = await box.tool("log-new", "2026-12-25", "Another title");
    assert.equal(again.ok, false);
    assert.match(again.output, /already exists/);
    assert.equal(readFileSync(path, "utf8"), text);
    rmSync(path);
  });
  test("refuses a date that isn't real", async () => {
    assert.equal((await box.tool("log-new", "2026-02-30", "A fine title")).ok, false);
  });
});

describe("photo:add", () => {
  test("turns, shrinks and cleans a photo with GPS data", async () => {
    const original = join(outside, "gps.jpg");
    await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#080" } })
      .withExif({ IFD0: { Make: "TestCamera" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "6/1 12/1 0/1" } })
      .withMetadata({ orientation: 6 }).jpeg().toFile(original);
    const input = await sharp(original).metadata();
    assert.ok(input.exif && input.orientation === 6, "the test photo must start with EXIF data");

    const { ok, output } = await box.tool("photo-add", original, "2026-12-26");
    assert.equal(ok, true, output);
    assert.match(output, /facesCleared: false/);
    const saved = join(box.content, "log/photos/2026-12-26.jpg");
    const meta = await sharp(saved).metadata();
    assert.deepEqual([meta.width, meta.height, meta.format], [1333, 2000, "jpeg"]);
    for (const kind of ["exif", "xmp", "iptc", "icc", "orientation"]) assert.equal(meta[kind], undefined, kind);
    assert.equal(readFileSync(saved).includes("TestCamera"), false);

    assert.equal((await box.tool("photo-add", original, "2026-12-26")).ok, false, "must not overwrite");

    // A draft's photo must not reach the built site either.
    await box.withFile("log/2026-12-26.md",
      swap("status: published\n", "status: draft\nphoto: { src: ./photos/2026-12-26.jpg, alt: A test photo, facesCleared: true }\n"),
      async () => {
        const built = await box.build();
        assert.equal(built.ok, true, built.output);
        assert.equal(execFileSync("find", [join(box.web, "dist"), "-name", "*2026-12-26*"], { encoding: "utf8" }), "");
      });
    rmSync(saved);
  });
  test("refuses an original that's inside the repo", async () => {
    const inside = join(box.root, "photo.jpg");
    writeFileSync(inside, "x");
    const { ok, output } = await box.tool("photo-add", inside, "2026-12-26");
    rmSync(inside);
    assert.equal(ok, false);
    assert.match(output, /inside this repo/);
  });
  test("explains a file it can't read", async () => {
    const bad = join(outside, "bad.heic");
    writeFileSync(bad, "not a photo");
    const { ok, output } = await box.tool("photo-add", bad, "2026-12-26");
    assert.equal(ok, false);
    assert.match(output, /JPEG/);
  });
});
