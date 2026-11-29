import assert from "node:assert/strict";
import { test } from "node:test";
import { stripRatings } from "./jsonld-guard.ts";

test("aggregateRating, review and Review/Rating nodes are removed", () => {
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": ["Dentist", "LocalBusiness"], name: "X", aggregateRating: { "@type": "AggregateRating", ratingValue: 4.9 }, review: [{ "@type": "Review" }] },
      { "@type": "Review", reviewRating: { "@type": "Rating", ratingValue: 5 } },
      { "@type": "https://schema.org/AggregateRating", ratingValue: 5 },
      { "@type": "WebPage", name: "Home", about: { "@type": "Rating" } },
    ],
  };
  assert.deepEqual(stripRatings(graph), {
    "@context": "https://schema.org",
    "@graph": [{ "@type": ["Dentist", "LocalBusiness"], name: "X" }, { "@type": "WebPage", name: "Home" }],
  });
});

test("everything else is left as it is", () => {
  const faq = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: "Rated?", acceptedAnswer: { "@type": "Answer", text: "4.9 stars" } }] };
  assert.deepEqual(stripRatings(faq), faq);
});

test("prefixed names are removed too (schema: and the schema.org address forms)", () => {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Dentist", name: "X", "schema:aggregateRating": { "@type": "schema:AggregateRating", ratingValue: 5 }, "http://schema.org/review": [{ "@type": "http://schema.org/Review" }], "https://schema.org/reviewRating": 5 },
      { "@type": "schema:AggregateRating", ratingValue: 5 },
      { "@type": "http://schema.org/Review" },
      { "@type": ["schema:Dentist", "schema:Rating"] },
      { "@type": "WebPage", name: "Home", about: { "@type": "SCHEMA:Review" } },
      { "@type": "schema:FAQPage", "schema:name": "Kept" },
    ],
  };
  assert.deepEqual(stripRatings(data), {
    "@context": "https://schema.org",
    "@graph": [{ "@type": "Dentist", name: "X" }, { "@type": "WebPage", name: "Home" }, { "@type": "schema:FAQPage", "schema:name": "Kept" }],
  });
});
