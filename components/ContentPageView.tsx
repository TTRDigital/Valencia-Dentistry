import type { ContentPage, SiteImage } from "@/lib/types";
import { getServices } from "@/lib/content";
import { faqEntries, faqLead, groupSections, relatedServices, TTR_DESIGN, withoutRepeatedTitle, type PageGroup } from "@/lib/content/page-layout";
import { DOCTOR, SECTION_PHOTOS, anchorOf, listify } from "@/lib/content/page-extras";
import { inlineText, parseMarkdown, type Block } from "@/lib/markdown";
import { CLIENT } from "@/lib/clientPhotos";
import { site } from "@/lib/site";
import { PageHero } from "@/components/sections/Hero";
import { InlineText, MarkdownBlocks } from "@/components/blocks/Markdown";
import { Picture } from "@/components/ui/Picture";
import { Container, Section } from "@/components/ui/Section";
import { PageData } from "@/components/content/Parts";

/**
 * A new page made in Sanity (type "contentPage", written by TTR OS), laid out exactly like the site's own
 * service pages (components/ServiceView.tsx; reference: /services/dental-implants/). Kia, Dec 7 (TTR-3766): no new
 * design, a new page must look like it was always part of the site. Top to bottom, as on the service pages:
 *   1. the photo banner (PageHero) with the photo of the treatment the page is about (its service page's banner);
 *   2. the first section on the warm background (the service pages' "What it is"), with Dr. Lavi's name as the writer;
 *   3. the other sections, alternating the warm band and the olive band; a longer olive section sits beside a photo
 *      of the practice, as the service pages' "Benefits & care" does;
 *   4. the full-width treatment room photo with the call to book and the phone (the service pages' section 6);
 *   5. the questions, centred, in the service pages' plain accordion.
 * No words are added to the page's text and nothing the service pages do not have. Extra JSON-LD goes through
 * JsonLd, which strips every rating and review.
 */

const ON_OLIVE = "text-white/85 [&_a]:text-bronze-300 [&_a]:decoration-bronze-300/50 [&_strong]:text-white [&_h3]:text-white [&_li::marker]:text-bronze-300";
const MIN_CHARS_FOR_PHOTO = 450;

const text = (b: Block) => (b.t === "paragraph" || b.t === "heading" || b.t === "quote" ? inlineText(b.children) : b.t === "list" ? b.items.map((i) => inlineText(i)).join(" ") : "");
const blocksOf = (g: PageGroup) => listify(g.blocks, (b) => (b.t === "paragraph" ? inlineText(b.children) : "")) as Block[];
const idOf = (g: PageGroup) => (g.heading ? g.heading.id || anchorOf(inlineText(g.heading.children)) : undefined);

