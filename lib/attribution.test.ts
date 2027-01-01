// Run: npm test. Where a visitor came from, for TTR OS (TTR-6106): kept on the first page of a visit, replaced only by a new ad click, and sent with the form.
import { test } from "node:test";
import assert from "node:assert/strict";
import { captureAttribution, attributionFields, tagsOf, ATTRIBUTION_KEYS } from "./attribution.ts";

const SITE = "https://www.valenciasmileexpert.com";

test("the first page of a visit is kept, with the outside referrer and the tags (gclid and fbclid too)", () => {
  const a = captureAttribution(`${SITE}/dental-implants/?utm_source=google&utm_medium=cpc&gclid=Cj0KCQiA123&email=x@y.z`, "https://www.google.com/", null);
  assert.deepEqual(a, { landing_page: `${SITE}/dental-implants/?utm_source=google&utm_medium=cpc&gclid=Cj0KCQiA123&email=x@y.z`, referrer: "https://www.google.com/",
    utm_source: "google", utm_medium: "cpc", gclid: "Cj0KCQiA123" });
  assert.deepEqual(tagsOf(`${SITE}/?fbclid=IwAR1&utm_source=facebook`), { utm_source: "facebook", fbclid: "IwAR1" }, "only the known keys, never other query values");
  assert.deepEqual([...ATTRIBUTION_KEYS], ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"]);
});

test("a later page keeps the first one, unless it carries a new ad click; this site's own pages are never the referrer", () => {
  const first = JSON.stringify(captureAttribution(`${SITE}/services/`, "https://www.bing.com/", null));
  assert.equal(captureAttribution(`${SITE}/contact/`, `${SITE}/services/`, first), null, "keep what is stored");
  const ad = captureAttribution(`${SITE}/contact/?gclid=Cj0new`, `${SITE}/services/`, first);
  assert.deepEqual(ad, { landing_page: `${SITE}/contact/?gclid=Cj0new`, gclid: "Cj0new" }, "a new click replaces it; an internal page is no referrer");
  assert.deepEqual(captureAttribution(`${SITE}/`, "", null), { landing_page: `${SITE}/` }, "a direct visit: the landing page only");
});

test("the form's hidden fields: the stored visit, else this page", () => {
  const stored = JSON.stringify({ landing_page: `${SITE}/veneers/?utm_source=google&utm_medium=organic`, referrer: "https://www.google.com/", utm_source: "google", utm_medium: "organic" });
  assert.deepEqual(attributionFields(stored, `${SITE}/contact/`, `${SITE}/veneers/`),
    { utm_source: "google", utm_medium: "organic", _landing: `${SITE}/veneers/?utm_source=google&utm_medium=organic`, _ref: "https://www.google.com/" });
  assert.deepEqual(attributionFields(null, `${SITE}/contact/?fbclid=IwAR9`, "https://l.facebook.com/"), { fbclid: "IwAR9", _landing: `${SITE}/contact/?fbclid=IwAR9`, _ref: "https://l.facebook.com/" });
  assert.deepEqual(attributionFields("not json", `${SITE}/contact/`, ""), { _landing: `${SITE}/contact/` }, "storage that can't be read: this page");
});
