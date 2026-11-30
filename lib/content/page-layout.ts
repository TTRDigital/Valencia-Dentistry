import { inlineText, type Block } from "../markdown.ts";

/**
 * Layout helpers for the TTR OS page template (components/ContentPageView.tsx).
 * Pure: they only rearrange the page's own text into the site's section
 * blocks and pick existing service pages to link to. No words are added.
 */

export type PageGroup = {
  /** The section's H2 (absent for the text before the first H2). */
  heading?: Extract<Block, { t: "heading" }>;
  blocks: Block[];
  kind: "text" | "faq" | "book";
};

/**
 * The opening band: text before the first H2 together with the first text section after it, so a
 * short opening line still fills the space beside the practice photo. Returns the blocks to show
 * (the section's H2 kept in place) and the groups it used.
 */
export function openingBlocks(groups: PageGroup[]): { blocks: Block[]; used: PageGroup[] } {
  const first = groups.find((g) => g.kind === "text");
  if (!first) return { blocks: [], used: [] };
  if (first.heading) return { blocks: [first.heading, ...first.blocks], used: [first] };
  const next = groups[groups.indexOf(first) + 1];
  if (next?.kind === "text" && next.heading) return { blocks: [...first.blocks, next.heading, ...next.blocks], used: [first, next] };
  return { blocks: first.blocks, used: [first] };
}

export type FaqEntry = { q: Extract<Block, { t: "heading" }>; a: Block[] };

const FAQ_HEADING = /\b(faq|faqs|frequently asked|questions)\b/i;
const BOOK_HEADING = /\b(book|booking|schedul\w*|appointments?|next steps?|get started|visit us|contact us)\b/i;

/** Splits the body at its H2s. A question section (H3 per question) becomes "faq"; a closing booking section becomes "book". */
export function groupSections(blocks: Block[]): PageGroup[] {
  const groups: PageGroup[] = [];
  for (const b of blocks) {
    if (b.t === "heading" && b.level === 2) groups.push({ heading: b, blocks: [], kind: "text" });
    else if (groups.length) groups[groups.length - 1].blocks.push(b);
    else groups.push({ blocks: [b], kind: "text" });
  }
  for (const g of groups) {
    const title = g.heading ? inlineText(g.heading.children) : "";
    if (g.heading && FAQ_HEADING.test(title) && faqEntries(g.blocks).length >= 2) g.kind = "faq";
  }
  // The closing section (the last one apart from a question section) can carry the call to book.
  const rest = groups.filter((g) => g.kind !== "faq");
  const last = rest[rest.length - 1];
  if (last?.heading && last.kind === "text" && rest.length > 1 && BOOK_HEADING.test(inlineText(last.heading.children)) && !last.blocks.some((b) => b.t === "table")) last.kind = "book";
  return groups;
}

/** Questions (H3 or H4) with the blocks under each. Text before the first question is not part of any entry. */
export function faqEntries(blocks: Block[]): FaqEntry[] {
  const out: FaqEntry[] = [];
  for (const b of blocks) {
    if (b.t === "heading" && b.level > 2) out.push({ q: b, a: [] });
    else if (out.length) out[out.length - 1].a.push(b);
  }
  return out.filter((e) => e.a.length > 0);
}

/** Blocks before the first question of a FAQ section (an intro line), kept above the accordion. */
export function faqLead(blocks: Block[]): Block[] {
  const i = blocks.findIndex((b) => b.t === "heading" && b.level > 2);
  return i < 0 ? blocks : blocks.slice(0, i);
}

type ServiceLike = { slug: string; name: string; path: string; parentPath: string };

const STOP = new Set(["a", "an", "and", "the", "of", "for", "in", "to", "what", "how", "they", "them", "is", "are", "know", "ask", "first", "guide", "readers", "explained", "expect", "work", "your", "you", "valencia", "santa", "clarita", "newhall", "saugus", "castaic", "canyon", "country", "stevenson", "ranch", "near", "me", "ca", "dental", "dentist", "dentistry", "choose", "questions", "best", "cost", "page"]);
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter((w) => w && !STOP.has(w)).map((w) => (w.length > 3 ? w.replace(/s$/, "") : w));

/**
 * Existing service pages that share the page's subject words (title and address), best match first.
 * Full-arch pages also match All-on-4. With no match, the main treatment categories are shown.
 */
export function relatedServices<S extends ServiceLike>(page: { title: string; slug: string }, services: S[], max = 3): S[] {
  const mine = new Set([...words(page.title), ...words(page.slug)]);
  if (mine.has("arch") || mine.has("x")) mine.add("all").add("4");
  const scored = services
    .map((s) => {
      const theirs = new Set([...words(s.name), ...words(s.slug)]);
      let n = 0;
      for (const w of theirs) if (mine.has(w)) n += 1;
      return { s, n };
    })
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.s.path.split("/").length - b.s.path.split("/").length);
  const picked = scored.slice(0, max).map((x) => x.s);
  if (picked.length) return picked;
  return services.filter((s) => s.parentPath === "/services/").slice(0, max);
}
