import type { ContentPage, SiteImage } from "@/lib/types";
import { getServices } from "@/lib/content";
import { faqEntries, faqLead, groupSections, openingBlocks, relatedServices, type PageGroup } from "@/lib/content/page-layout";
import type { Block } from "@/lib/markdown";
import { parseMarkdown } from "@/lib/markdown";
import { breadcrumbNode, graph, JsonLd, webPageNode } from "@/lib/seo";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { CLIENT } from "@/lib/clientPhotos";
import { InlineText, MarkdownBlocks } from "@/components/blocks/Markdown";
import { PageHero, TrustRow } from "@/components/sections/Hero";
import { CardList } from "@/components/sections/ServicesHub";
import { Picture } from "@/components/ui/Picture";
import { Container, Section } from "@/components/ui/Section";

/**
 * A new page made in Sanity (type "contentPage", written by TTR OS), laid out
 * like the site's service pages (components/ServiceView.tsx) from the site's
 * own parts: the photo hero with the H1, the trust row, the page's text split
 * at its H2s into the service pages' section bands (one beside a practice
 * photo, one on olive), a question section as the site's accordion, the
 * full-width photo call to book, and cards for the related service pages.
 * It adds no words of its own: every line is the page's, or a line the site
 * already shows. Extra JSON-LD from the document goes through JsonLd, which
 * strips every rating and review (lib/jsonld-guard.ts).
 */

/** Dark text classes for rich text on the olive bands (the site's light-on-olive colours). */
const ON_OLIVE = "text-white/85 [&_strong]:text-white [&_a]:text-bronze-300 [&_a]:decoration-bronze-300/50 [&_li::marker]:text-bronze-300 [&_h3]:text-white [&_h4]:text-white [&_blockquote]:text-white/85";

