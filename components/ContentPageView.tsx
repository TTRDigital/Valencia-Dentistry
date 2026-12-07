import Link from "next/link";
import type { ContentPage, SiteImage } from "@/lib/types";
import { getServices } from "@/lib/content";
import { faqEntries, faqLead, groupSections, relatedServices, TTR_DESIGN, withoutRepeatedTitle, type PageGroup } from "@/lib/content/page-layout";
import { parseMarkdown } from "@/lib/markdown";
import { breadcrumbNode, graph, JsonLd, webPageNode } from "@/lib/seo";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { CLIENT } from "@/lib/clientPhotos";
import { InlineText, MarkdownBlocks } from "@/components/blocks/Markdown";
import { PageHero, TrustRow } from "@/components/sections/Hero";
import { Icon } from "@/components/ui/Icons";
import { Container, Section } from "@/components/ui/Section";

/**
 * A new page made in Sanity (type "contentPage", written by TTR OS), styled
 * like the site's service pages (components/ServiceView.tsx, e.g.
 * /services/dental-implants/): the same photo banner with the H1, then a calm,
 * content-first layout on the warm background. Under the banner sits the
 * trust row. The text reads in one centred column with the service pages'
 * uppercase H2s: the opening answer in a subtle card, sections split by quiet
 * dividers, questions in the service pages' accordion. The service pages'
 * olive band with the booking and phone buttons comes near the end, then text
 * cards for the related service pages. No photos in the body.
 * It adds no words of its own: every line is the page's, or a line the site
 * already shows. Extra JSON-LD from the document goes through JsonLd, which
 * strips every rating and review (lib/jsonld-guard.ts).
 */

/** Rich text on the olive band, in the site's light-on-olive colours. */
const ON_OLIVE = "text-white/85 [&_strong]:text-white [&_a]:text-bronze-300 [&_a]:decoration-bronze-300/50 [&_li::marker]:text-bronze-300";
/** The service pages' H2: uppercase, in the site's heading size. */
const H2 = "scroll-mt-28 uppercase";

