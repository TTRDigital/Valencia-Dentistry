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
 * How the opening words are compared (TTR-6087, as on Alpha, #49). TTR OS reads the sentence off the live page, so it arrives as the visitor reads it:
 * entities decoded, spaces collapsed, quotes as printed, and no markdown. The page's own text is markdown, so a sentence with a link or bold words in it
 * ("[bone grafting](/services/...)") never matched. Both sides are compared as: markdown links read as their words, bold and italic markers left out,
 * entities decoded, any run of spaces (non-breaking ones too) as one, curly quotes straight. Letters, words and punctuation must still match exactly.
 */
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", rsquo: "\u2019", lsquo: "\u2018", rdquo: "\u201D", ldquo: "\u201C", ndash: "\u2013", mdash: "\u2014", hellip: "\u2026" };
function decodeEntity(e: string): string | null {
  if (e[1] === "#") {
    const n = /^&#x/i.test(e) ? parseInt(e.slice(3, -1), 16) : parseInt(e.slice(2, -1), 10);
    return Number.isFinite(n) && n > 0 ? String.fromCodePoint(n) : null;
  }
  return ENTITIES[e.slice(1, -1)] ?? null;
}
const QUOTES: Record<string, string> = { "\u2018": "'", "\u2019": "'", "\u201A": "'", "\u2032": "'", "\u201C": '"', "\u201D": '"', "\u201E": '"', "\u2033": '"' };
const looseChar = (ch: string) => (/\s/.test(ch) || ch === "\u00a0" ? " " : QUOTES[ch] ?? ch);
/** The loose form of some text, each loose character mapped to where it starts and ends in the original. */
function looseMap(text: string, markdown: boolean): { s: string; start: number[]; end: number[] } {
  let s = "";
  const start: number[] = [], end: number[] = [];
  // markdown: a link's "](address)" and bold or italic asterisks are skipped; the link's "[" too
  const re = markdown ? /\]\([^)\s]*\)|\*{1,3}|\[|&#?[a-zA-Z0-9]+;|[\s\S]/gu : /&#?[a-zA-Z0-9]+;|[\s\S]/gu;
  for (const m of text.matchAll(re)) {
    const raw = m[0];
    if (markdown && (/^\]\(/.test(raw) || /^\*+$/.test(raw) || raw === "[")) { if (end.length) end[end.length - 1] = m.index! + raw.length; continue; }
    const c = looseChar(raw.length > 1 && raw.startsWith("&") ? (decodeEntity(raw) ?? raw) : raw);
    if (c === " " && s.endsWith(" ")) { end[end.length - 1] = m.index! + raw.length; continue; }
    s += c; start.push(m.index!); end.push(m.index! + raw.length);
  }
  return { s, start, end };
}
/** Pure: where `from` (as read off the page) is in `text` (the page's markdown), compared loosely (above), as offsets in the markdown. Null when it isn't there. */
export function findLoose(text: string, from: string): { at: number; end: number } | null {
  const want = looseMap(from, false).s.trim();
  if (!want) return null;
  const m = looseMap(text, true);
  const i = m.s.indexOf(want);
  if (i < 0) return null;
  return { at: m.start[i], end: m.end[i + want.length - 1] };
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
    for (let i = 0; i < out.length; i++) {
      const t = out[i]; if (!t) continue;
      const hit = findLoose(t, a.firstSentence.from);
      if (hit) { out[i] = t.slice(0, hit.at) + a.firstSentence.to + t.slice(hit.end); break; }
    }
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
