import "server-only";
import { createClient, type SanityClient } from "next-sanity";
import { apiVersion, dataset, projectId, sanityConfigured } from "@/sanity/env";
import { normalizeContentPage, normalizePost } from "./normalize.ts";

/** True when draft preview can read drafts (the Viewer token is set on the Vercel project). */
export const canReadDrafts = (): boolean => !!process.env.SANITY_READ_TOKEN;

/**
 * Reads from Sanity. Documents are stored in the same shape as the built-in
 * JSON (see sanity/schemaTypes), except images (Sanity assets, resolved to
 * URLs here) and post bodies (Portable Text, converted back to the same
 * markdown model the renderer uses).
 *
 * Visitors get published content only: the public dataset through the CDN,
 * cached for 5 minutes and refreshed at once by the publish webhook
 * (/api/revalidate, tag "sanity"). Drafts are read only in draft preview
 * (/api/preview, a signed TTR OS link), with SANITY_READ_TOKEN, uncached.
 */
export const client = sanityConfigured ? createClient({ projectId, dataset, apiVersion, useCdn: true, perspective: "published" }) : null;

let draftClient: SanityClient | null = null;
function previewClient(): SanityClient | null {
  const token = process.env.SANITY_READ_TOKEN;
  if (!client || !token) return null;
  return (draftClient ??= client.withConfig({ useCdn: false, token, perspective: "drafts" }));
}

const IMG = `{ "src": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height, "blurDataURL": asset->metadata.lqip, alt }`;

const QUERIES: Record<string, string> = {
  services: `*[_type == "service" && !(_id in path("drafts.**"))] | order(name asc) { ..., hero { ..., image ${IMG} }, understanding { ..., image ${IMG} }, why { ..., cards[] { ..., image ${IMG} } }, candidate { ..., image ${IMG} } }`,
  posts: `*[_type == "post" && !(_id in path("drafts.**"))] | order(datePublished desc) { ..., "image": coalesce(photo.asset->url, image.asset->url, image), "imageAlt": coalesce(photo.alt, image.alt, imageAlt), "bodyPT": body, "body": "" }`,
  contentPages: `*[_type == "contentPage" && !(_id in path("drafts.**"))] | order(_createdAt asc) { ..., image ${IMG}, seo { ..., ogImage ${IMG} }, "bodyPT": body, "body": "" }`,
  pages: `*[_type == "page" && !(_id in path("drafts.**"))] { ..., sections[] { ..., image ${IMG}, images[] ${IMG} } }`,
  legal: `*[_type == "legalPage" && !(_id in path("drafts.**"))] { ... }`,
  people: `*[_type == "person" && !(_id in path("drafts.**"))] | order(order asc) { ..., image ${IMG} }`,
  testimonials: `*[_type == "testimonial" && !(_id in path("drafts.**"))] | order(order asc) { ..., "id": coalesce(id, _id), avatar ${IMG} }`,
  cases: `*[_type == "beforeAfterCase" && !(_id in path("drafts.**"))] | order(order asc) { ..., "id": coalesce(id, _id), before ${IMG}, after ${IMG} }`,
  navigation: `*[_type == "navigation" && _id == "navigation"] { ... }`,
  // Additions to built-in pages (sanity/schemaTypes/pageAddition.ts), newest first; lib/page-addition.ts applies them.
  additions: `*[_type == "pageAddition" && !(_id in path("drafts.**"))] | order(_updatedAt desc) { path, h1, firstSentence, leadSentence, sections }`,
};

export async function fromSanity<T>(name: string, drafts = false): Promise<T[] | null> {
  const q = QUERIES[name];
  if (!client || !q) return null;
  const preview = drafts ? previewClient() : null;
  const docs = preview
    ? await preview.fetch<Record<string, unknown>[]>(q, {}, { cache: "no-store" })
    : await client.fetch<Record<string, unknown>[]>(q, {}, { next: { revalidate: 300, tags: ["sanity", name] } });
  // Posts and new pages may be thin (written by TTR OS's engine): bring them to the shape the views expect, and drop any without a title or a clean slug.
  if (name === "posts") return docs.map(normalizePost).filter(Boolean) as T[];
  if (name === "contentPages") return docs.map(normalizeContentPage).filter(Boolean) as T[];
  return docs as T[];
}

/** A built-in page's photoSwaps document (lib/photo-swaps.ts; TTR-6226), published only, or null. */
export async function swapsDoc(path: string): Promise<Record<string, unknown> | null> {
  if (!client) return null;
  return client.fetch<Record<string, unknown> | null>(`*[_type == "photoSwaps" && path == $path && !(_id in path("drafts.**"))][0]{"swaps": swaps[]{_key, from, "image": image${IMG}}, textSwaps}`,
    { path }, { next: { revalidate: 300, tags: ["sanity", "photoSwaps"] } }).catch(() => null);
}
