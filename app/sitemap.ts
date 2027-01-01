import type { MetadataRoute } from "next";
import { getContentPages, getLegalPages, getPages, getPosts, getServices } from "@/lib/content";
import { dateOrUndefined } from "@/lib/content/normalize";
import { absoluteUrl } from "@/lib/site";

// Rebuilt at most once an hour (TTR-5678): built only at deploy time, pages published in Sanity since the last deploy
// (e.g. /how-to-choose-an-implant-dentist/) were missing from the live sitemap.
export const revalidate = 3600;

const STATIC: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/services/", priority: 0.9, changeFrequency: "monthly" },
  { path: "/category/blogs/", priority: 0.7, changeFrequency: "weekly" },
  // The HTML sitemap page is linked from every footer and is indexable.
  { path: "/sitemap/", priority: 0.3, changeFrequency: "monthly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [services, posts, pages, legal, added] = await Promise.all([getServices(), getPosts(), getPages(), getLegalPages(), getContentPages()]);
  const now = new Date();
  const rows: MetadataRoute.Sitemap = STATIC.map((s) => ({ url: absoluteUrl(s.path), lastModified: now, priority: s.priority, changeFrequency: s.changeFrequency }));
  const listed = new Set(STATIC.map((s) => s.path));
  for (const p of pages) if (!listed.has(p.path) && !p.seo.noindex) rows.push({ url: absoluteUrl(p.path), lastModified: now, priority: 0.8, changeFrequency: "monthly" });
  for (const s of services) rows.push({ url: absoluteUrl(s.path), lastModified: now, priority: 0.8, changeFrequency: "monthly" });
  for (const l of legal) if (!l.seo.noindex) rows.push({ url: absoluteUrl(l.path), lastModified: now, priority: 0.3, changeFrequency: "yearly" });
  for (const p of posts) rows.push({ url: absoluteUrl(p.path), lastModified: dateOrUndefined(p.dateModified) ?? dateOrUndefined(p.datePublished), priority: 0.6, changeFrequency: "monthly" });
  // New pages made in Sanity, unless a built-in page, legal page or post already has the address (that one is shown, see app/[slug]/page.tsx).
  const taken = new Set(rows.map((r) => r.url));
  for (const p of added) if (!p.seo?.noindex && !taken.has(absoluteUrl(p.path))) rows.push({ url: absoluteUrl(p.path), lastModified: dateOrUndefined(p.updated) ?? now, priority: 0.6, changeFrequency: "monthly" });
  return rows;
}
