import type { Page, Post, Service } from "../types";
import { applyOpening, sectionMarkdown, sectionsMarkdown, type PageAddition } from "../page-addition.ts";

/**
 * A built-in page with its published addition applied (lib/page-addition.ts; TTR-5678). Each returns a copy; with no addition
 * the page comes back unchanged. The SEO title and description are never touched here (they come from the page's SEO fields).
 */

/** A service page: the H1 in the banner; the opening words are the banner's lead, then the overview paragraphs. */
export function serviceWithAddition(s: Service, a: PageAddition | null): Service {
  if (!a) return s;
  const leadIsSubtitle = !!s.hero.subtitle && s.hero.subtitle !== s.name;
  const paragraphs = s.intro.paragraphs.length ? s.intro.paragraphs : [];
  const texts = [leadIsSubtitle ? s.hero.subtitle : s.hero.text, ...paragraphs, s.understanding.intro];
  const out = applyOpening(texts, a);
  const hero = { ...s.hero, h1: a.h1 ?? s.hero.h1, ...(leadIsSubtitle ? { subtitle: out[0] ?? s.hero.subtitle } : { text: out[0] ?? s.hero.text }) };
  const intro = { ...s.intro, paragraphs: paragraphs.map((p, i) => out[1 + i] ?? p) };
  const understanding = { ...s.understanding, intro: out[1 + paragraphs.length] ?? s.understanding.intro };
  return { ...s, hero, intro, understanding };
}

/** A blog post: the H1 (shown in the post's header; the SEO title stays), the opening words are the excerpt then the body,
 *  and the added sections come at the end of the body (before the post's questions). */
export function postWithAddition(p: Post, a: PageAddition | null): Post & { h1?: string } {
  if (!a) return p;
  const [excerpt, body] = applyOpening([p.excerpt, p.body], a);
  const more = sectionsMarkdown(a);
  return { ...p, h1: a.h1, excerpt: excerpt ?? p.excerpt, body: more ? `${body ?? p.body}\n\n${more}` : (body ?? p.body) };
}

/** A section-built page (home, about ...): the H1 is the first banner's heading; the opening words are that banner's lead,
 *  then the first text section; the added sections go before the closing call to action, questions, visit and form. */
export function pageWithAddition(page: Page, a: PageAddition | null): Page {
  if (!a) return page;
  const sections = page.sections.map((s) => ({ ...s })) as Page["sections"];
  const hero = sections.find((s) => s._type === "hero") as Extract<Page["sections"][number], { _type: "hero" }> | undefined;
  const text = sections.find((s) => s._type === "richText") as Extract<Page["sections"][number], { _type: "richText" }> | undefined;
  if (hero && a.h1) hero.heading = a.h1;
  const [lead, body] = applyOpening([hero?.lead, text?.body], a);
  if (hero && lead !== undefined) hero.lead = lead;
  if (text && body !== undefined) text.body = body;
  const [main, closing] = splitClosing(sections);
  return { ...page, sections: [...main, ...additionSections(a), ...closing] as Page["sections"] };
}

/** The added sections as the site's own text sections (the plain richText layout, with no panel), for the views to render. */
export function additionSections(a: PageAddition | null): { _type: "richText"; heading?: string; body: string; narrow: false }[] {
  return (a?.sections ?? []).map((s) => ({ _type: "richText" as const, heading: s.heading, body: sectionMarkdown(s), narrow: false as const })).filter((s) => s.heading || s.body);
}

/** Where added sections go on a section-built page: before the closing run of call to action, questions, visit and form. */
export function splitClosing<T extends { _type: string }>(sections: T[]): [T[], T[]] {
  const closing = new Set(["cta", "ctaBanner", "faq", "visit", "form"]);
  let i = sections.length;
  while (i > 0 && closing.has(sections[i - 1]._type)) i--;
  return [sections.slice(0, i), sections.slice(i)];
}
