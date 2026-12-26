import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { normalizePost } from "./content/normalize.ts";
import { FIXES, LIST_AFTER_COLON, splitAtList, withoutLeftovers } from "./leftovers.ts";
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

type Listed = Parameters<typeof splitAtList>[0];
const services = read("services") as unknown as Listed[];

test("on the three named pages, and only there, the list follows its colon", () => {
  const colons = Object.fromEntries(services.filter((s) => splitAtList(s)[1]).map((s) => [s.path, splitAtList(s)[0].split(". ").at(-1)]));
  assert.deepEqual(colons, {
    "/tmj-treatments/": "Common causes of TMJ disorders include:",
    "/services/cosmetic-dentistry/": "Common concerns cosmetic dentistry can address:",
    "/services/cosmetic-dentistry/teeth-whitening/": "We offer:",
  });
  assert.deepEqual(Object.keys(colons).sort(), [...LIST_AFTER_COLON].sort());
  // no word is lost on any page
  for (const s of services) assert.equal(splitAtList(s).filter(Boolean).join(" "), s.understanding.intro);
  // without a list or an intro there is nothing to split
  const [path] = LIST_AFTER_COLON;
  assert.deepEqual(splitAtList({ path, understanding: { intro: "We offer: Two kinds.", bullets: [] } }), ["We offer: Two kinds.", ""]);
  assert.deepEqual(splitAtList({ path, understanding: { intro: null, bullets: null } }), ["", ""]);
});

test("the holistic page stays as it is: its list holds treatments too, which are no principles", () => {
  const page = at("/services/holistic-dentistry/") as unknown as Listed;
  assert.match(page.understanding.intro ?? "", /Core principles we follow: At Valencia Dentistry/);
  assert.equal(withoutLeftovers(page), page);
  assert.deepEqual(splitAtList(page), [page.understanding.intro, ""]);
});
