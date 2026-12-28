/**
 * SEO fields kept in this repo instead of the CMS (seo/overrides.json): title, description, canonical, structured data
 * and missing alt text, by page address. TTR OS writes the file by pull request; an empty file changes nothing.
 * Never the words, pictures or layout on a page.
 */
import file from "../seo/overrides.json" with { type: "json" };
import { pageKey } from "./page-key.ts";

type Node = Record<string, unknown>;
export type SeoOverride = {
  title?: string;
  description?: string;
  canonical?: string;
  /** All of the page's structured data as one JSON text: printed in place of every block the site prints on that page. */
  jsonLd?: string;
  /** Alt text by picture address, as the page prints it (or as the CMS stores it). */
  alt?: Record<string, string>;
};
export type SeoOverrides = { version: number; note?: string; pages: Record<string, SeoOverride> };

export const overrides: SeoOverrides = file;

/** The page's entry, with or without the slash at the end of its address. */
export function overrideFor(path: string, from: SeoOverrides = overrides): SeoOverride {
  const key = pageKey(path);
  return Object.entries(from.pages).find(([p]) => pageKey(p) === key)?.[1] ?? {};
}

const typed = (n: unknown): boolean => !!n && typeof n === "object" && !Array.isArray(n) && (n as Node)["@type"] != null;

/** A block names its type itself, or holds an @graph whose every node does. */
function validBlock(b: unknown): boolean {
  if (!b || typeof b !== "object" || Array.isArray(b)) return false;
  const g = (b as Node)["@graph"];
  if (Array.isArray(g)) return g.length > 0 && g.every(typed);
  return typed(b);
}

/** The structured data an entry holds, or null when it has none or it isn't valid: the page then keeps its own. */
export function overrideSchema(entry: SeoOverride): Node | Node[] | null {
  if (!entry.jsonLd) return null;
  try {
    const v: unknown = JSON.parse(entry.jsonLd);
    const blocks = Array.isArray(v) ? v : [v];
    return blocks.length && blocks.every(validBlock) ? (v as Node | Node[]) : null;
  } catch {
    return null;
  }
}

/** The pages (as pageKey) whose structured data comes from the file, so the site's own blocks stay off them. */
export const pagesWithSchema = (from: SeoOverrides = overrides): string[] =>
  Object.entries(from.pages).flatMap(([path, entry]) => (overrideSchema(entry) ? [pageKey(path)] : []));

/**
 * The same picture under any of its addresses: with or without the site's address in front, and as next/image prints it
 * (/_next/image?url=...). Sanity's own picture addresses keep their host.
 */
export function pictureKey(src: string): string {
  let s = src.trim();
  const m = s.match(/^(?:https?:\/\/[^/]+)?\/_next\/image\?(.*)$/);
  if (m) s = new URLSearchParams(m[1]).get("url") ?? s;
  if (/^https?:\/\/cdn\.sanity\.io\//.test(s)) return s.replace(/[?#].*$/, "");
  return s.replace(/^https?:\/\/[^/]+/, "").replace(/[?#].*$/, "");
}

/** Every alt text in the file, by picture key. By picture, not by page: the text says what the photo shows, wherever it is used. */
const altTexts = (from: SeoOverrides) =>
  new Map(Object.values(from.pages).flatMap((e) => Object.entries(e.alt ?? {}).map(([src, alt]) => [pictureKey(src), alt] as const)));
const fileAlts = altTexts(overrides);

/**
 * The alt text for a picture: its own when it has one (a picture's own alt text always stays), else the file's for any of
 * the addresses given (as stored, as printed), else "".
 */
export function altFor(own: string | null | undefined, srcs: (string | undefined)[], from?: SeoOverrides): string {
  if (own) return own;
  const texts = from ? altTexts(from) : fileAlts;
  if (!texts.size) return own ?? "";
  for (const s of srcs) {
    const hit = s ? texts.get(pictureKey(s)) : undefined;
    if (hit) return hit;
  }
  return own ?? "";
}
