import type { Page } from "@/lib/types";
import { breadcrumbNode, graph, JsonLd, PageJsonLd, webPageNode } from "@/lib/seo";
import { Sections } from "@/components/sections";
import { swapped } from "@/lib/content";

/** Renders a flexible Page document plus its WebPage/Breadcrumb JSON-LD. */
export async function PageView({ page, extraNodes = [] }: { page: Page; extraNodes?: Record<string, unknown>[] }) {
  // the client's photo and word swaps (lib/photo-swaps.ts, TTR-6226) on what the page shows only; the JSON-LD keeps the built-in copy
  const sections = await swapped(page.path, page.sections);
  const crumbs = page.path === "/" ? [{ name: "Home", path: "/" }] : [{ name: "Home", path: "/" }, { name: page.breadcrumb ?? page.title, path: page.path }];
  return (
    <>
      <Sections sections={sections} crumbs={page.path === "/" ? undefined : crumbs} />
      <PageJsonLd path={page.path} />
      <JsonLd data={graph([webPageNode(page.path, page.seo?.title || page.title, page.seo?.description ?? ""), breadcrumbNode(crumbs), ...extraNodes])} />
    </>
  );
}
