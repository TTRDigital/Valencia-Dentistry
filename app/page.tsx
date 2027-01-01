import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageView } from "@/components/PageView";
import { getAddition, getPage } from "@/lib/content";
import { pageWithAddition } from "@/lib/content/apply-addition";
import { buildMetadata, dentistNode, personNode, websiteNode } from "@/lib/seo";
import { CLIENT } from "@/lib/clientPhotos";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("home");
  if (!page) return {};
  return buildMetadata({ title: page.seo?.title || page.title, description: page.seo?.description ?? "", path: "/", image: CLIENT.reception.src });
}

export default async function HomePage() {
  const page = await getPage("home");
  if (!page) notFound();
  // No rating or review structured data (TTR rule); the visible reviews section is unchanged.
  // A published page addition from TTR OS (TTR-5678) for "/": nothing changes without one.
  return <PageView page={pageWithAddition(page, await getAddition("/"))} extraNodes={[websiteNode(), dentistNode(), personNode()]} />;
}