export async function ContentPageView({ page }: { page: ContentPage }) {
  const crumbs = [{ name: "Home", path: "/" }, { name: page.title, path: page.path }];
  const extra = page.structuredData.flatMap((d) => (Array.isArray(d["@graph"]) ? (d["@graph"] as Record<string, unknown>[]) : [d])).map((d) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== "@context")));

  const services = await getServices();
  const related = relatedServices(page, services);
  // Banner: the page's own photo, else the banner of the treatment's own service page (as the service pages show it).
  const hero: SiteImage = page.image ?? related[0]?.hero.image ?? CLIENT.treatmentRoom;

  const groups = groupSections(withoutRepeatedTitle(parseMarkdown(page.body), page.title));
  const book = groups.find((g) => g.kind === "book");
  const opening = groups[0] && !groups[0].heading ? groups[0] : undefined;
  const sections = groups.filter((g) => g !== opening && g !== book && g.kind === "text");
  const faq = groups.find((g) => g.kind === "faq");
  const [first, ...rest] = sections;
  const photos = SECTION_PHOTOS.filter((p) => p.src !== hero.src);
  let used = 0;

  return (
    <article data-ttr-design={TTR_DESIGN}>
      <div className="reading-progress" aria-hidden="true" />

      {/* 1. Photo banner */}
      <PageHero crumbs={crumbs} heading={page.title} lead={page.intro} image={hero} primary={{ label: "Request an appointment", href: site.bookingUrl }} />

      {/* 2. What it is: the opening and the first section, with the writer's name */}
      <Section id="overview" className="scroll-mt-28 bg-warm">
        <Container>
          <div className="max-w-3xl">
            {first?.heading ? (
              <h2 id={idOf(first)}>
                <InlineText nodes={first.heading.children} />
              </h2>
            ) : null}
            <p className="mt-3 text-sm text-grey-600">By {DOCTOR.name}</p>
            <div className="mt-4 text-grey-700">
              {opening ? <MarkdownBlocks blocks={blocksOf(opening)} /> : null}
              {first ? <MarkdownBlocks blocks={blocksOf(first)} className={opening ? "mt-4" : undefined} /> : null}
            </div>
          </div>
        </Container>
      </Section>

      {/* 3. The other sections: warm and olive bands, as on the service pages */}
      {rest.map((g, i) => {
        const olive = i % 2 === 0;
        const long = g.blocks.reduce((n, b) => n + text(b).length, 0) >= MIN_CHARS_FOR_PHOTO;
        const photo = olive && long ? photos[used++ % photos.length] : undefined;
        return (
          <Section key={i} id={idOf(g)} className={olive ? "scroll-mt-28 bg-olive-900 text-white" : "scroll-mt-28 bg-warm"}>
            <Container>
              {photo ? (
                <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
                  <div className="relative aspect-[4/5] overflow-hidden lg:sticky lg:top-28">
                    <Picture image={photo} fill cropTo={4 / 5} sizes="(min-width: 1024px) 560px, 100vw" className="object-cover object-top" />
                  </div>
                  <div>
                    {g.heading ? (
                      <h2 className="uppercase text-white">
                        <InlineText nodes={g.heading.children} />
                      </h2>
                    ) : null}
                    <MarkdownBlocks blocks={blocksOf(g)} className={`mt-4 ${ON_OLIVE}`} />
                  </div>
                </div>
              ) : (
                <div className="max-w-3xl">
                  {g.heading ? (
                    <h2 className={olive ? "uppercase text-white" : "uppercase"}>
                      <InlineText nodes={g.heading.children} />
                    </h2>
                  ) : null}
                  <MarkdownBlocks blocks={blocksOf(g)} className={olive ? `mt-4 ${ON_OLIVE}` : "mt-4 text-grey-700"} />
                </div>
              )}
            </Container>
          </Section>
        );
      })}

      {/* 4. Full-width photo with the call to action */}
      <section className="on-dark relative isolate flex min-h-[460px] items-center overflow-hidden text-white sm:min-h-[600px]">
        <Picture image={CLIENT.treatmentRoomDoors} fill sizes="100vw" className="-z-20 object-cover" />
        <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-olive-900/90 via-olive-900/60 to-olive-900/20" />
        <Container className="w-full py-14">
          <div className="max-w-2xl">
            {book?.heading ? (
              <>
                <h2 className="uppercase text-white">
                  <InlineText nodes={book.heading.children} />
                </h2>
                {book.blocks.length > 0 && <MarkdownBlocks blocks={book.blocks} className={`mt-3 ${ON_OLIVE}`} />}
              </>
            ) : (
              <>
                <h2 className="uppercase text-white">Want to talk it through?</h2>
                <p className="mt-3 text-white/90">Your first visit is an exam and a conversation about your options with our team.</p>
              </>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={site.bookingUrl} target="_blank" rel="noopener noreferrer" className="btn btn-light">
                Request an appointment
              </a>
              <a href={`tel:${site.phone.tel}`} className="btn border border-white text-white hover:bg-white hover:text-olive-900">
                {site.phone.display}
              </a>
            </div>
          </div>
        </Container>
      </section>

      {/* 5. Frequently asked questions: the service pages' plain accordion */}
      {faq && (
        <Section id="questions" className="scroll-mt-28 bg-warm">
          <Container>
            <div className="text-center">
              {faq.heading ? (
                <h2 className="uppercase">
                  <InlineText nodes={faq.heading.children} />
                </h2>
              ) : null}
              {faqLead(faq.blocks).length > 0 && <MarkdownBlocks blocks={faqLead(faq.blocks)} className="mt-2 text-grey-700" />}
            </div>
            <div className="mx-auto mt-10 max-w-4xl">
              {faqEntries(faq.blocks).map((f, i) => (
                <details key={f.q.id + i} className="faq-item group" name="faq" open={i === 0 || undefined}>
                  <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-6 py-3 text-left text-xl font-semibold text-ink-900 [&::-webkit-details-marker]:hidden">
                    <span id={f.q.id}>
                      <InlineText nodes={f.q.children} />
                    </span>
                    <span aria-hidden="true" className="shrink-0 text-2xl font-light leading-none">
                      <span className="group-open:hidden">+</span>
                      <span className="hidden group-open:inline">−</span>
                    </span>
                  </summary>
                  <div className="faq-answer pb-4 pl-4 text-grey-700">
                    <MarkdownBlocks blocks={f.a} />
                  </div>
                </details>
              ))}
            </div>
          </Container>
        </Section>
      )}

      <PageData page={page} crumbs={crumbs} faq={faq} extra={extra} />
    </article>
  );
}
