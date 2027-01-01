import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { faqEntries, groupSections, relatedServices, withPhoto, withoutRepeatedTitle } from "./content/page-layout.ts";
import { normalizeContentPage, normalizePost } from "./content/normalize.ts";
import { inlineText, parseMarkdown, type Block } from "./markdown.ts";

const services = readdirSync(new URL("../content/services/", import.meta.url)).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(new URL(`../content/services/${f}`, import.meta.url), "utf8")) as { slug: string; name: string; path: string; parentPath: string; hero: { image?: { src: string; alt: string } } });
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

test("a heading at the top of the body that repeats the title is left out (the banner already shows it)", () => {
  const blocks = withoutRepeatedTitle(parseMarkdown("# Full Arch Implants in Santa Clarita\n\nIntro.\n\n## Section\n\nText."), "Full Arch Implants in Santa Clarita");
  assert.deepEqual(blocks.map((b) => (b.t === "heading" ? `h:${title(b)}` : b.t)), ["paragraph", "h:Section", "paragraph"]);
  // a different first heading stays
  assert.equal(withoutRepeatedTitle(parseMarkdown("## Something else\n\nText."), "Full Arch Implants").length, 2);
});

test("a TTR OS page never loses a block: unknown block types show as plain text, posts are unchanged", () => {
  const b = (text: string, style = "normal") => ({ _type: "block", _key: text, style, markDefs: [], children: [{ _type: "span", _key: "s", text, marks: [] }] });
  const bodyPT = [b("Intro."), { _type: "faqBlock", _key: "f", items: [{ _key: "1", question: "Does it hurt?", answer: "Most patients feel pressure, not pain." }] }, { _type: "image", _key: "i", asset: { _ref: "image-abc" }, alt: "Treatment room" }, b("End.")];
  const warn = console.warn;
  const logged: string[] = [];
  console.warn = (m: string) => { logged.push(m); };
  try {
    const page = normalizeContentPage({ title: "T", slug: { current: "t" }, path: "/t/", bodyPT });
    assert.equal(page?.body, "Intro.\n\nDoes it hurt?\n\nMost patients feel pressure, not pain.\n\nTreatment room\n\nEnd.");
    const post = normalizePost({ title: "P", slug: "p", bodyPT });
    assert.equal(post?.body, "Intro.\n\nEnd.");
  } finally {
    console.warn = warn;
  }
  assert.equal(logged.length, 4);
  assert.match(logged[0], /faqBlock.*shown as plain text/);
  assert.match(logged[2], /faqBlock.*not shown/);
});

test("a post without a photo gets the banner photo and alt text of the treatment it is about; a post's own photo stays", () => {
  const post = (title: string, slug: string, image = "", imageAlt = "") => ({ title, slug, image, imageAlt });
  const choose = post("How to Choose an Implant Dentist: Questions to Ask First", "how-to-choose-an-implant-dentist");
  assert.deepEqual(withPhoto(choose, services), { ...choose, image: "/images/stock/implant-model.jpg", imageAlt: "Dental implant model: titanium post, abutment and crown" });
  const own = post("Implants", "implants", "/images/stock/cbct-scanner.jpg", "Scanner");
  assert.equal(withPhoto(own, services), own);
  // no treatment photo to use: the practice's reception, never an empty frame
  assert.match(withPhoto(choose, []).image, /reception/);
});
