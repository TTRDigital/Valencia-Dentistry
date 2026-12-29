import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * An addition to one of the site's built-in pages (services, blog posts and the section-built pages), keyed by its address:
 * the same contract as Alpha's site, which TTR OS writes after Kia approves a page change (TTR-3812, TTR-5678). The page keeps
 * its own copy; the addition can replace its H1, change one sentence of the opening words, put a new first sentence in front
 * of them, and add sections before the page's closing call to action and questions (lib/page-addition.ts). Nothing on the live
 * page changes until the addition is published; a signed TTR OS preview shows the draft.
 */
export const contentSection = defineType({
  name: "contentSection",
  title: "Section",
  type: "object",
  fields: [
    defineField({ name: "heading", type: "string", title: "Heading" }),
    defineField({ name: "body", type: "richBody", title: "Words" }),
    defineField({ name: "bullets", type: "array", title: "Bullet points", of: [{ type: "string" }] }),
  ],
  preview: { select: { title: "heading" } },
});

export const pageAddition = defineType({
  name: "pageAddition",
  title: "Page addition",
  type: "document",
  fields: [
    defineField({
      name: "path",
      title: "Page address",
      type: "string",
      description: "The existing page this adds to, e.g. /services/cosmetic-dentistry/veneers/. It never creates a page.",
      validation: (r) => r.required().regex(/^\/([a-z0-9-]+\/)*$/, { name: "lowercase address with slashes" }),
    }),
    defineField({ name: "h1", title: "New main heading (optional)", type: "string", description: "Replaces the page's H1 text. Leave empty to keep it." }),
    defineField({
      name: "firstSentence",
      title: "Change one sentence in the opening words (optional)",
      type: "object",
      description: "The exact text in “From” becomes “To”. If “From” is not found on the page, nothing changes.",
      fields: [defineField({ name: "from", title: "From", type: "text", rows: 2 }), defineField({ name: "to", title: "To", type: "text", rows: 2 })],
    }),
    defineField({ name: "leadSentence", title: "New first sentence (optional)", type: "text", rows: 2, description: "Shown in front of the page's opening words, which stay." }),
    defineField({ name: "sections", title: "Added sections", type: "array", of: [defineArrayMember({ type: "contentSection" })], description: "Shown before the page's closing call to action and questions." }),
  ],
  orderings: [{ title: "Address", name: "path", by: [{ field: "path", direction: "asc" }] }],
  preview: { select: { title: "path", subtitle: "h1" } },
});
