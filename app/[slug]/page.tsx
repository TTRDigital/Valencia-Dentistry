import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentPageView } from "@/components/ContentPageView";
import { LegalView } from "@/components/LegalView";
import { PageView } from "@/components/PageView";
import { PostView } from "@/components/PostView";
import { getAddition, getContentPage, getContentPages, getLegalPage, getLegalPages, getPage, getPages, getPost, getPosts } from "@/lib/content";
import { pageWithAddition, postWithAddition } from "@/lib/content/apply-addition";
import { buildMetadata } from "@/lib/seo";

/**
 * Root-level URLs: flexible pages (/about/, /contact/ …), legal pages and the
 * blog posts, which live at the site root on the current site (/dental-implants-cost/).
 * Last come the new pages made in Sanity (type "contentPage"): they are only
 * looked up when no built-in page, legal page or post has the address, so a
 * new page can never take an existing one.
 */
type Props = { params: Promise<{ slug: string }> };
/** true: a page that exists only in Sanity (a new post, or a scratch draft in preview) renders on demand; unknown slugs still 404. */
export const dynamicParams = true;

export async function generateStaticParams() {
  const [pages, legal, posts, added] = await Promise.all([getPages(), getLegalPages(), getPosts(), getContentPages()]);
  const slugs = [...pages.filter((p) => /^\/[^/]+\/$/.test(p.path)).map((p) => p.slug), ...legal.map((l) => l.slug), ...posts.map((p) => p.slug), ...added.map((p) => p.slug)];
  return [...new Set(slugs)].map((slug) => ({ slug }));
}

async function resolve(slug: string) {
  const page = await getPage(slug);
  if (page && page.path === `/${slug}/`) return { kind: "page" as const, page };
  const legal = await getLegalPage(slug);
  if (legal) return { kind: "legal" as const, legal };
  const post = await getPost(slug);
  if (post) return { kind: "post" as const, post };
  const added = await getContentPage(slug);
  if (added) return { kind: "added" as const, added };
  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const r = await resolve(slug);
  if (!r) return {};
  if (r.kind === "page") return buildMetadata({ title: r.page.seo?.title || r.page.title, description: r.page.seo?.description ?? "", path: r.page.path, noindex: r.page.seo?.noindex, image: r.page.seo?.ogImage?.src });
  if (r.kind === "legal") return buildMetadata({ title: r.legal.seo?.title || r.legal.title, description: r.legal.seo?.description ?? "", path: r.legal.path, noindex: r.legal.seo?.noindex });
  if (r.kind === "added") return buildMetadata({ title: r.added.seo?.title || r.added.title, description: r.added.seo?.description ?? "", path: r.added.path, noindex: r.added.seo?.noindex, image: r.added.seo?.ogImage?.src || r.added.image?.src });
  return buildMetadata({ title: r.post.seoTitle || r.post.title, description: r.post.description || r.post.excerpt, path: r.post.path, image: r.post.image || undefined, type: "article", publishedTime: r.post.datePublished, modifiedTime: r.post.dateModified });
}

export default async function RootSlugPage({ params }: Props) {
  const { slug } = await params;
  const r = await resolve(slug);
  if (!r) notFound();
  // A published page addition from TTR OS (TTR-5678) on a built-in page or post: nothing changes without one.
  if (r.kind === "page") return <PageView page={pageWithAddition(r.page, await getAddition(r.page.path))} />;
  if (r.kind === "legal") return <LegalView page={r.legal} />;
  if (r.kind === "added") return <ContentPageView page={r.added} />;
  return <PostView post={postWithAddition(r.post, await getAddition(r.post.path))} />;
}
