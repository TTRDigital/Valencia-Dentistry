import { cache } from "react";
import type { Testimonial } from "@/lib/types";
import { site } from "@/lib/site";
import { TTR_OS_PUBLIC_SITE_KEY } from "@/lib/ttr-os";

/**
 * Google reviews that update by themselves (Kia, Dec 11). TTR OS reads the Business Profile every day and serves the rating,
 * the review count and the newest written reviews at /api/site/reviews. The site asks for them on the server and keeps the answer
 * for an hour; if TTR OS is unreachable it quietly falls back to the reviews and numbers saved in this site's code.
 */
const FEED = `https://portal.ttrdigitalmarketing.com/api/site/reviews?k=${TTR_OS_PUBLIC_SITE_KEY}`;

type Feed = { rating: number | null; count: number | null; reviews: { author: string; rating: number; text: string; date: string | null }[] };

const load = cache(async (): Promise<Feed | null> => {
  try {
    const r = await fetch(FEED, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    const j = (await r.json()) as Feed;
    return j && Array.isArray(j.reviews) ? j : null;
  } catch {
    return null;
  }
});

/** The rating and count Google shows; the saved numbers when TTR OS can't be reached. */
export async function getRating() {
  const f = await load();
  const value = f?.rating && f.rating >= 1 && f.rating <= 5 ? f.rating : site.rating.value;
  const count = f?.count && f.count >= site.rating.count ? f.count : site.rating.count;
  return { value, count, source: site.rating.source };
}

/** The newest written Google reviews, in the shape the review cards use. */
export async function getFeedReviews(): Promise<Testimonial[]> {
  const f = await load();
  if (!f) return [];
  return f.reviews.map((r) => ({
    id: `g-${r.author.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
    author: r.author,
    rating: r.rating,
    source: "Google",
    text: r.text,
    ...(r.date ? { when: r.date.slice(0, 4) } : {}),
  })) as Testimonial[];
}
