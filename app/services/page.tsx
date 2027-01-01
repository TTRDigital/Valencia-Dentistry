import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageView } from "@/components/PageView";
import { getAddition, getPage } from "@/lib/content";
import { pageWithAddition } from "@/lib/content/apply-addition";
import { buildMetadata } from "@/lib/seo";
import { CLIENT } from "@/lib/clientPhotos";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("services");
  if (!page) return {};
  return buildMetadata({ title: page.seo?.title || page.title, description: page.seo?.description ?? "", path: "/services/", image: CLIENT.treatmentRoom.src });
}

export default async function ServicesPage() {
  const page = await getPage("services");
  if (!page) notFound();
  return <PageView page={pageWithAddition(page, await getAddition(page.path))} />;   // a published page addition (TTR-5678): nothing changes without one
}
