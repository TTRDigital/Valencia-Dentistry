import type { Page } from "@/lib/types";
import { breadcrumbNode, graph, JsonLd, PageJsonLd, webPageNode } from "@/lib/seo";
import { Sections } from "@/components/sections";

/** Renders a flexible Page document plus its WebPage/Breadcrumb JSON-LD. */
export function PageView({ page, extraNodes = [] }: { page: Page; extraNodes?: Record<string, unknown>[] }) {
  const crumbs = page.path === "/" ? [{ name: "Home", path: "/" }] : [{ name: "Home", path: "/" }, { name: page.breadcrumb ?? page.title, path: page.path }];
  return (
    <>
      <Sections sections={page.sections} crumbs={page.path === "/" ? undefined : crumbs} />
      <PageJsonLd path={page.path} />
      <JsonLd data={graph([webPageNode(page.path, page.seo?.title || page.title, page.seo?.description ?? ""), breadcrumbNode(crumbs), ...extraNodes])} />
    </>
  );
}
