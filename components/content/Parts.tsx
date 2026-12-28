import Link from "next/link";
import type { ContentPage, Service, SiteImage } from "@/lib/types";
import { inlineText, type Block } from "@/lib/markdown";
import { faqEntries, type PageGroup } from "@/lib/content/page-layout";
import { DOCTOR, anchorOf, listify, type Review } from "@/lib/content/page-extras";
import { CARD_PHOTOS } from "@/lib/clientPhotos";
import { site, fullAddress, absoluteUrl } from "@/lib/site";
import { getRating } from "@/lib/reviews-feed";
import { graph, JsonLd, PageJsonLd, IDS, breadcrumbNode, webPageNode } from "@/lib/seo";
import { InlineText, MarkdownBlocks } from "@/components/blocks/Markdown";
import { Picture } from "@/components/ui/Picture";
import { Icon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

/*
 * Pieces shared by the TTR OS page template (components/ContentPageView.tsx, TTR-3659). Every word is the page's
 * own, the site's own (Dr. Lavi's bio and highlights, practice facts) or a real Google review word for word.
 * Photos are the practice's own (lib/clientPhotos.ts); no stock pictures, no before and after photos.
 */

export const H2 = "scroll-mt-28 uppercase";

export function Stars({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <span className="inline-flex gap-0.5 text-amber-400" role="img" aria-label="5 out of 5 stars">
      {Array.from({ length: 5 }, (_, i) => <Icon.star key={i} className={className} />)}
    </span>
  );
}

/** "By Dr. Nuriel Lavi, DDS" with his photo, linked to the About page. */
export function Byline({ light }: { light?: boolean }) {
  return (
    <Link href={DOCTOR.href} className="group inline-flex items-center gap-3 no-underline">
      <span className={cn("relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2", light ? "ring-white/70" : "ring-olive-600/40")}>
        <Picture image={DOCTOR.photo} fill sizes="48px" className="object-cover" />
      </span>
      <span className={cn("text-sm leading-snug", light ? "text-white/85" : "text-grey-700")}>
        By <span className={cn("font-semibold group-hover:underline", light ? "text-white" : "text-ink-900")}>{DOCTOR.name}</span>
        <br />
        {DOCTOR.role}
      </span>
    </Link>
  );
}

/** Request an appointment (the practice's booking page) and the office phone. */
export function BookButtons({ light, className }: { light?: boolean; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      <a href={site.bookingUrl} target="_blank" rel="noopener noreferrer" className={cn("btn", light ? "bg-white text-olive-900 hover:bg-sand-50" : "btn-primary")}>
        Request an appointment
      </a>
      <a href={`tel:${site.phone.tel}`} className={cn("btn border", light ? "border-white text-white hover:bg-white hover:text-olive-900" : "border-olive-600 text-olive-700 hover:bg-olive-100")}>
        <Icon.phone className="h-4 w-4" /> {site.phone.display}
      </a>
    </div>
  );
}

/** The opening answer, in the card the reader sees first. */
export function AnswerCard({ blocks, className }: { blocks: Block[]; className?: string }) {
  return (
    <div className={cn("rounded-lg border-l-4 border-olive-600 bg-white p-6 shadow-[0_10px_40px_rgb(20_20_20/0.07)] sm:p-8", className)}>
      <p className="eyebrow">In short</p>
      <MarkdownBlocks blocks={blocks} className="mt-3 text-ink-900 [&>p:first-child]:text-lg" />
    </div>
  );
}

export function Framed({ image, sizes, className, aspect = "aspect-[4/3]", priority }: { image: SiteImage; sizes: string; className?: string; aspect?: string; priority?: boolean }) {
  return (
    <figure className={cn("rounded-[1.5rem] bg-sand-100 p-2 sm:p-2.5", className)}>
      <span className={cn("relative block overflow-hidden rounded-[1.1rem]", aspect)}>
        <Picture image={image} fill priority={priority} sizes={sizes} className="object-cover" />
      </span>
    </figure>
  );
}

/** One section of the page's text, with an anchor for the guide menu. */
export function TextSection({ g, className }: { g: PageGroup; className?: string }) {
  const id = g.heading ? g.heading.id || anchorOf(inlineText(g.heading.children)) : undefined;
  return (
    <section aria-labelledby={id} className={className}>
      {g.heading && (
        <h2 id={id} className={H2}>
          <InlineText nodes={g.heading.children} />
        </h2>
      )}
      <MarkdownBlocks blocks={listify(g.blocks, (b) => (b.t === "paragraph" ? inlineText(b.children) : "")) as Block[]} className={g.heading ? "mt-5" : undefined} />
    </section>
  );
}

export function GuideMenu({ groups, className }: { groups: PageGroup[]; className?: string }) {
  const items = groups.filter((g) => g.heading);
  if (items.length < 3) return null;
  return (
    <nav aria-label="In this guide" className={className}>
      <p className="eyebrow">In this guide</p>
      <ol className="mt-3 space-y-2 text-sm leading-snug">
        {items.map((g, i) => (
          <li key={i}>
            <a href={`#${g.heading!.id || anchorOf(inlineText(g.heading!.children))}`} className="text-grey-700 no-underline hover:text-olive-700">
              {inlineText(g.heading!.children)}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function ReviewCard({ r, className }: { r: Review; className?: string }) {
  return (
    <figure className={cn("flex h-full flex-col rounded-lg bg-white p-6 shadow-[0_0_0_1px_rgb(20_20_20/0.06)] sm:p-7", className)}>
      <div className="flex items-center justify-between">
        <Stars />
        <Icon.google className="h-5 w-5" />
      </div>
      <blockquote className="mt-4 flex-1 text-base leading-relaxed text-grey-700">“{r.text}”</blockquote>
      <figcaption className="mt-5 text-sm">
        <span className="font-semibold text-ink-900">{r.name}</span> <span className="text-grey-600">· Google review</span>
      </figcaption>
    </figure>
  );
}

/** The practice's Google rating, as the site already shows it. */
export async function RatingBadge({ light }: { light?: boolean }) {
  const rating = await getRating();
  return (
    <div className={cn("inline-flex items-center gap-3 rounded-full px-4 py-2 text-sm", light ? "bg-white/10 text-white ring-1 ring-white/25" : "bg-white text-ink-900 shadow-[0_0_0_1px_rgb(20_20_20/0.06)]")}>
      <Icon.google className="h-5 w-5" />
      <span>
        <strong className="font-semibold">{rating.value}</strong> on Google · {rating.count} reviews
      </span>
    </div>
  );
}

/** FAQ as the service pages' accordion (first one open). */
export function FaqList({ g }: { g: PageGroup }) {
  return (
    <div>
      {faqEntries(g.blocks).map((f, i) => (
        <details key={f.q.id + i} className="faq-item group border-b hairline" name="faq" open={i === 0 || undefined}>
          <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-6 py-3 text-left text-xl font-semibold text-ink-900 [&::-webkit-details-marker]:hidden">
            <span id={f.q.id}>
              <InlineText nodes={f.q.children} />
            </span>
            <span aria-hidden="true" className="shrink-0 text-2xl font-light leading-none">
              <span className="group-open:hidden">+</span>
              <span className="hidden group-open:inline">−</span>
            </span>
          </summary>
          <div className="faq-answer pb-5">
            <MarkdownBlocks blocks={f.a} />
          </div>
        </details>
      ))}
    </div>
  );
}

/** Related service pages as photo cards (the practice's own room and doctor photos). */
export function ServiceCards({ services, avoid }: { services: Service[]; avoid?: string }) {
  const photos = CARD_PHOTOS.filter((p) => p.src !== avoid);
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((s, i) => (
        <li key={s.slug}>
          <Link href={s.path} className="card group flex h-full flex-col overflow-hidden no-underline ring-1 ring-ink-900/[0.06] transition-shadow hover:shadow-lift">
            <span className="relative block aspect-[16/10] overflow-hidden bg-sand-100">
              <Picture image={photos[i % photos.length]} fill sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
            </span>
            <span className="flex flex-1 flex-col p-5 sm:p-6">
              <span className="text-lg font-semibold text-ink-900 group-hover:text-olive-600">{s.name}</span>
              <span className="mt-1.5 text-base text-grey-600 sm:text-[0.95rem]">{s.shortDescription}</span>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-semibold text-olive-700">
                Learn more <Icon.arrow className="h-4 w-4" />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** About the author, from the site's own bio. */
export function AuthorBox({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-6 rounded-lg bg-sand-100 p-6 sm:flex-row sm:items-center sm:p-8", className)}>
      <span className="relative h-28 w-28 shrink-0 overflow-hidden rounded-full ring-4 ring-white">
        <Picture image={DOCTOR.photo} fill sizes="112px" className="object-cover" />
      </span>
      <div>
        <p className="eyebrow">About the author</p>
        <p className="mt-1 font-display text-2xl text-ink-900">{DOCTOR.name}</p>
        <p className="text-sm text-grey-600">{DOCTOR.role}, {site.name}</p>
        <div className="mt-3 space-y-2 text-base text-grey-700">
          {DOCTOR.bio.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <Link href={DOCTOR.href} className="link-arrow mt-2">
          More about Dr. Lavi <Icon.arrow className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}

/** The olive band: book or call, with the address and hours. */
export function BookBand({ book }: { book?: PageGroup }) {
  return (
    <section className="dark-section py-16 sm:py-20" aria-labelledby="book-heading">
      <div className="container-x grid items-center gap-10 lg:grid-cols-2">
        <div>
          {book?.heading ? (
            <>
              <h2 id="book-heading" className="uppercase text-white">
                <InlineText nodes={book.heading.children} />
              </h2>
              {book.blocks.length > 0 && <MarkdownBlocks blocks={book.blocks} className="mt-4 text-white/85 [&_a]:text-bronze-300 [&_strong]:text-white" />}
            </>
          ) : (
            <>
              <h2 id="book-heading" className="uppercase text-white">Want to talk it through?</h2>
              <p className="mt-3 text-white/85">Your first visit is an exam and a conversation about your options with our team.</p>
            </>
          )}
          <BookButtons light className="mt-7" />
        </div>
        <ul className="grid gap-3 text-white/85 sm:grid-cols-2">
          <li className="rounded-lg bg-white/[0.06] p-5 ring-1 ring-white/10">
            <Icon.pin className="h-5 w-5 text-bronze-300" />
            <p className="mt-2 font-semibold text-white">Visit us</p>
            <a href={site.directionsUrl} target="_blank" rel="noopener noreferrer" className="mt-1 block text-white/80 no-underline hover:text-white">
              {fullAddress}
            </a>
          </li>
          <li className="rounded-lg bg-white/[0.06] p-5 ring-1 ring-white/10">
            <Icon.clock className="h-5 w-5 text-bronze-300" />
            <p className="mt-2 font-semibold text-white">Hours</p>
            {site.hours.map((h) => (
              <p key={h.days} className="mt-1 text-white/80">
                {h.days}: {h.label}
              </p>
            ))}
          </li>
        </ul>
      </div>
    </section>
  );
}

/** WebPage, breadcrumbs, the page's own data from TTR OS, an Article by Dr. Lavi and the FAQ the page shows. */
export function PageData({ page, crumbs, faq, extra }: { page: ContentPage; crumbs: { name: string; path: string }[]; faq?: PageGroup; extra: Record<string, unknown>[] }) {
  const hasType = (t: string) => extra.some((d) => d["@type"] === t || (Array.isArray(d["@type"]) && (d["@type"] as string[]).includes(t)));
  const article = hasType("Article") || hasType("BlogPosting")
    ? null
    : { "@type": "Article", "@id": `${absoluteUrl(page.path)}#article`, headline: page.title, description: page.seo?.description ?? "", author: { "@id": IDS.person }, publisher: { "@id": IDS.dentist }, mainEntityOfPage: absoluteUrl(page.path), inLanguage: "en-US" };
  const faqData = faq && !hasType("FAQPage")
    ? { "@type": "FAQPage", mainEntity: faqEntries(faq.blocks).map((f) => ({ "@type": "Question", name: inlineText(f.q.children), acceptedAnswer: { "@type": "Answer", text: f.a.map(blockText).join(" ") } })) }
    : null;
  return (
    <>
      <PageJsonLd path={page.path} />
      <JsonLd data={graph([webPageNode(page.path, page.seo?.title || page.title, page.seo?.description ?? ""), breadcrumbNode(crumbs), article, faqData, ...extra])} />
    </>
  );
}

function blockText(b: Block): string {
  if (b.t === "paragraph" || b.t === "quote" || b.t === "heading") return inlineText(b.children);
  if (b.t === "list") return b.items.map((i) => inlineText(i)).join("; ");
  return "";
}
