import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { normalizePost } from "./content/normalize.ts";
import { markdownToPortableText } from "./portable.ts";
import { SAFER_WORDS, withSaferWords } from "./safer-words.ts";

type Doc = Record<string, unknown> & { path: string; body?: string };
const read = (dir: string): Doc[] => readdirSync(`content/${dir}`).filter((f) => f.endsWith(".json") && !f.startsWith("_")).map((f) => JSON.parse(readFileSync(`content/${dir}/${f}`, "utf8")));
const posts = read("posts");
const builtIn = [...posts, ...["services", "pages", "legal"].flatMap(read)];
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => (k === "flags" ? [] : strings(x))) : []);
/** A post as the site reads it from Sanity, where its body is Portable Text. */
const viaSanity = (p: Doc) => ({ ...normalizePost({ ...p, bodyPT: markdownToPortableText(p.body as string), body: "" }), bodyPT: undefined }) as unknown as Doc;
const changed = Object.keys(SAFER_WORDS).map((path) => builtIn.find((d) => d.path === path) as Doc);

// The built-in copy still holds the old words, as Sanity's copy may: both go through the same table.
test("every old line is found once on its page, in either copy, and is gone afterwards", () => {
  for (const doc of changed) {
    for (const copy of posts.includes(doc) ? [doc, viaSanity(doc)] : [doc]) {
      const was = strings(copy).join("\n\n");
      const now = strings(withSaferWords(copy)).join("\n\n");
      for (const [old, safer] of SAFER_WORDS[doc.path]) {
        assert.equal(was.split(old).length, 2, `${doc.path}: ${old}`);
        assert.ok(!now.includes(old), `${doc.path}: ${old}`);
        assert.ok(now.includes(safer), `${doc.path}: ${safer}`);
      }
    }
  }
});

test("on the changed pages, trouble breathing always means 911 and swallowing the emergency room, never the office", () => {
  for (const doc of changed) {
    // a list's items are read together with the line above it, which says what to do
    const lines = strings(withSaferWords(doc)).flatMap((t) => t.replace(/\n\n?- /g, " - ").split("\n"));
    for (const sign of [/breathing/i, /difficulty swallowing/i, /swelling with (chills or )?a fever above 100\.4/i, /spreads to your eye or neck/i, /severe bleeding/i]) assert.ok(lines.some((l) => sign.test(l)), `${doc.path}: ${sign}`);
    for (const l of lines) {
      if (/breathing/i.test(l)) assert.match(l, /breathing[:*]*,? call 911/i, `${doc.path}: ${l}`);
      if (/difficulty swallowing/i.test(l)) assert.match(l, /emergency room first/, `${doc.path}: ${l}`);
      if (/swelling with (a )?(fever|chills)|eye or neck|severe bleeding/i.test(l)) assert.match(l, /emergency room first/, `${doc.path}: ${l}`);
      if (/^call (us|the office)/i.test(l)) assert.doesNotMatch(l, /breathing|swallowing|eye or neck/i, `${doc.path}: ${l}`);
    }
  }
});

test("the same words elsewhere, and an editor's new words, are left alone", () => {
  for (const doc of builtIn) if (!(doc.path in SAFER_WORDS)) assert.equal(withSaferWords(doc), doc);
  const edited = { path: "/contact/", sections: [{ _type: "form", lead: "In an emergency, call 911." }] };
  assert.deepEqual(withSaferWords(edited), edited);
});
