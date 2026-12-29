import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServiceView } from "@/components/ServiceView";
import { getAddition, getServiceByPath, getServices } from "@/lib/content";
import { serviceWithAddition } from "@/lib/content/apply-addition";
import { buildMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string[] }> };

/** true: a page that exists only in Sanity (a new post, or a scratch draft in preview) renders on demand; unknown slugs still 404. */
export const dynamicParams = true;

export async function generateStaticParams() {
  const services = await getServices();
  return services.filter((s) => s.path.startsWith("/services/")).map((s) => ({ slug: s.path.replace(/^\/services\/|\/$/g, "").split("/") }));
}

async function load(params: Props["params"]) {
  const { slug } = await params;
  return getServiceByPath(`/services/${slug.join("/")}/`);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await load(params);
  if (!s) return {};
  return buildMetadata({ title: s.seo?.title || s.name, description: s.seo?.description || s.shortDescription, path: s.path, image: s.hero.image.src, noindex: s.seo?.noindex });
}

export default async function ServicePage({ params }: Props) {
  const s = await load(params);
  if (!s) notFound();
  // A published page addition from TTR OS (TTR-5678): nothing changes without one.
  const addition = await getAddition(s.path);
  return <ServiceView s={serviceWithAddition(s, addition)} addition={addition} />;
}
