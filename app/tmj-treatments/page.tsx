import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServiceView } from "@/components/ServiceView";
import { getAddition, getService } from "@/lib/content";
import { serviceWithAddition } from "@/lib/content/apply-addition";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getService("tmj-treatments");
  if (!s) return {};
  return buildMetadata({ title: s.seo?.title || s.name, description: s.seo?.description || s.shortDescription, path: s.path, image: s.hero.image.src });
}

export default async function TmjPage() {
  const s = await getService("tmj-treatments");
  if (!s) notFound();
  const addition = await getAddition(s.path);   // a published page addition from TTR OS (TTR-5678): nothing changes without one
  return <ServiceView s={serviceWithAddition(s, addition)} addition={addition} />;
}
