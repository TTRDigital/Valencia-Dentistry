import type { ContentPage } from "@/lib/types";
import { breadcrumbNode, graph, JsonLd, webPageNode } from "@/lib/seo";
import { site } from "@/lib/site";
import { Markdown } from "@/components/blocks/Markdown";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Icon } from "@/components/ui/Icons";
import { Picture } from "@/components/ui/Picture";
import { Container, Section } from "@/components/ui/Section";

/**
 * A new page made in Sanity (type "contentPage"): the site's header and
 * footer, the title as the H1, an optional intro line and photo, the text,
 * and the same appointment box the blog posts use. Built from existing parts
 * only. Extra JSON-LD from the document goes through JsonLd, which strips
 * every rating and review (lib/jsonld-guard.ts).
 */
export function ContentPageView({ page }: { page: ContentPage }) {
  const crumbs = [{ name: "Home", path: "/" }, { name: page.title, path: page.path }];
  const extra = page.structuredData.flatMap((d) => (Array.isArray(d["@graph"]) ? (d["@graph"] as Record<string, unknown>[]) : [d])).map((d) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== "@context")));
  return (
    <>
      <Section className="border-b hairline bg-warm" tight>
        <Container>
          <div className="mx-auto max-w-[72ch]">
            <Breadcrumbs items={crumbs} />
            <h1 className="mt-8">{page.title}</h1>
            {page.intro && <p className="lead mt-5">{page.intro}</p>}
          </div>
        </Container>
      </Section>
      <Section className="bg-warm">
        <Container>
          <div className="mx-auto max-w-[72ch]">
            {page.image && (
              <div className="mb-10 overflow-hidden rounded-lg shadow-lift ring-1 ring-ink-900/5" style={{ aspectRatio: "3 / 2" }}>
                <Picture image={page.image} priority sizes="(min-width: 1024px) 520px, 100vw" className="h-full w-full object-cover" />
              </div>
            )}
            <Markdown source={page.body} />
            <div className="mt-14 rounded-lg bg-olive-700 p-6 text-white">
              <p className="text-lg font-semibold">Want to talk it through?</p>
              <p className="mt-1.5 text-white/80">Your first visit is an exam and a conversation about your options with our team.</p>
              <a href={site.bookingUrl} target="_blank" rel="noopener noreferrer" className="btn btn-light mt-5 w-full">Request an appointment</a>
              <a href={`tel:${site.phone.tel}`} className="mt-2 flex min-h-11 items-center justify-center gap-2 text-white/90 hover:text-white"><Icon.phone className="h-4 w-4" /> {site.phone.display}</a>
            </div>
          </div>
        </Container>
      </Section>
      <JsonLd data={graph([webPageNode(page.path, page.seo?.title || page.title, page.seo?.description ?? ""), breadcrumbNode(crumbs), ...extra])} />
    </>
  );
}
