import type { ContentPage, SiteImage } from "@/lib/types";
import { getServices } from "@/lib/content";
import { groupSections, relatedServices, TTR_DESIGN, withoutRepeatedTitle } from "@/lib/content/page-layout";
import { DOCTOR, SECTION_PHOTOS, reviewsFor } from "@/lib/content/page-extras";
import { inlineText, parseMarkdown } from "@/lib/markdown";
import { CLIENT } from "@/lib/clientPhotos";
import { site } from "@/lib/site";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Picture } from "@/components/ui/Picture";
import { Icon } from "@/components/ui/Icons";
import { TrustRow } from "@/components/sections/Hero";
import { AnswerCard, AuthorBox, BookBand, BookButtons, Byline, FaqList, Framed, GuideMenu, H2, PageData, RatingBadge, ReviewCard, ServiceCards, TextSection } from "@/components/content/Parts";

/**
 * A new page made in Sanity (type "contentPage", written by TTR OS). TTR-3659, direction A: "Dr. Lavi's guide".
 * The service pages' full-width office photo banner, now with Dr. Lavi's byline and the call to book; the trust
 * row; the text in a calm reading column beside a sticky card with Dr. Lavi and the guide menu, with the
 * practice's own photos between sections; real Google reviews on the page's subject; the FAQ accordion; related
 * services with photos; the author box; and the olive band to book or call with the address and hours.
 * No words are added to the page's text. Extra JSON-LD goes through JsonLd, which strips every rating and review.
 */

/** A photo before every third section (the 2nd, 5th, 8th...). */
const PHOTO_EVERY = 3;

