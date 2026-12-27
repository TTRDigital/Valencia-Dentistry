import type { MetadataRoute } from "next";
import { getContentPages, getLegalPages, getPages, getPosts, getServices } from "@/lib/content";
import { dateOrUndefined } from "@/lib/content/normalize";
import { absoluteUrl } from "@/lib/site";

const STATIC: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/services/", priority: 0.9, changeFrequency: "monthly" },
  { path: "/category/blogs/", priority: 0.7, changeFrequency: "weekly" },
];

/**
 * Built on every request. As a static file, the live site kept serving the copy made at deploy time,
 * so pages published later were never listed. The content itself is still cached (lib/content/sanity.ts).
 */
export const dynamic = "force-dynamic";

/** Only real dates are given: "now" would tell Google on every visit that every page has just changed. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [services, posts, pages, legal, added] = await Promise.all([getServices(), getPosts(), getPages(), getLegalPages(), getContentPages()]);
  const rows: MetadataRoute.Sitemap = STATIC.map((s) => ({ url: absoluteUrl(s.path), priority: s.priority, changeFrequency: s.changeFrequency }));
  const listed = new Set(STATIC.map((s) => s.path));
  for (const p of pages) if (!listed.has(p.path) && !p.seo.noindex) rows.push({ url: absoluteUrl(p.path), priority: 0.8, changeFrequency: "monthly" });
  for (const s of services) rows.push({ url: absoluteUrl(s.path), priority: 0.8, changeFrequency: "monthly" });
  for (const l of legal) if (!l.seo.noindex) rows.push({ url: absoluteUrl(l.path), priority: 0.3, changeFrequency: "yearly" });
  for (const p of posts) rows.push({ url: absoluteUrl(p.path), lastModified: dateOrUndefined(p.dateModified) ?? dateOrUndefined(p.datePublished), priority: 0.6, changeFrequency: "monthly" });
  // New pages made in Sanity, unless a built-in page, legal page or post already has the address (that one is shown, see app/[slug]/page.tsx).
  const taken = new Set(rows.map((r) => r.url));
  for (const p of added) if (!p.seo?.noindex && !taken.has(absoluteUrl(p.path))) rows.push({ url: absoluteUrl(p.path), lastModified: dateOrUndefined(p.updated), priority: 0.6, changeFrequency: "monthly" });
  return rows;
}
