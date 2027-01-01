/**
 * Image manifest + pre-optimized hero variants.
 *
 * 1. Scans public/images and writes lib/generated/images.json with width,
 *    height and a tiny blur placeholder for every image, so next/image gets
 *    exact dimensions and placeholder="blur" for images referenced by path.
 * 2. For the practice's own photos and the stock photos (public/images/client, /stock) it also
 *    writes static WebP variants to public/images/_opt/<name>-<width>.webp.
 *    Hero images are the LCP element, and serving a pre-built file (instead
 *    of optimizing on the first request for each size) keeps LCP low.
 *
 *   npm run images
 */
import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, extname, join, relative } from "node:path";
import sharp from "sharp";

const ROOT = new URL("..", import.meta.url).pathname;
const DIR = join(ROOT, "public/images");
const OPT = join(DIR, "_opt");
const WIDTHS = [480, 768, 1080, 1440];
const out: Record<string, { width: number; height: number; blurDataURL: string; opt?: number[] }> = {};
mkdirSync(OPT, { recursive: true });

/** A phone's copy (up to 1080 px) aims under 190 KB, below the 200 KB TTR OS and PageSpeed treat as heavy (TTR-5678). */
const PHONE_MAX = 190_000;

/** One WebP variant at quality 88; a phone-width copy that comes out heavier than PHONE_MAX steps down to 80, then 72. Same picture and crop. */
async function variant(p: string, w: number): Promise<Buffer> {
  const at = (quality: number) => sharp(p).resize(w).webp({ quality, alphaQuality: 90, smartSubsample: true }).toBuffer();
  let buf = await at(88);
  for (const q of [80, 72]) {
    if (w > 1080 || buf.length <= PHONE_MAX) break;
    buf = await at(q);
  }
  return buf;
}

async function walk(dir: string) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { if (basename(p) !== "_opt") await walk(p); continue; }
    if (!/\.(png|jpe?g|webp|avif)$/i.test(f)) continue;
    const img = sharp(p);
    const meta = await img.metadata();
    const blur = await img.clone().resize(12, 12, { fit: "inside" }).blur(1).toFormat("webp", { quality: 40 }).toBuffer();
    const key = "/" + relative(join(ROOT, "public"), p).replace(/\\/g, "/");
    const entry: (typeof out)[string] = { width: meta.width!, height: meta.height!, blurDataURL: `data:image/webp;base64,${blur.toString("base64")}` };
    if (dir.endsWith("/client") || dir.endsWith("/stock")) {
      const name = basename(f, extname(f));
      const widths = [...new Set([...WIDTHS.filter((w) => w < meta.width!), meta.width!])];
      for (const w of widths) writeFileSync(join(OPT, `${name}-${w}.webp`), await variant(p, w));
      entry.opt = widths;
    }
    out[key] = entry;
  }
}
await walk(DIR);
writeFileSync(join(ROOT, "lib/generated/images.json"), JSON.stringify(out, null, 1));
console.log(`${Object.keys(out).length} images → lib/generated/images.json; ${readdirSync(OPT).length} hero variants in public/images/_opt`);
