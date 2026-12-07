import type { ContentPage } from "@/lib/types";
import { getServices } from "@/lib/content";
import { groupSections, relatedServices, TTR_DESIGN, withoutRepeatedTitle, type PageGroup } from "@/lib/content/page-layout";
import { DOCTOR, SECTION_PHOTOS, reviewsFor } from "@/lib/content/page-extras";
import { inlineText, parseMarkdown } from "@/lib/markdown";
import { CLIENT } from "@/lib/clientPhotos";
import { site, fullAddress } from "@/lib/site";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Picture } from "@/components/ui/Picture";
import { Icon } from "@/components/ui/Icons";
import { AnswerCard, AuthorBox, BookBand, BookButtons, Byline, FaqList, Framed, H2, PageData, RatingBadge, ReviewCard, ServiceCards, Stars, TextSection } from "@/components/content/Parts";

/**
 * A new page made in Sanity (type "contentPage", written by TTR OS). TTR-3659, direction B: "Visit with Dr. Lavi".
 * Doctor first: a light banner with the title, the Google rating, Dr. Lavi's byline and the call to book beside
 * his portrait; the short answer beside what the site says about him; the text in rows beside framed photos of
 * the office; a featured Google review on the page's subject; the visit (address, hours, areas served); the FAQ;
 * related services; the author box; and the olive band to book or call. No words are added to the page's text.
 */

const MAX_PHOTOS = 4;
const MIN_CHARS_FOR_PHOTO = 500;

const groupChars = (g: PageGroup) => g.blocks.reduce((n, b) => n + ("children" in b ? inlineText(b.children).length : b.t === "list" ? b.items.reduce((m, i) => m + inlineText(i).length, 0) : 0), 0);

/** Which sections get a photo beside them: every other one with enough text, never the last, at most MAX_PHOTOS. */
function photoSlots(groups: PageGroup[]): Set<number> {
  const out = new Set<number>();
  let last = -2;
  groups.forEach((g, i) => {
    if (out.size < MAX_PHOTOS && i - last >= 2 && i < groups.length - 1 && groupChars(g) >= MIN_CHARS_FOR_PHOTO) {
      out.add(i);
      last = i;
    }
  });
  return out;
}