export async function ContentPageView({ page }: { page: ContentPage }) {
  const crumbs = [{ name: "Home", path: "/" }, { name: page.title, path: page.path }];
  const extra = page.structuredData.flatMap((d) => (Array.isArray(d["@graph"]) ? (d["@graph"] as Record<string, unknown>[]) : [d])).map((d) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== "@context")));

  const services = await getServices();
  const related = relatedServices(page, services);
  // Hero: the page's own photo, else the photo of the treatment it is about (the one its service page uses), else a treatment room.
  const hero: SiteImage = page.image ?? related[0]?.hero.image ?? CLIENT.treatmentRoom;
  // A practice photo beside the opening text, never the hero's.
  const side = [CLIENT.drHeadshot, CLIENT.treatmentRoom, CLIENT.reception].find((p) => p.src !== hero.src) ?? CLIENT.reception;

  const groups = groupSections(parseMarkdown(page.body));
  const book = groups.find((g) => g.kind === "book");
  const opening = openingBlocks(groups);
  // The opening band takes the place of the first group it uses; the others it used are not repeated.
  const body = groups.filter((g) => g !== book && !opening.used.slice(1).includes(g));
  const firstText = opening.used.length ? body.indexOf(opening.used[0]) : -1;
  // One later text section sits on olive, as on the service pages: the middle one without a table.
  const plain = body.map((g, i) => ({ g, i })).filter(({ g, i }) => g.kind === "text" && i !== firstText && !g.blocks.some((b) => b.t === "table"));
  const dark = plain.length >= 2 ? plain[Math.floor(plain.length / 2)].i : -1;
  let light = 1; // the opening band is the light one; the next band is tinted

  return (
    <article>
      <div className="reading-progress" aria-hidden="true" />

      {/* 1. Photo banner with the H1 and the call to book */}
      <PageHero crumbs={crumbs} heading={page.title} lead={page.intro} image={hero} primary={{ label: "Request an appointment", href: site.bookingUrl }} />

      {/* 2. Trust row */}
      <div className="border-b hairline bg-sand-50">
        <Container className="py-4">
          <TrustRow className="justify-center" />
        </Container>
      </div>

      {/* 3. The page's text, one section band per H2 */}
      {body.map((g, i) => {
        if (g.kind === "faq") return <FaqBand key={i} g={g} tint={light++ % 2 === 1} />;
        if (i === firstText) return <OpeningBand key={i} blocks={opening.blocks} photo={side} />;
        if (i === dark) return <TextBand key={i} g={g} dark />;
        return <TextBand key={i} g={g} tint={light++ % 2 === 1} />;
      })}

      {/* 4. Full-width photo with the call to book: the page's own closing section, or the line the site's pages already use */}
      <section className="on-dark relative isolate flex min-h-[460px] items-center overflow-hidden text-white sm:min-h-[560px]" aria-labelledby="book-heading">
        <Picture image={CLIENT.treatmentRoomDoors} fill sizes="100vw" className="-z-20 object-cover" />
        <span aria-hidden="true" className="absolute inset-0 -z-10 bg-olive-900/85 sm:bg-transparent sm:bg-gradient-to-r sm:from-olive-900/90 sm:via-olive-900/65 sm:to-olive-900/25" />
        <Container className="w-full py-14">
          <div className="max-w-2xl">
            {book?.heading ? (
              <>
                <h2 id="book-heading" className="uppercase text-white"><InlineText nodes={book.heading.children} /></h2>
                {book.blocks.length > 0 && <MarkdownBlocks blocks={book.blocks} className={cn("mt-4", ON_OLIVE)} />}
              </>
            ) : (
              <>
                <h2 id="book-heading" className="uppercase text-white">Want to talk it through?</h2>
                <p className="mt-3 text-white/90">Your first visit is an exam and a conversation about your options with our team.</p>
              </>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={site.bookingUrl} target="_blank" rel="noopener noreferrer" className="btn btn-light">Request an appointment</a>
              <a href={`tel:${site.phone.tel}`} className="btn border border-white text-white hover:bg-white hover:text-olive-900">{site.phone.display}</a>
            </div>
          </div>
        </Container>
      </section>

      {/* 5. Related services: the treatment pages this page is about */}
      {related.length > 0 && (
        <Section className="bg-warm" ariaLabelledby="related-services">
          <Container>
            <h2 id="related-services" className="uppercase">Related services</h2>
            <CardList items={related} className="mt-8" avoid={[hero.src]} />
          </Container>
        </Section>
      )}

      <JsonLd data={graph([webPageNode(page.path, page.seo?.title || page.title, page.seo?.description ?? ""), breadcrumbNode(crumbs), ...extra])} />
    </article>
  );
}

function Heading({ g, className }: { g: PageGroup; className?: string }) {
  if (!g.heading) return null;
  return <h2 id={g.heading.id} className={cn("scroll-mt-28 uppercase", className)}><InlineText nodes={g.heading.children} /></h2>;
}

/** The opening text beside a practice photo (the service pages' intro split). */
function OpeningBand({ blocks, photo }: { blocks: Block[]; photo: SiteImage }) {
  return (
    <Section className="bg-warm" tight>
      <Container>
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="min-w-0 lg:col-span-7">
            <MarkdownBlocks blocks={blocks} className="[&>h2:first-child]:mt-0 [&_h2]:scroll-mt-28 [&_h2]:uppercase" />
          </div>
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="relative aspect-[4/5] overflow-hidden rounded-lg shadow-lift ring-1 ring-ink-900/5">
              <Picture image={photo} fill cropTo={4 / 5} sizes="(min-width: 1024px) 480px, 100vw" className="object-cover object-top" />
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** One H2 section: the heading on the left, its text on the right (stacked on phones). */
function TextBand({ g, dark, tint }: { g: PageGroup; dark?: boolean; tint?: boolean }) {
  return (
    <Section className={dark ? "bg-olive-900 text-white" : tint ? "bg-sand-50" : "bg-warm"} tight>
      <Container>
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-14">
          {g.heading && (
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-28">
                <span aria-hidden="true" className={cn("mb-4 block h-[3px] w-10 rounded-full", dark ? "bg-bronze-300" : "bg-olive-600")} />
                <Heading g={g} className={dark ? "text-white" : undefined} />
              </div>
            </div>
          )}
          <div className={cn("min-w-0", g.heading ? "lg:col-span-8" : "lg:col-span-12 max-w-3xl")}>
            <MarkdownBlocks blocks={g.blocks} className={dark ? ON_OLIVE : undefined} />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** A question section as the site's accordion (the service pages' FAQ), first question open. */
function FaqBand({ g, tint }: { g: PageGroup; tint?: boolean }) {
  const lead = faqLead(g.blocks);
  const items = faqEntries(g.blocks);
  return (
    <Section className={tint ? "bg-sand-50" : "bg-warm"} tight>
      <Container>
        <div className="text-center">
          <Heading g={g} />
          {lead.length > 0 && <MarkdownBlocks blocks={lead} className="mx-auto mt-3 max-w-2xl" />}
        </div>
        <div className="mx-auto mt-10 max-w-4xl">
          {items.map((f, i) => (
            <details key={f.q.id + i} className="faq-item group" name="faq" open={i === 0 || undefined}>
              <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-6 py-3 text-left text-xl font-semibold text-ink-900 [&::-webkit-details-marker]:hidden">
                <span id={f.q.id}><InlineText nodes={f.q.children} /></span>
                <span aria-hidden="true" className="shrink-0 text-2xl font-light leading-none"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span></span>
              </summary>
              <div className="faq-answer pb-4 pl-4"><MarkdownBlocks blocks={f.a} /></div>
            </details>
          ))}
        </div>
      </Container>
    </Section>
  );
}