export async function ContentPageView({ page }: { page: ContentPage }) {
  const crumbs = [{ name: "Home", path: "/" }, { name: page.title, path: page.path }];
  const extra = page.structuredData.flatMap((d) => (Array.isArray(d["@graph"]) ? (d["@graph"] as Record<string, unknown>[]) : [d])).map((d) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== "@context")));

  const services = await getServices();
  const related = relatedServices(page, services);
  // Banner: the page's own photo, else the photo of the treatment it is about (the one its service page uses), else a treatment room.
  const hero: SiteImage = page.image ?? related[0]?.hero.image ?? CLIENT.treatmentRoom;

  const groups = groupSections(withoutRepeatedTitle(parseMarkdown(page.body), page.title));
  const book = groups.find((g) => g.kind === "book");
  const opening = groups[0] && !groups[0].heading ? groups[0] : undefined;
  const sections = groups.filter((g) => g !== opening && g !== book && g.kind === "text");
  const faq = groups.find((g) => g.kind === "faq");

  return (
    <article data-ttr-design={TTR_DESIGN}>
      <div className="reading-progress" aria-hidden="true" />

      {/* 1. The service pages' photo banner with the H1 and the call to book */}
      <PageHero crumbs={crumbs} heading={page.title} lead={page.intro} image={hero} primary={{ label: "Request an appointment", href: site.bookingUrl }} />

      {/* 2. Trust row */}
      <div className="border-b hairline bg-sand-50">
        <Container className="py-4">
          <TrustRow className="justify-center" />
        </Container>
      </div>

      {/* 3. The page's text in one calm reading column */}
      <Section className="bg-warm">
        <Container>
          <div className="mx-auto max-w-[44rem]">
            {opening && (
              <div className="rounded-lg border-l-4 border-olive-600 bg-[#f4f2ea] p-6 shadow-[0_0_0_1px_rgb(20_20_20/0.06)] sm:p-8">
                <MarkdownBlocks blocks={opening.blocks} className="text-ink-900 [&>p:first-child]:text-lg" />
              </div>
            )}
            {sections.map((g, i) => (
              <section key={i} aria-labelledby={g.heading?.id} className={cn((i > 0 || opening) && "mt-12 border-t hairline pt-12 sm:mt-14 sm:pt-14")}>
                {g.heading && <h2 id={g.heading.id} className={H2}><InlineText nodes={g.heading.children} /></h2>}
                <MarkdownBlocks blocks={g.blocks} className={g.heading ? "mt-5" : undefined} />
              </section>
            ))}
          </div>
        </Container>
      </Section>

      {/* 4. Questions: the service pages' accordion */}
      {faq && <FaqBlock g={faq} />}

      {/* 5. One band to book or call: the page's own closing section, or the line this template already used */}
      <Section className="bg-olive-900 text-white" ariaLabelledby="book-heading">
        <Container>
          <div className="mx-auto max-w-[44rem] text-center">
            {book?.heading ? (
              <>
                <h2 id="book-heading" className="uppercase text-white"><InlineText nodes={book.heading.children} /></h2>
                {book.blocks.length > 0 && <MarkdownBlocks blocks={book.blocks} className={cn("mt-4 text-left sm:text-center", ON_OLIVE)} />}
              </>
            ) : (
              <>
                <h2 id="book-heading" className="uppercase text-white">Want to talk it through?</h2>
                <p className="mt-3 text-white/85">Your first visit is an exam and a conversation about your options with our team.</p>
              </>
            )}
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <a href={site.bookingUrl} target="_blank" rel="noopener noreferrer" className="btn btn-light">Request an appointment</a>
              <a href={`tel:${site.phone.tel}`} className="btn border border-white text-white hover:bg-white hover:text-olive-900">{site.phone.display}</a>
            </div>
          </div>
        </Container>
      </Section>

      {/* 6. Related services as text cards */}
      {related.length > 0 && (
        <Section className="bg-warm" tight ariaLabelledby="related-services">
          <Container>
            <div className="mx-auto max-w-[44rem]">
              <h2 id="related-services" className="uppercase">Related services</h2>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {related.map((s) => (
                  <li key={s.slug}>
                    <Link href={s.path} className="card group flex h-full flex-col p-5 no-underline ring-1 ring-ink-900/[0.06] transition-shadow hover:shadow-lift sm:p-6">
                      <span className="text-lg font-semibold text-ink-900 group-hover:text-olive-600">{s.name}</span>
                      <span className="mt-1.5 text-base text-grey-600 sm:text-[0.95rem]">{s.shortDescription}</span>
                      <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-semibold text-olive-700">Learn more <Icon.arrow className="h-4 w-4" /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </Container>
        </Section>
      )}

      <JsonLd data={graph([webPageNode(page.path, page.seo?.title || page.title, page.seo?.description ?? ""), breadcrumbNode(crumbs), ...extra])} />
    </article>
  );
}

/** A question section as the service pages' accordion (plain rows, + / −, first one open). */
function FaqBlock({ g }: { g: PageGroup }) {
  const lead = faqLead(g.blocks);
  const items = faqEntries(g.blocks);
  return (
    <Section className="border-t hairline bg-warm" tight ariaLabelledby={g.heading?.id}>
      <Container>
        <div className="mx-auto max-w-[44rem]">
          <div className="text-center">
            {g.heading && <h2 id={g.heading.id} className={H2}><InlineText nodes={g.heading.children} /></h2>}
            {lead.length > 0 && <MarkdownBlocks blocks={lead} className="mt-3" />}
          </div>
          <div className="mt-8">
            {items.map((f, i) => (
              <details key={f.q.id + i} className="faq-item group border-b hairline" name="faq" open={i === 0 || undefined}>
                <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-6 py-3 text-left text-xl font-semibold text-ink-900 [&::-webkit-details-marker]:hidden">
                  <span id={f.q.id}><InlineText nodes={f.q.children} /></span>
                  <span aria-hidden="true" className="shrink-0 text-2xl font-light leading-none"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span></span>
                </summary>
                <div className="faq-answer pb-5"><MarkdownBlocks blocks={f.a} /></div>
              </details>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}
