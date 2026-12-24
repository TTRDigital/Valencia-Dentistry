import assert from "node:assert/strict";
import { test } from "node:test";
import { REVIEWS, SECTION_PHOTOS, listify, reviewsFor } from "./content/page-extras.ts";

type P = { t: string; children?: { t: string; text: string }[] };
const para = (text: string): P => ({ t: "paragraph", children: [{ t: "text", text }] });
const txt = (b: P) => (b.children ?? []).map((c) => c.text).join("");

test("short lines after a line ending in ':' show as a list, and no words are lost (TTR-3659)", () => {
  const blocks = [para("Here are some you might want to ask:"), para("Which type?"), para("Stock or custom?"), para("How many visits?"), para("Writing the answers down during the visit can help you remember them later, and that matters a lot.")];
  const out = listify(blocks, txt);
  assert.deepEqual(out.map((b) => b.t), ["paragraph", "list", "paragraph"]);
  const words = out.flatMap((b) => (b.t === "list" ? (b as { items: { text: string }[][] }).items.map((i) => i.map((c) => c.text).join("")) : [txt(b as P)]));
  assert.deepEqual(words, blocks.map(txt));
  assert.deepEqual(listify([para("Plain."), para("Also plain.")], txt).map((b) => b.t), ["paragraph", "paragraph"]);
  assert.deepEqual(listify([para("Only one:"), para("item")], txt).map((b) => b.t), ["paragraph", "paragraph"]);
});

test("a short sentence after a list of questions is not shown as one of them", () => {
  const blocks = [para("Here are some you might want to ask:"), para("What material will it be made from?"), para("How many appointments should I plan for?"), para("Writing the answers down can help you remember them later.")];
  assert.deepEqual(listify(blocks, txt).map((b) => b.t), ["paragraph", "list", "paragraph"]);
  // a list that is not made of questions keeps its short last line
  assert.deepEqual(listify([para("That means:"), para("Brushing"), para("Cleaning between your teeth"), para("Regular visits")], txt).map((b) => b.t), ["paragraph", "list"]);
});

test("reviews on the page's subject come first; none name the former dentist", () => {
  assert.equal(reviewsFor({ title: "Dental Veneers Valencia, CA", slug: "dental-veneers-valencia" }, 3)[0].name, "Shantel Yaghoobian");
  assert.ok(reviewsFor({ title: "Implant Abutments Explained", slug: "implant-abutment-valencia" }, 3).some((r) => r.name === "Michael Davidson"));
  assert.equal(reviewsFor({ title: "x", slug: "y" }, 3).length, 3);
  for (const r of REVIEWS) assert.ok(!/moezzi|smile expert/i.test(r.text), r.name);
});

test("section photos are the practice's own, never before and after photos or stock", () => {
  for (const p of SECTION_PHOTOS) assert.match(p.src, /^\/images\/client\/(0[19]|1[1-4])-/);
});
