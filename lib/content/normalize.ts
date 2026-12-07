import { toMarkdown } from "../portable.ts";
import type { ContentPage, Post } from "../types.ts";

/**
 * Documents written by TTR OS's engine (or typed by hand in /cms) can be
 * thinner than the seeded ones: the slug may be a Sanity slug object
 * ({ current }) or a plain string, the SEO title and description may sit in
 * an `seo` object, and lists may be missing. These helpers bring every shape
 * to the one the views expect, so a thin draft renders instead of answering
 * 404 or breaking the page. A complete (seeded) document comes out unchanged.
 */
type Raw = Record<string, unknown>;

const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const list = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** "/my-page/" from a slug string, a { current } slug object or a path; "" when it is not one clean part. */
export function slugOf(slug: unknown, path?: unknown): string {
  const s = str(typeof slug === "object" && slug ? (slug as { current?: unknown }).current : slug) || str(path);
  const clean = s.replace(/^\/+|\/+$/g, "");
  return SLUG.test(clean) ? clean : "";
}

/** Never drops a block silently: an unknown block type is logged (and, on a new page, shown as plain text). */
function bodyOf(d: Raw, unknown: "text" | "skip" = "skip"): string {
  const where = str(d.path) || str(d._id) || "a document";
  if (Array.isArray(d.bodyPT)) return toMarkdown(d.bodyPT as never, { unknown, onUnknown: (type) => console.warn(`[content] ${where}: block type "${type}" ${unknown === "text" ? "shown as plain text" : "not shown"}`) });
  return str(d.body);
}

export function normalizePost(d: Raw): Post | null {
  const slug = slugOf(d.slug, d.path);
  const title = str(d.title);
  if (!slug || !title) return null;
  const seo = (d.seo && typeof d.seo === "object" ? d.seo : {}) as Raw;
  const description = str(d.description) || str(seo.description);
  const datePublished = str(d.datePublished) || str(d._createdAt) || str(d._updatedAt) || new Date(0).toISOString();
  return {
    ...(d as unknown as Post),
    slug,
    path: `/${slug}/`,
    title,
    seoTitle: str(d.seoTitle) || str(seo.title),
    description,
    excerpt: str(d.excerpt) || description,
    category: (str(d.category) || "Patient Guides") as Post["category"],
    tags: list<string>(d.tags),
    datePublished,
    dateModified: str(d.dateModified) || datePublished,
    author: str(d.author),
    image: str(d.image),
    imageAlt: str(d.imageAlt),
    keyTakeaways: list<string>(d.keyTakeaways),
    body: bodyOf(d),
    faq: list<Post["faq"][number]>(d.faq),
    relatedServices: list<string>(d.relatedServices),
    relatedPosts: list<string>(d.relatedPosts),
  };
}

/** Parses the optional JSON-LD text of a new page; anything that is not valid JSON objects is left out. */
export function parseStructuredData(text: unknown): Record<string, unknown>[] {
  if (!str(text)) return [];
  try {
    const v = JSON.parse(text as string) as unknown;
    return (Array.isArray(v) ? v : [v]).filter((x): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x));
  } catch {
    return [];
  }
}

export function normalizeContentPage(d: Raw): ContentPage | null {
  const slug = slugOf(d.slug, d.path);
  const title = str(d.title);
  if (!slug || !title) return null;
  const seo = (d.seo && typeof d.seo === "object" ? d.seo : {}) as ContentPage["seo"];
  const image = d.image as ContentPage["image"];
  return {
    slug,
    path: `/${slug}/`,
    title,
    intro: str(d.intro) || undefined,
    image: image && typeof image === "object" && str(image.src) ? { ...image, alt: str(image.alt) } : undefined,
    body: bodyOf(d, "text"),
    structuredData: parseStructuredData(d.structuredData),
    seo,
    updated: str(d._updatedAt) || undefined,
  };
}

/** A Date for the sitemap, or undefined when the text is missing or not a date (an invalid date would break the sitemap). */
export function dateOrUndefined(text: unknown): Date | undefined {
  if (!str(text)) return undefined;
  const d = new Date(text as string);
  return Number.isNaN(d.getTime()) ? undefined : d;
}
