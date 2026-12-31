/**
 * Photo swaps seed plan (TTR-6226 for Valencia Dentistry; the same shape as Alpha's, Capital's and Diamond's): for each built-in page and service, the
 * site photos its content shows, in order, from the built-in content (content/pages, content/services) the views apply their swaps to, so TTR OS can seed
 * each page's photoSwaps document with them. Read only; it writes content/photo-swaps-plan.json.
 *   node --experimental-strip-types --no-warnings scripts/photo-swaps-plan.ts
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { photosOn } from "../lib/photo-swaps.ts";

const read = (dir: string) => readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(`${dir}/${f}`, "utf8")) as { path?: string; sections?: unknown });
const plan: Record<string, { from: string; file: string }[]> = {};
const add = (path: unknown, value: unknown) => {
  if (typeof path !== "string") return;
  const photos = photosOn(value);
  if (photos.length) plan[path] = photos.map((src) => ({ from: src, file: src }));
};
for (const p of read("content/pages")) add(p.path, p.sections);
for (const s of read("content/services")) add(s.path, s);
const sorted = Object.fromEntries(Object.entries(plan).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync("content/photo-swaps-plan.json", JSON.stringify(sorted, null, 1) + "\n");
console.log(`${Object.keys(sorted).length} pages, ${Object.values(sorted).reduce((n, l) => n + l.length, 0)} photos`);
