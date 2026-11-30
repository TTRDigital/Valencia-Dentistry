import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { faqEntries, groupSections, openingBlocks, relatedServices } from "./content/page-layout.ts";
import { inlineText, parseMarkdown, type Block } from "./markdown.ts";

const services = readdirSync(new URL("../content/services/", import.meta.url)).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(new URL(`../content/services/${f}`, import.meta.url), "utf8")) as { slug: string; name: string; path: string; parentPath: string });
const title = (b?: Block) => (b && b.t === "heading" ? inlineText(b.children) : "");
const md = `Opening line.

## What it is

Text one.

## How it works

Text two.

## Next steps

Call us.

## Frequently asked questions

Short intro.

### Does it hurt?

Answer one.

### How long does it take?

Answer two.`;

test("groupSections splits at H2s, finds the questions and the closing call to book", () => {
  const g = groupSections(parseMarkdown(md));
  assert.deepEqual(g.map((x) => [title(x.heading), x.kind]), [["", "text"], ["What it is", "text"], ["How it works", "text"], ["Next steps", "book"], ["Frequently asked questions", "faq"]]);
  assert.deepEqual(faqEntries(g[4].blocks).map((e) => inlineText(e.q.children)), ["Does it hurt?", "How long does it take?"]);
});

test("no text is lost or repeated: every block lands in exactly one place", () => {
  const blocks = parseMarkdown(md);
  const g = groupSections(blocks);
  const flat = g.flatMap((x) => [...(x.heading ? [x.heading] : []), ...x.blocks]);
  assert.deepEqual(flat, blocks);
  const open = openingBlocks(g);
  assert.deepEqual(open.blocks.map((b) => (b.t === "paragraph" ? inlineText(b.children) : title(b))), ["Opening line.", "What it is", "Text one."]);
  assert.equal(open.used.length, 2);
});

test("a single section with a booking-like name is not taken out of the page", () => {
  assert.equal(groupSections(parseMarkdown("## Book a visit\n\nText.")).at(0)?.kind, "text");
});

test("a question heading with fewer than two questions stays plain text", () => {
  assert.equal(groupSections(parseMarkdown("Intro.\n\n## Questions to ask\n\n- One?\n- Two?")).at(1)?.kind, "text");
});

test("relatedServices links the treatment pages a page is about", () => {
  const names = (t: string, s: string) => relatedServices({ title: t, slug: s }, services).map((x) => x.slug);
  assert.ok(names("Full Arch Implants in Santa Clarita", "full-arch-implants-santa-clarita").includes("all-on-4-implants"));
  assert.ok(names("Single Tooth Implants: A Guide for Santa Clarita Readers", "single-tooth-implants-santa-clarita").includes("dental-implants"));
  assert.equal(names("Veneers: What They Are and What to Ask", "veneers-guide")[0], "veneers");
  // nothing in common: the main treatment categories
  assert.ok(names("Something else", "something-else").every((s) => services.find((x) => x.slug === s)?.parentPath === "/services/"));
});
