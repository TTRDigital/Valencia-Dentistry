import { isPreview } from "@/lib/content";

/**
 * TTR OS client review bar: lets the client leave notes and edit the words on
 * their review link. Loads only on a TTR OS draft preview (draft mode, turned
 * on by a signed /api/preview link) or on a Vercel preview deployment.
 * Normal visitors on the live site get nothing.
 */
export const REVIEW_BAR_SRC = "https://ttr-portal.vercel.app/api/site/notes/bar";

export async function ReviewBar() {
  const on = process.env.VERCEL_ENV === "preview" || (await isPreview());
  if (!on) return null;
  return <script defer src={REVIEW_BAR_SRC} />;
}
