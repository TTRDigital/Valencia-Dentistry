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
  const rows: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();
  // The first to have an address keeps it, also when it is noindex: that is the page shown there. A document without an address is skipped, so it can't break the file.
  const add = (path: string | undefined, noindex: boolean | undefined, row: Omit<MetadataRoute.Sitemap[number], "url">) => {
    if (!path || seen.has(path)) return;
    seen.add(path);
    if (!noindex) rows.push({ url: absoluteUrl(path), ...row });
  };
  for (const { path, ...row } of STATIC) add(path, false, row);
  for (const p of pages) add(p.path, p.seo?.noindex, { priority: 0.8, changeFrequency: "monthly" });
  for (const s of services) add(s.path, s.seo?.noindex, { priority: 0.8, changeFrequency: "monthly" });
  for (const l of legal) add(l.path, l.seo?.noindex, { priority: 0.3, changeFrequency: "yearly" });
  for (const p of posts) add(p.path, false, { lastModified: dateOrUndefined(p.dateModified) ?? dateOrUndefined(p.datePublished), priority: 0.6, changeFrequency: "monthly" });
  // New pages made in Sanity come last: a built-in page, legal page or post is shown first at the same address (app/[slug]/page.tsx).
  for (const p of added) add(p.path, p.seo?.noindex, { lastModified: dateOrUndefined(p.updated), priority: 0.6, changeFrequency: "monthly" });
  return rows;
}
