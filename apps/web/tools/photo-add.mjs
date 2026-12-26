// pnpm photo:add ~/Downloads/photo.jpg 2026-12-27
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import sharp from "sharp";
import { isRealDay } from "./days.mjs";
import { repoRoot, stop, typedFrom, webRoot } from "./paths.mjs";

const usage = "Use it like this:\n  pnpm photo:add ~/Downloads/photo.jpg 2026-12-27";
const [given, date] = process.argv.slice(2).filter((a) => a !== "--");
if (!given || !isRealDay(date)) stop(`Give a photo and a real date. ${usage}`);
const source = resolve(typedFrom, given.replace(/^~(?=\/)/, homedir()));
if (!existsSync(source)) stop(`There's no file at ${source}. ${usage}`);
const inside = relative(repoRoot, source);
if (!inside.startsWith("..")) stop(`${inside} is inside this repo, so the original could be committed with its location data. Move it out, for example to Downloads, and try again.`);

const folder = join(webRoot, "src/content/log/photos");
const target = join(folder, `${date}.jpg`);
if (existsSync(target)) stop(`${relative(repoRoot, target)} already exists. Nothing was changed. Delete it first if you want to replace it.`);

/** Upright, 2000 px at most, plain JPEG. sharp drops all metadata unless told to keep it. */
const clean = (input) =>
  sharp(input).autoOrient().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" }).toColourspace("srgb").jpeg({ quality: 82, mozjpeg: true }).toBuffer();

let jpeg;
try {
  jpeg = await clean(source);
} catch {
  if (process.platform !== "darwin")
    stop(`This computer can't read ${given}. If it's a HEIC photo from an iPhone, save it as JPEG first: on the phone, set Settings > Camera > Formats to "Most Compatible", or open the photo and export it as JPEG. Then run this again.`);
  const temp = mkdtempSync(join(tmpdir(), "blackloam-photo-"));
  try {
    const converted = join(temp, "photo.jpg");
    execFileSync("sips", ["-s", "format", "jpeg", source, "--out", converted], { stdio: "ignore" });
    jpeg = await clean(converted);
  } catch {
    jpeg = undefined;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  if (!jpeg) stop(`${given} can't be read as a photo. Open it in Preview, export it as JPEG, and try again.`);
}

const meta = await sharp(jpeg).metadata();
if (meta.exif || meta.xmp || meta.iptc || meta.icc) stop("The cleaned photo still has hidden data, so it wasn't saved. Please report this.");
mkdirSync(folder, { recursive: true });
writeFileSync(target, jpeg, { flag: "wx" });

console.log(`Saved ${relative(repoRoot, target)} (${meta.width} x ${meta.height}, location and camera data removed)

Paste these lines into apps/web/src/content/log/${date}.md, above the second --- line:

photo:
  src: ./photos/${date}.jpg
  alt: ""
  facesCleared: false

Then:
  1. Fill in alt: say what the photo shows, in a few words.
  2. Look at the photo. If it shows no faces, or everyone in it agreed, change facesCleared to true.
     The site won't build until you do.`);