export async function ContentPageView({ page }: { page: ContentPage }) {
  const crumbs = [{ name: "Home", path: "/" }, { name: page.title, path: page.path }];
  const extra = page.structuredData.flatMap((d) => (Array.isArray(d["@graph"]) ? (d["@graph"] as Record<string, unknown>[]) : [d])).map((d) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== "@context")));

  const services = await getServices();
  const related = relatedServices(page, services);

  const groups = groupSections(withoutRepeatedTitle(parseMarkdown(page.body), page.title));
  const book = groups.find((g) => g.kind === "book");
  const opening = groups[0] && !groups[0].heading ? groups[0] : undefined;
  const sections = groups.filter((g) => g !== opening && g !== book && g.kind === "text");
  const faq = groups.find((g) => g.kind === "faq");
  const [featured, ...more] = reviewsFor(page, 3);
  const slots = photoSlots(sections);
  // The visit block shows the reception, so the rows use the rooms and hallways.
  const photos = (page.image ? [page.image, ...SECTION_PHOTOS] : SECTION_PHOTOS).filter((p) => p.src !== CLIENT.reception.src);
  let n = 0;

  return (
    <article data-ttr-design={TTR_DESIGN} data-ttr-direction="b">
      <div className="reading-progress" aria-hidden="true" />

      {/* 1. Banner: title, rating, byline and the call to book beside Dr. Lavi's portrait */}
      <section className="bg-sand-100 pb-12 pt-6 sm:pb-16 lg:pt-12" aria-labelledby="hero-heading">
        <div className="container-x grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
          <div className="min-w-0">
            <Breadcrumbs items={crumbs} />
            <h1 id="hero-heading" className="mt-5 text-5xl text-ink-900">{page.title}</h1>
            {page.intro && <p className="mt-3 text-grey-700">{page.intro}</p>}
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Byline />
              <RatingBadge />
            </div>
            <BookButtons className="mt-7" />
          </div>
          <div className="relative mx-auto w-full min-w-0 max-w-[26rem] lg:max-w-none">
            <Framed image={DOCTOR.portrait} priority sizes="(min-width: 1024px) 480px, 90vw" aspect="aspect-[4/5]" />
            <ul className="absolute -bottom-5 left-4 right-4 rounded-lg bg-white p-4 text-sm text-grey-700 shadow-[0_12px_40px_rgb(20_20_20/0.12)] sm:left-auto sm:right-6 sm:w-72">
              {DOCTOR.highlights.slice(0, 3).map((h) => (
                <li key={h} className="flex gap-2 py-0.5">
                  <Icon.check className="mt-0.5 h-4 w-4 shrink-0 text-olive-600" />
                  {h}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 2. The short answer */}
      {opening && (
        <div className="bg-warm pt-14 sm:pt-20">
          <div className="container-x">
            <AnswerCard blocks={opening.blocks} className="max-w-[52rem]" />
          </div>
        </div>
      )}

      {/* 3. The text in rows, some beside photos of the office */}
      <section className="bg-warm py-14 sm:py-20">
        <div className="container-x space-y-14 sm:space-y-20">
          {sections.map((g, i) => {
            if (!slots.has(i)) return <TextSection key={i} g={g} className="max-w-[46rem]" />;
            const right = n % 2 === 0;
            const img = photos[n++ % photos.length];
            return (
              <div key={i} className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-14">
                <TextSection g={g} className={right ? "" : "lg:order-2"} />
                <Framed image={img} sizes="(min-width: 1024px) 520px, 100vw" className={`lg:sticky lg:top-28 ${right ? "" : "lg:order-1"}`} />
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. A featured Google review on this page's subject, and two more */}
      <section className="bg-sand-100 py-14 sm:py-20" aria-labelledby="reviews-heading">
        <div className="container-x">
          <h2 id="reviews-heading" className={H2}>
            What patients say about <em>Dr. Lavi</em>
          </h2>
          <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            {featured && (
              <figure className="on-dark flex flex-col justify-between rounded-lg bg-olive-900 p-7 text-white sm:p-10">
                <div>
                  <Stars className="h-5 w-5" />
                  <blockquote className="mt-5 font-display text-2xl leading-snug text-white sm:text-[1.75rem]">“{featured.text}”</blockquote>
                </div>
                <figcaption className="mt-6 text-sm text-white/80">
                  <span className="font-semibold text-white">{featured.name}</span> · Google review
                </figcaption>
              </figure>
            )}
            <div className="grid gap-5">
              {more.map((r) => (
                <ReviewCard key={r.name} r={r} />
              ))}
            </div>
          </div>
          <div className="mt-6">
            <RatingBadge />
          </div>
        </div>
      </section>

      {/* 5. The visit: the office, address, hours and the areas it serves */}
      <section className="bg-warm py-14 sm:py-20" aria-labelledby="visit-heading">
        <div className="container-x grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Framed image={CLIENT.reception} sizes="(min-width: 1024px) 560px, 100vw" aspect="aspect-[4/3]" />
          <div>
            <h2 id="visit-heading" className={H2}>
              Visit <em>{site.name}</em>
            </h2>
            <ul className="mt-6 space-y-4 text-grey-700">
              <li className="flex gap-3">
                <Icon.pin className="mt-1 h-5 w-5 shrink-0 text-olive-600" />
                <a href={site.directionsUrl} target="_blank" rel="noopener noreferrer" className="text-grey-700 no-underline hover:text-olive-700">
                  {fullAddress}
                </a>
              </li>
              <li className="flex gap-3">
                <Icon.clock className="mt-1 h-5 w-5 shrink-0 text-olive-600" />
                <span>{site.hours.map((h) => `${h.days}: ${h.label}`).join(" · ")}</span>
              </li>
              <li className="flex gap-3">
                <Icon.shield className="mt-1 h-5 w-5 shrink-0 text-olive-600" />
                <span>{site.payment}</span>
              </li>
            </ul>
            <p className="eyebrow mt-8">Areas we serve</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {site.areas.map((a) => (
                <li key={a} className="rounded-full bg-sand-100 px-3 py-1 text-sm text-grey-700">
                  {a}
                </li>
              ))}
            </ul>
            <BookButtons className="mt-8" />
          </div>
        </div>
      </section>

      {/* 6. Questions beside the byline */}
      {faq && (
        <section className="border-t hairline bg-warm py-14 sm:py-20" aria-labelledby={faq.heading?.id}>
          <div className="container-x grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)] lg:gap-16">
            <div>
              {faq.heading && (
                <h2 id={faq.heading.id} className={H2}>
                  {inlineText(faq.heading.children)}
                </h2>
              )}
              <div className="mt-6 hidden lg:block">
                <Byline />
              </div>
            </div>
            <FaqList g={faq} />
          </div>
        </section>
      )}

      {/* 7. Related services and the author */}
      <section className="bg-warm pb-14 sm:pb-20" aria-labelledby="related-services">
        <div className="container-x space-y-14">
          {related.length > 0 && (
            <div>
              <h2 id="related-services" className={H2}>Related services</h2>
              <div className="mt-6">
                <ServiceCards services={related} avoid={CLIENT.reception.src} />
              </div>
            </div>
          )}
          <AuthorBox className="max-w-[52rem]" />
        </div>
      </section>

      {/* 8. Book or call */}
      <BookBand book={book} />

      <PageData page={page} crumbs={crumbs} faq={faq} extra={extra} />
    </article>
  );
}
