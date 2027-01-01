/**
 * TTR OS lead capture: builds the form-encoded body for
 * POST https://portal.ttrdigitalmarketing.com/api/site/form (answers 204).
 * Pure (no server-only import) so it can be unit tested with node:test.
 */
export const TTR_OS_FORM_URL = "https://portal.ttrdigitalmarketing.com/api/site/form";
// Public site key: it already ships to every visitor in the TTR OS tracker tag.
export const TTR_OS_PUBLIC_SITE_KEY = "Sb6ar7iYfoIg6TakR5qtbA";

export const TTR_OS_FIELDS = ["first_name", "last_name", "name", "phone", "email", "service", "preferred_time", "message", "consent", "spam_check"] as const;

export type TtrOsInput = {
  siteKey?: string;
  form: string;
  /** Full URL (or path) of the page the form was submitted on. */
  page: string;
  referrer?: string;
  /** Landing page URL with its utm query, if known. */
  landing?: string;
  /** The visit's UTM tags and ad click ids (TTR-6106), sent as f_utm_source ... f_gclid, f_fbclid: TTR OS reads them for the lead's source. */
  tags?: Record<string, string | undefined>;
  /** Raw form values keyed by input name (first_name, phone, ...). */
  values: Record<string, string | undefined>;
};
/** The tags TTR OS reads from a form (the same set as the other TTR client sites' forms). */
export const TTR_OS_TAGS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"] as const;

function pathOf(page: string) {
  if (!page) return "/";
  try {
    const u = new URL(page, "https://x.invalid");
    return u.pathname || "/";
  } catch {
    return page;
  }
}

export function ttrOsBody(input: TtrOsInput): URLSearchParams {
  const v = input.values;
  const s = (x?: string) => (x == null ? "" : String(x).trim());
  const body = new URLSearchParams();
  body.set("k", s(input.siteKey) || TTR_OS_PUBLIC_SITE_KEY);
  body.set("p", pathOf(s(input.page)));
  if (s(input.referrer)) body.set("r", s(input.referrer));
  // The landing page (the first page of the visit, with its tags); else the page the form was sent from, so TTR OS always has an address to read.
  const landing = s(input.landing) || (/^https?:\/\//.test(s(input.page)) ? s(input.page) : "");
  if (landing) body.set("u", landing);
  for (const name of TTR_OS_FIELDS) {
    let val = s(v[name]);
    if (name === "name" && !val) val = [s(v.first_name), s(v.last_name)].filter(Boolean).join(" ");
    if (name === "consent" && val) val = "yes";
    if (val) body.set(`f_${name}`, val);
  }
  for (const k of TTR_OS_TAGS) { const t = s(input.tags?.[k]).slice(0, 300); if (t) body.set(`f_${k}`, t); }
  body.set("f_form", s(input.form));
  return body;
}
