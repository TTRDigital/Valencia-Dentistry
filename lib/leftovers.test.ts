import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { normalizePost } from "./content/normalize.ts";
import { FIXES, splitAtList, withoutLeftovers } from "./leftovers.ts";
import { markdownToPortableText } from "./portable.ts";

type Doc = Record<string, unknown> & { path: string };
const read = (dir: string): Doc[] => readdirSync(`content/${dir}`).filter((f) => f.endsWith(".json") && !f.startsWith("_")).map((f) => JSON.parse(readFileSync(`content/${dir}/${f}`, "utf8")));
const builtIn = ["services", "posts", "pages", "legal"].flatMap(read);
const at = (path: string) => builtIn.find((d) => d.path === path) as Doc;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const cells = (rows: readonly (readonly string[])[]) => rows.flat().sort();

// The built-in copy still holds the old text, as Sanity's copy may: both go through the same fixes.
test("every fix finds its old text on its page, and nothing of it is left", () => {
  for (const [path, fix] of Object.entries(FIXES)) {
    const was = strings(at(path));
    const now = strings(withoutLeftovers(at(path)));
    for (const [old] of fix.reword ?? []) {
      assert.ok(was.some((t) => t.includes(old)), `${path}: ${old}`);
      assert.ok(!now.some((t) => t.includes(old)), `${path}: ${old}`);
    }
    for (const old of fix.remove ?? []) {
      assert.ok(was.includes(old), `${path}: ${old}`);
      assert.ok(!now.includes(old), `${path}: ${old}`);
    }
    for (const rows of fix.tables ?? []) {
      const [table, ...others] = (at(path).tables as { rows: string[][] }[]).filter((t) => t.rows.flat().includes(rows[0][0]));
      assert.equal(others.length, 0);
      assert.deepEqual(cells(rows), cells(table.rows), `${path}: the same cells, none lost or added`);
      assert.ok(rows.every((r) => r.length === rows[0].length), path);
      assert.deepEqual((withoutLeftovers(at(path)).tables as { rows: string[][] }[])[0].rows, rows);
    }
  }
});

test("a post read from Sanity gets the same fixes", () => {
  for (const path of ["/candidate-for-dental-implants/", "/dental-implants-for-seniors-safety-success/"]) {
    const post = normalizePost({ ...at(path), bodyPT: markdownToPortableText(at(path).body as string), body: "" });
    assert.match(withoutLeftovers(post)?.body ?? "", /and you see him at every visit\./);
  }
});

test("the same words on other pages, and an editor's new words, are left alone", () => {
  for (const doc of builtIn) if (!(doc.path in FIXES)) assert.equal(withoutLeftovers(doc), doc);
  const edited = { path: "/services/restorative-dentistry/dental-bridges/", understanding: { items: [{ title: "3D Digital Imaging", text: "We scan your teeth." }] }, tables: [{ rows: [["Type", "Best for"], ["Traditional", "One gap"]] }] };
  assert.deepEqual(withoutLeftovers(edited), edited);
});

test("the crowns page lists who needs a crown, and nothing else", () => {
  const { candidate } = withoutLeftovers(at("/services/dental-crowns/")) as unknown as { candidate: { bullets: string[] } };
  assert.deepEqual(candidate.bullets, ["Cracked or broken teeth", "Severely worn-down teeth", "Large fillings", "Root canal–treated teeth"]);
});

test("an intro that runs on after its colon is split there, so its list can follow the colon", () => {
  assert.deepEqual(splitAtList("Two joints. Common causes include: At our office, we help.", ["Stress"]), ["Two joints. Common causes include:", "At our office, we help."]);
  assert.deepEqual(splitAtList("Crowns are often used to:", ["Protect a tooth"]), ["Crowns are often used to:", ""]);
  assert.deepEqual(splitAtList("We offer: Two kinds.", []), ["We offer: Two kinds.", ""]);
  assert.deepEqual(splitAtList(null, null), ["", ""]);
  // no word is lost on any page
  for (const s of read("services") as unknown as { understanding: { intro: string; bullets?: string[] } }[]) assert.equal(splitAtList(s.understanding.intro, s.understanding.bullets).filter(Boolean).join(" "), s.understanding.intro);
});
