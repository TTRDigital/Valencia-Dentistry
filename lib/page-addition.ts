import { toMarkdown, type PtBlock } from "./portable.ts";

/**
 * An addition to one of the site's built-in pages (Sanity type "pageAddition", sanity/schemaTypes/pageAddition.ts), keyed by
 * the page's address: the same contract as Alpha's site, which TTR OS writes after Kia approves a page change (TTR-3812, TTR-5678).
 * The page keeps its own copy. A published addition can replace the H1, change one sentence of the opening words ("from" to
 * "to", only when "from" is found), put a new first sentence in front of them, and add sections before the page's closing call
 * to action and questions. With no published addition nothing changes, so the site looks exactly the same until Kia approves one.
 * Pure (no server-only import), so node:test can run it.
 */
export type AdditionSection = { _key?: string; heading?: string; body?: PtBlock[]; bullets?: string[] };
export type PageAddition = { path: string; h1?: string; firstSentence?: { from: string; to: string }; leadSentence?: string; sections: AdditionSection[] };

/** "/services/veneers" and "services/veneers/" are both "/services/veneers/". */
export function normPath(p: unknown): string {
  const s = String(p ?? "").trim().split(/[?#]/)[0];
  if (!s) return "";
  return `/${s.replace(/^\/+|\/+$/g, "")}/`.replace(/^\/\/$/, "/");
}

const str = (x: unknown): string | undefined => (typeof x === "string" && x.trim() ? x.trim() : undefined);

/** A Sanity document as an addition, or null when it is not one or changes nothing. */
export function cleanAddition(raw: unknown): PageAddition | null {
  const d = (raw ?? {}) as Record<string, unknown>;
  const path = normPath(d.path);
  if (!path) return null;
  const fs = (d.firstSentence ?? {}) as Record<string, unknown>;
  const from = str(fs.from), to = str(fs.to);
  const sections = (Array.isArray(d.sections) ? d.sections : []).map((x) => {
    const s = (x ?? {}) as Record<string, unknown>;
    const body = Array.isArray(s.body) ? (s.body as PtBlock[]) : undefined;
    const bullets = Array.isArray(s.bullets) ? s.bullets.map(str).filter((b): b is string => !!b) : undefined;
    return { _key: str(s._key), heading: str(s.heading), body, bullets } as AdditionSection;
  }).filter((s) => s.heading || s.body?.length || s.bullets?.length);
  const a: PageAddition = { path, h1: str(d.h1), firstSentence: from && to ? { from, to } : undefined, leadSentence: str(d.leadSentence), sections };
  return a.h1 || a.firstSentence || a.leadSentence || a.sections.length ? a : null;
}

/**
 * The opening words with the addition applied. `texts` are the page's opening texts in reading order (the banner's lead,
 * then the first paragraphs). firstSentence changes the first text that has "from" (once); leadSentence goes in front of
 * the first non-empty text. Texts it does not touch come back as they were.
 */
export function applyOpening(texts: (string | undefined)[], a: PageAddition | null): (string | undefined)[] {
  if (!a) return texts;
  const out = [...texts];
  if (a.firstSentence) {
    const i = out.findIndex((t) => !!t && t.includes(a.firstSentence!.from));
    if (i >= 0) out[i] = out[i]!.replace(a.firstSentence.from, a.firstSentence.to);
  }
  if (a.leadSentence) {
    const i = out.findIndex((t) => !!t && t.trim().length > 0);
    if (i >= 0 && !out[i]!.startsWith(a.leadSentence)) out[i] = `${a.leadSentence} ${out[i]}`;
  }
  return out;
}

/** One added section as markdown for the site's own renderer: its words, then its bullet points. */
export function sectionMarkdown(s: AdditionSection): string {
  const body = s.body?.length ? toMarkdown(s.body, { unknown: "skip" }) : "";
  const bullets = (s.bullets ?? []).map((b) => `- ${b}`).join("\n");
  return [body, bullets].filter(Boolean).join("\n\n");
}

/** The added sections as markdown with their headings (## Heading), to append to a post's body. */
export function sectionsMarkdown(a: PageAddition | null): string {
  if (!a?.sections.length) return "";
  return a.sections.map((s) => [s.heading ? `## ${s.heading}` : "", sectionMarkdown(s)].filter(Boolean).join("\n\n")).join("\n\n");
}
