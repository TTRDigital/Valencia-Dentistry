import { redirects } from "../../redirects.ts";

/** The site's own one-part routes. */
const OWN = ["api", "cms", "og", "services", "category", "sitemap", "styleguide", "tmj-treatments", "feed", "page", "images"];

/**
 * Addresses a new page (contentPage) may never use: the site's own routes and
 * the first part of every redirect source, patterns included ("/author/:slug*"
 * reserves "author"), because a redirect answers before any page does.
 */
export const RESERVED: ReadonlySet<string> = new Set([...OWN, ...redirects.map((r) => r.source.split("/")[1] ?? "").filter((s) => /^[a-z0-9._-]+$/i.test(s)).map((s) => s.toLowerCase())]);

export const isReserved = (slug: string): boolean => RESERVED.has(slug.toLowerCase());
