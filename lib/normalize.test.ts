import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { dateOrUndefined, normalizeContentPage, normalizePost, parseStructuredData, slugOf } from "./content/normalize.ts";
import { isReserved } from "./content/reserved.ts";
import { markdownToPortableText, toMarkdown } from "./portable.ts";

const block = (text: string, style = "normal") => ({ _type: "block", _key: text, style, markDefs: [], children: [{ _type: "span", _key: "s", text, marks: [] }] });

test("a slug is read from a string, a slug object or a path", () => {
  assert.equal(slugOf("dental-implants-cost"), "dental-implants-cost");
  assert.equal(slugOf({ _type: "slug", current: "new-post" }), "new-post");
  assert.equal(slugOf(undefined, "/path-only/"), "path-only");
  assert.equal(slugOf("Two Words"), "");
  assert.equal(slugOf("blog/nested"), "");
  assert.equal(slugOf(undefined, "/services/x/"), "");
});

test("a seeded post comes out exactly as the built-in one", () => {
  for (const f of readdirSync("content/posts").filter((x) => x.endsWith(".json") && !x.startsWith("_"))) {
    const builtIn = JSON.parse(readFileSync(`content/posts/${f}`, "utf8"));
    const bodyPT = markdownToPortableText(builtIn.body);
    // what the posts query returns for a seeded document
    const fromSanity = normalizePost({ _id: `post.${builtIn.slug}`, _type: "post", ...builtIn, bodyPT, body: "" });
    assert.ok(fromSanity, f);
    const { _id, _type, bodyPT: _pt, ...rest } = fromSanity as unknown as Record<string, unknown>;
    void _id; void _type; void _pt;
    assert.deepEqual(rest, { ...builtIn, body: toMarkdown(bodyPT as never) }, f);
  }
});

test("a thin post written by the engine renders with safe defaults", () => {
  const p = normalizePost({ _id: "x", _type: "post", _createdAt: "2026-11-28T00:00:00Z", title: "New post", slug: { current: "new-post" }, path: "/blog/new-post/", seo: { title: "SEO title", description: "SEO description" }, bodyPT: [block("Hello"), block("Heading", "h2")], body: "" });
  assert.ok(p);
  assert.equal(p.slug, "new-post");
  assert.equal(p.path, "/new-post/");
  assert.equal(p.seoTitle, "SEO title");
  assert.equal(p.description, "SEO description");
  assert.equal(p.excerpt, "SEO description");
  assert.equal(p.datePublished, "2026-11-28T00:00:00Z");
  assert.deepEqual([p.tags, p.keyTakeaways, p.faq, p.relatedPosts, p.relatedServices], [[], [], [], [], []]);
  assert.match(p.body, /Hello/);
  assert.match(p.body, /## Heading/);
});

test("documents without a title or a clean slug are left out", () => {
  assert.equal(normalizePost({ title: "No slug" }), null);
  assert.equal(normalizePost({ slug: "no-title" }), null);
  assert.equal(normalizeContentPage({ title: "Bad", slug: { current: "a/b" } }), null);
});

test("a new page is read by slug or by path, and its address is always /<slug>/", () => {
  const a = normalizeContentPage({ title: "Page", slug: { current: "dentist-stevenson-ranch" }, path: "/somewhere/else/", bodyPT: [block("Text")], seo: { title: "T", description: "D" } });
  assert.equal(a?.path, "/dentist-stevenson-ranch/");
  assert.equal(a?.seo.title, "T");
  assert.match(a?.body ?? "", /Text/);
  assert.equal(normalizeContentPage({ title: "Page", path: "/path-only-page/" })?.slug, "path-only-page");
});

test("structured data text is parsed, and bad JSON is left out", () => {
  assert.deepEqual(parseStructuredData('{"@type":"Dentist"}'), [{ "@type": "Dentist" }]);
  assert.deepEqual(parseStructuredData('[{"@type":"A"},"x",{"@type":"B"}]'), [{ "@type": "A" }, { "@type": "B" }]);
  assert.deepEqual(parseStructuredData("{not json"), []);
  assert.deepEqual(parseStructuredData(undefined), []);
});

test("a date that does not parse gives no sitemap date instead of an invalid one", () => {
  assert.equal(dateOrUndefined("2026-11-28T10:00:00Z")?.toISOString(), "2026-11-28T10:00:00.000Z");
  assert.equal(dateOrUndefined("2026-11-28")?.toISOString(), "2026-11-28T00:00:00.000Z");
  assert.equal(dateOrUndefined("next Tuesday-ish"), undefined);
  assert.equal(dateOrUndefined(""), undefined);
  assert.equal(dateOrUndefined(undefined), undefined);
});

test("a new page cannot use the site's routes or the first part of any redirect", () => {
  for (const slug of ["api", "cms", "services", "category", "blog", "home", "author", "ozone-therapy", "dental-implants", "index.php", "Author"]) assert.equal(isReserved(slug), true, slug);
  for (const slug of ["dentist-stevenson-ranch", "about", "authors"]) assert.equal(isReserved(slug), false, slug);
});
