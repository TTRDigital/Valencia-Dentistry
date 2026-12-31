import "server-only";
import { draftMode } from "next/headers";
import { cache } from "react";
import { sanityConfigured } from "@/sanity/env";
import type { BeforeAfterCase, ContentPage, LegalPage, Navigation, Page, Person, Post, Service, Testimonial } from "../types";
import { local } from "./local";
import { isReserved } from "./reserved";
import { fromSanity } from "./sanity";
import { cleanAddition, normPath, type PageAddition } from "../page-addition.ts";
import { applySwaps, swapsFromCms, NO_SWAPS, type Swaps } from "@/lib/photo-swaps";
import { swapsDoc } from "./sanity";

/**
 * Content accessors. When the Sanity project is configured (sanity/env.ts)
 * and reachable, documents come from the CMS; otherwise, and for any
 * document the CMS does not have yet, the built-in JSON in content/ is used,
 * so the site looks the same before, during and after the seed.
 *
 * Visitors see published documents only. In draft preview (a signed TTR OS
 * link, app/api/preview) drafts are laid over the published documents, and
 * over the built-in ones by slug/id, so a single scratch draft renders in
 * place without the rest of the collection disappearing before the seed.
 * Every accessor is memoized per request (React cache).
 */
export const isPreview = cache(async (): Promise<boolean> => {
  try {
    return (await draftMode()).isEnabled;
  } catch {
    return false; // outside a request (generateStaticParams, build)
  }
});

const keyOf = (d: unknown): string | undefined => {
  const o = d as { slug?: unknown; id?: unknown; _id?: unknown };
  const k = o?.slug ?? o?.id ?? o?._id;
  return typeof k === "string" ? k : undefined;
};

/** Sanity documents win; built-in documents the CMS does not have are kept, in their place. */
function overlay<T>(cms: T[], builtIn: T[]): T[] {
  const byKey = new Map(cms.map((d) => [keyOf(d), d] as const).filter(([k]) => k));
  const used = new Set<string>();
  const out = builtIn.map((d) => {
    const k = keyOf(d);
    const hit = k ? byKey.get(k) : undefined;
    if (hit && k) used.add(k);
    return hit ?? d;
  });
  return [...out, ...cms.filter((d) => !used.has(keyOf(d) ?? ""))];
}

/**
 * For visitors: Sanity's documents in Sanity's order, plus any built-in
 * document Sanity does not have. With an empty dataset or a fully seeded one
 * this changes nothing. It matters in between: one post published by TTR OS
 * before the seed must not make the 30 built-in posts disappear, so a
 * built-in address is never lost. (To retire a built-in document, remove its
 * file in content/.)
 */
function keepBuiltIn<T>(name: string, cms: T[], builtIn: T[]): T[] {
  if (name === "navigation") return cms; // one document, not a list
  const have = new Set(cms.map(keyOf));
  const missing = builtIn.filter((d) => !have.has(keyOf(d)));
  if (!missing.length) return cms;
  const all = [...cms, ...missing];
  if (name === "posts") (all as { datePublished?: string }[]).sort((a, b) => ((a.datePublished ?? "") < (b.datePublished ?? "") ? 1 : -1));
  return all;
}

async function collection<T>(name: keyof typeof local, fallback: () => T[]): Promise<T[]> {
  if (sanityConfigured) {
    const preview = await isPreview();
    try {
      const docs = await fromSanity<T>(name, preview);
      if (docs && docs.length) return preview ? overlay(docs, fallback()) : keepBuiltIn(name, docs, fallback());
    } catch (err) {
      console.warn(`[content] Sanity unavailable for ${name}, using built-in content:`, (err as Error).message);
    }
  }
  return fallback();
}

export const getServices = cache(() => collection<Service>("services", local.services));
export const getPosts = cache(() => collection<Post>("posts", local.posts));
export const getPages = cache(() => collection<Page>("pages", local.pages));
export const getLegalPages = cache(() => collection<LegalPage>("legal", local.legal));
export const getPeople = cache(() => collection<Person>("people", local.people));
export const getTestimonials = cache(() => collection<Testimonial>("testimonials", local.testimonials));
export const getCases = cache(() => collection<BeforeAfterCase>("cases", local.cases));
export const getNavigation = cache(async (): Promise<Navigation> => (await collection<Navigation>("navigation", () => [local.navigation()]))[0]);

/**
 * New pages made in Sanity (type "contentPage"). There is no built-in copy:
 * with no such document, or with Sanity unreachable, the list is empty and
 * nothing new answers.
 */
export const getContentPages = cache(async (): Promise<ContentPage[]> => {
  if (!sanityConfigured) return [];
  try {
    return ((await fromSanity<ContentPage>("contentPages", await isPreview())) ?? []).filter((p) => !isReserved(p.slug));
  } catch (err) {
    console.warn("[content] Sanity unavailable for contentPages:", (err as Error).message);
    return [];
  }
});
export async function getContentPage(slug: string) {
  return (await getContentPages()).find((p) => p.slug === slug);
}

export async function getService(slug: string) {
  return (await getServices()).find((s) => s.slug === slug);
}
export async function getServiceByPath(path: string) {
  return (await getServices()).find((s) => s.path === path);
}
export async function getPost(slug: string) {
  return (await getPosts()).find((p) => p.slug === slug);
}
export async function getPage(slug: string) {
  return (await getPages()).find((p) => p.slug === slug);
}
export async function getLegalPage(slug: string) {
  return (await getLegalPages()).find((p) => p.slug === slug);
}
export async function getDoctor() {
  return (await getPeople())[0];
}

/**
 * Additions to built-in pages (type "pageAddition", written by TTR OS after Kia approves a page change; TTR-5678). There is no
 * built-in copy: with none, or with Sanity unreachable, every page renders exactly as before. Visitors see published additions
 * only; a signed TTR OS preview sees the drafts.
 */
export const getAdditions = cache(async (): Promise<PageAddition[]> => {
  if (!sanityConfigured) return [];
  try {
    return ((await fromSanity<unknown>("additions", await isPreview())) ?? []).map(cleanAddition).filter((a): a is PageAddition => !!a);
  } catch (err) {
    console.warn("[content] Sanity unavailable for page additions:", (err as Error).message);
    return [];
  }
});
/** The newest addition for a page's address, or null. */
export async function getAddition(path: string): Promise<PageAddition | null> {
  const p = normPath(path);
  return (await getAdditions()).find((a) => a.path === p) ?? null;
}

/* ---------- Photo and word swaps (TTR-6226) ---------- */

/** A built-in page's photo and word swaps (lib/photo-swaps.ts), published only. None when Sanity has none or can't be reached: the page shows as it is. */
export const getSwaps = cache(async (path: string): Promise<Swaps> => {
  const raw = await swapsDoc(path);
  return raw ? swapsFromCms(raw, (v) => (typeof v.src === "string" && v.src ? { src: v.src, alt: typeof v.alt === "string" ? v.alt : "", width: Number(v.width) || undefined, height: Number(v.height) || undefined } : null)) : NO_SWAPS;
});
/** The page's own content with its swaps applied, for what the page shows. Never used for metadata or JSON-LD, which keep the built-in copy. */
export async function swapped<T>(path: string, value: T): Promise<T> {
  return applySwaps(value, await getSwaps(path));
}
