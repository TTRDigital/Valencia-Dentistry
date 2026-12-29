import { test } from "node:test";
import assert from "node:assert/strict";
import { applyOpening, cleanAddition, normPath, sectionMarkdown, sectionsMarkdown } from "./page-addition.ts";

const block = (text: string, style = "normal") => ({ _type: "block" as const, _key: "b" + text.length, style, markDefs: [], children: [{ _type: "span" as const, _key: "s", text, marks: [] }] });

test("addresses are matched with or without slashes", () => {
  assert.equal(normPath("/services/cosmetic-dentistry/veneers"), "/services/cosmetic-dentistry/veneers/");
  assert.equal(normPath("services/cosmetic-dentistry/veneers/"), "/services/cosmetic-dentistry/veneers/");
  assert.equal(normPath("/"), "/");
  assert.equal(normPath(""), "");
});

test("an addition that changes nothing, or has no address, is no addition", () => {
  assert.equal(cleanAddition({ path: "/about/" }), null);
  assert.equal(cleanAddition({ h1: "New heading" }), null);
  assert.equal(cleanAddition({ path: "/about/", firstSentence: { from: "Old" } }), null, "a sentence change needs both from and to");
  assert.deepEqual(cleanAddition({ path: "/about", h1: " New heading " }), { path: "/about/", h1: "New heading", firstSentence: undefined, leadSentence: undefined, sections: [] });
});

test("the opening words: one sentence changed where it is found, a lead sentence in front, nothing else touched", () => {
  const a = cleanAddition({ path: "/x/", firstSentence: { from: "Veneers fix chips.", to: "Porcelain veneers in Valencia fix chips." } });
  assert.deepEqual(applyOpening(["Banner lead.", "Veneers fix chips. They last.", "Veneers fix chips."], a), ["Banner lead.", "Porcelain veneers in Valencia fix chips. They last.", "Veneers fix chips."]);
  assert.deepEqual(applyOpening(["Something else."], a), ["Something else."], "not found: nothing changes");
  const b = cleanAddition({ path: "/x/", leadSentence: "Valencia Dentistry places veneers in one visit." });
  assert.deepEqual(applyOpening([undefined, "", "The page's words."], b), [undefined, "", "Valencia Dentistry places veneers in one visit. The page's words."]);
  assert.deepEqual(applyOpening(["A"], null), ["A"], "no addition: as it was");
});

test("added sections render through the site's markdown, headings included", () => {
  const a = cleanAddition({ path: "/x/", sections: [{ _key: "k1", heading: "How long veneers last", body: [block("Most last 10 to 15 years.")], bullets: ["Brush twice a day", " "] }, { heading: "" }] });
  assert.equal(a!.sections.length, 1, "an empty section is dropped");
  assert.equal(sectionMarkdown(a!.sections[0]), "Most last 10 to 15 years.\n\n- Brush twice a day");
  assert.equal(sectionsMarkdown(a), "## How long veneers last\n\nMost last 10 to 15 years.\n\n- Brush twice a day");
  assert.equal(sectionsMarkdown(null), "");
});

test("TTR-6087: the sentence read off the page matches the markdown it came from: links, bold, entities, spaces and curly quotes", async () => {
  const { findLoose } = await import("./page-addition.ts");
  const body = "If you are missing teeth and your jawbone has thinned, [bone grafting](/services/oral-surgery/bone-grafting/) is often the step that makes [dental implants](/services/dental-implants/) possible. Many patients arrive worried.";
  const from = "If you are missing teeth and your jawbone has thinned, bone grafting is often the step that makes dental implants possible.";
  const a = cleanAddition({ path: "/bone-grafting-for-dental-implants-guide/", firstSentence: { from, to: "Bone grafting in Valencia often makes dental implants possible when the jaw has thinned." } });
  const [excerpt, out] = applyOpening(["A short excerpt.", body], a);
  assert.equal(excerpt, "A short excerpt.", "the excerpt doesn't have the sentence: unchanged");
  assert.equal(out, "Bone grafting in Valencia often makes dental implants possible when the jaw has thinned. Many patients arrive worried.");
  // bold, an entity, a double space and a curly apostrophe still match; a different word does not
  assert.ok(findLoose("We **always** check&nbsp;your  bite. Then more.", "We always check your bite."));
  assert.ok(findLoose("It\u2019s quick. More.", "It's quick."));
  assert.equal(findLoose("We often check your bite.", "We always check your bite."), null);
  // the rest of the paragraph, with its own links, is kept as it was
  const keep = applyOpening(["Veneers fix chips. See [veneers](/services/veneers/)."], cleanAddition({ path: "/x/", firstSentence: { from: "Veneers fix chips.", to: "Porcelain veneers fix chips." } }));
  assert.deepEqual(keep, ["Porcelain veneers fix chips. See [veneers](/services/veneers/)."]);
});

test("TTR-6090, Ben's guard: only a published addition reaches the live page; a draft is read only in the signed preview", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("./content/sanity.ts", import.meta.url), "utf8");
  // the visitors' client reads published documents only, and the additions query leaves drafts out on top of that
  assert.match(src, /export const client = sanityConfigured \? createClient\(\{[^}]*perspective: "published"/);
  assert.match(src, /additions: `\*\[_type == "pageAddition" && !\(_id in path\("drafts\.\*\*"\)\)\]/);
  // drafts only through the preview client, which needs the read token and is used only when asked for (a signed TTR OS preview)
  assert.match(src, /const preview = drafts \? previewClient\(\) : null;/);
  const idx = readFileSync(new URL("./content/index.ts", import.meta.url), "utf8");
  assert.match(idx, /fromSanity<unknown>\("additions", await isPreview\(\)\)/);
  // with no published addition (getAddition gives null), the loose match changes nothing, however close the words are
  const body = "If you are missing teeth and your jawbone has thinned, [bone grafting](/services/oral-surgery/bone-grafting/) is often the step.";
  assert.deepEqual(applyOpening(["Excerpt.", body], null), ["Excerpt.", body]);
});
