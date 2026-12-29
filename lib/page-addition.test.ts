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
