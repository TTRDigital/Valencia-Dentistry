// Photo and word swaps (TTR-6226 for Valencia Dentistry): only what a page shows changes; headings, buttons, questions and answers, reviews and SEO keep the
// built-in copy; a swapped photo drops the built-in file's blur and focus and says which swap it is; the plan lists each page's own photos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { applySwaps, applyPhotoSwaps, applyTextSwaps, swapsFromCms, photosOn, ttrAttr, NO_SWAPS } from "./photo-swaps.ts";

const SRC = "/images/practice/reception.jpg";
const img = { src: SRC, alt: "Built-in", width: 800, height: 600, blurDataURL: "data:x", focus: "center 20%" };
const SWAP = { src: "https://cdn.sanity.io/images/p/d/abc-1600x1200.webp", alt: "", width: 1600, height: 1200 };
const LINE = "Gentle family dentistry for patients across Valencia.";
const sections = [
  { _type: "split", heading: LINE, paragraphs: [LINE, "Short"], image: img, items: [{ title: LINE, text: LINE, image: img }] },
  { _type: "faq", items: [{ q: LINE, a: LINE }] },
  { _type: "testimonials", items: [{ text: LINE, name: "Ana" }] },
];

test("the photoSwaps document as the page reads it; anything unusable is left out", () => {
  const s = swapsFromCms({ swaps: [{ _key: "sw1", from: SRC, image: { src: "x" } }, { _key: "sw2", from: "/images/x.jpg", image: {} }],
    textSwaps: [{ _key: "tx1", from: LINE, text: "Gentle care." }, { _key: "tx2", from: "Too short", text: "x" }] }, (v) => (v.src ? SWAP : null));
  assert.deepEqual(s.photos.map((p) => p.key), ["sw1"]);
  assert.deepEqual(s.words.map((w) => w.key), ["tx1"]);
});

test("a swapped photo shows the new picture (card photos too), drops the built-in blur and focus, and carries its place for the editing bar", () => {
  const out = applyPhotoSwaps(sections, [{ key: "sw1", from: SRC, image: SWAP }]) as typeof sections;
  const a = out[0].image as typeof img;
  assert.equal(a.src, SWAP.src);
  assert.equal((out[0] as { items: { image: typeof img }[] }).items[0].image.src, SWAP.src);
  assert.equal(a.blurDataURL, undefined);
  assert.equal(a.focus, undefined);
  assert.deepEqual(ttrAttr(a), { "data-ttr-field": 'swaps[_key=="sw1"].image' });
  assert.deepEqual(ttrAttr(img), {});
});

test("words change only in body text: never a heading, a card title, a question, an answer or a review", () => {
  const out = applyTextSwaps(sections, [{ key: "tx1", from: LINE, text: "Gentle care." }]) as typeof sections;
  const split = out[0] as { heading: string; paragraphs: string[]; items: { title: string; text: string }[] };
  assert.equal(split.paragraphs[0], "Gentle care.");
  assert.equal(split.items[0].text, "Gentle care.");
  assert.equal(split.items[0].title, LINE);
  assert.equal(split.heading, LINE);
  assert.deepEqual(out[1], sections[1], "questions and answers feed the FAQPage schema");
  assert.deepEqual(out[2], sections[2], "reviews stay");
});

test("no swaps: every built-in page and service is exactly as built; the plan lists each one's own photos", () => {
  const read = (d: string) => readdirSync(d).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(`${d}/${f}`, "utf8")));
  for (const v of [...read("content/pages"), ...read("content/services")]) assert.deepEqual(applySwaps(v, NO_SWAPS), v);
  const plan = JSON.parse(readFileSync("content/photo-swaps-plan.json", "utf8")) as Record<string, { from: string; file: string }[]>;
  const about = read("content/pages").find((p) => p.path === "/about/");
  assert.deepEqual(plan["/about/"].map((p) => p.from), photosOn(about.sections));
  for (const list of Object.values(plan)) for (const p of list) assert.ok(p.from.startsWith("/images/") && p.from === p.file);
});