export async function ContentPageView({ page }: { page: ContentPage }) {
  const crumbs = [{ name: "Home", path: "/" }, { name: page.title, path: page.path }];
  const extra = page.structuredData.flatMap((d) => (Array.isArray(d["@graph"]) ? (d["@graph"] as Record<string, unknown>[]) : [d])).map((d) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== "@context")));

  const services = await getServices();
  const related = relatedServices(page, services);
  // Banner: the page's own photo, else a treatment room (the practice's own photo, never a stock picture).
  const hero: SiteImage = page.image ?? CLIENT.treatmentRoom;

  const groups = groupSections(withoutRepeatedTitle(parseMarkdown(page.body), page.title));
  const book = groups.find((g) => g.kind === "book");
  const opening = groups[0] && !groups[0].heading ? groups[0] : undefined;
  const sections = groups.filter((g) => g !== opening && g !== book && g.kind === "text");
  const faq = groups.find((g) => g.kind === "faq");
  const reviews = reviewsFor(page, 3);
  // The banner photo is not shown again lower down.
  const photos = SECTION_PHOTOS.filter((p) => p.src !== hero.src);

  return (
    <article data-ttr-design={TTR_DESIGN} data-ttr-direction="a">
      <div className="reading-progress" aria-hidden="true" />

      {/* 1. The service pages' photo banner, with Dr. Lavi's byline and the call to book */}
      <section data-hero="dark" className="on-dark relative isolate overflow-hidden bg-olive-900 text-white lg:flex lg:min-h-[560px] lg:items-end" aria-labelledby="hero-heading">
        <div data-hero-media className="relative aspect-[16/10] w-full lg:absolute lg:inset-0 lg:-z-20 lg:aspect-auto">
          <Picture image={hero} fill priority sizes="100vw" className="object-cover object-[50%_60%]" />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-olive-900 lg:hidden" />
        </div>
        <div aria-hidden="true" className="absolute inset-0 -z-10 hidden lg:block lg:bg-[linear-gradient(90deg,rgba(91,107,90,0.95)_0%,rgba(91,107,90,0.75)_40%,rgba(91,107,90,0)_70%)]" />
        <div className="container-x w-full pb-10 pt-4 lg:pb-16 lg:pt-28">
          <div className="max-w-[36rem]">
            <div className="mb-5">
              <Breadcrumbs items={crumbs} light />
            </div>
            <h1 id="hero-heading" className="text-5xl text-white">{page.title}</h1>
            {page.intro && <p className="mt-3 text-white/85">{page.intro}</p>}
            <div className="mt-6">
              <Byline light />
            </div>
            <BookButtons light className="mt-6" />
          </div>
        </div>
      </section>

      {/* 2. Trust row */}
      <div className="border-b hairline bg-sand-50">
        <div className="container-x py-4">
          <TrustRow className="justify-center" />
        </div>
      </div>

      {/* 3. The text beside Dr. Lavi and the guide menu */}
      <section className="bg-warm py-14 sm:py-20">
        <div className="container-x grid gap-12 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-16">
          <div className="min-w-0 max-w-[44rem]">
            {opening && <AnswerCard blocks={opening.blocks} className="mb-12" />}
            <div className="space-y-12 sm:space-y-14">
              {sections.map((g, i) => (
                <div key={i} className="space-y-12 sm:space-y-14">
                  {i % PHOTO_EVERY === 1 && i < sections.length - 1 && (
                    <Framed image={photos[Math.floor(i / PHOTO_EVERY) % photos.length]} sizes="(min-width: 1024px) 700px, 100vw" aspect="aspect-[16/10]" />
                  )}
                  <TextSection g={g} />
                </div>
              ))}
            </div>
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-28 space-y-5">
              <div className="card p-6">
                <div className="flex items-center gap-3">
                  <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full ring-2 ring-white">
                    <Picture image={DOCTOR.photo} fill sizes="64px" className="object-cover" />
                  </span>
                  <div>
                    <p className="font-display text-lg text-ink-900">{DOCTOR.name}</p>
                    <p className="text-sm text-grey-600">{DOCTOR.role}</p>
                  </div>
                </div>
                <ul className="mt-4 space-y-2 text-sm text-grey-700">
                  {DOCTOR.highlights.slice(0, 3).map((h) => (
                    <li key={h} className="flex gap-2">
                      <Icon.check className="mt-0.5 h-4 w-4 shrink-0 text-olive-600" />
                      {h}
                    </li>
                  ))}
                </ul>
                <a href={site.bookingUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-5 w-full">
                  Request an appointment
                </a>
                <a href={`tel:${site.phone.tel}`} className="btn mt-2 w-full border border-olive-600 text-olive-700 hover:bg-olive-100">
                  <Icon.phone className="h-4 w-4" /> {site.phone.display}
                </a>
              </div>
              <GuideMenu groups={sections} className="rounded-lg p-6 ring-1 ring-ink-900/10" />
            </div>
          </aside>
        </div>
      </section>

      {/* 4. Real Google reviews, on this page's subject first */}
      <section className="bg-sand-100 py-14 sm:py-20" aria-labelledby="reviews-heading">
        <div className="container-x">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 id="reviews-heading" className={H2}>
              What patients say about <em>Dr. Lavi</em>
            </h2>
            <RatingBadge />
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <ReviewCard key={r.name} r={r} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Questions: the service pages' accordion */}
      {faq && (
        <section className="bg-warm py-14 sm:py-20" aria-labelledby={faq.heading?.id}>
          <div className="container-x">
            <div className="mx-auto max-w-[44rem]">
              {faq.heading && (
                <h2 id={faq.heading.id} className={`${H2} text-center`}>
                  {inlineText(faq.heading.children)}
                </h2>
              )}
              <div className="mt-8">
                <FaqList g={faq} />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 6. Related services and the author */}
      <section className="bg-warm pb-14 sm:pb-20" aria-labelledby="related-services">
        <div className="container-x space-y-14">
          {related.length > 0 && (
            <div>
              <h2 id="related-services" className={H2}>Related services</h2>
              <div className="mt-6">
                <ServiceCards services={related} avoid={hero.src} />
              </div>
            </div>
          )}
          <AuthorBox className="max-w-[52rem]" />
        </div>
      </section>

      {/* 7. Book or call */}
      <BookBand book={book} />

      <PageData page={page} crumbs={crumbs} faq={faq} extra={extra} />
    </article>
  );
}
