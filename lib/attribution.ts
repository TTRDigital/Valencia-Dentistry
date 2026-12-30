/**
 * Where a visitor came from, for TTR OS's lead attribution (TTR-6106): the first page of the visit (with its UTM tags and ad click ids), the outside site
 * that sent them, and the tags themselves. Kept in sessionStorage on the first page of a visit (AttributionCapture, on every page), so a visitor who lands
 * on a service page from Google and books from the contact page later still carries them. The same keys as the other TTR client sites' forms.
 * Pure (no browser globals) so it can be unit tested with node:test.
 */
export const ATTRIBUTION_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"] as const;
export const ATTRIBUTION_STORAGE_KEY = "vd_attribution";
export type Attribution = Partial<Record<(typeof ATTRIBUTION_KEYS)[number], string>> & { landing_page?: string; referrer?: string };

/** The tags on an address (only the known keys, never other query values). */
export function tagsOf(href: string): Partial<Record<(typeof ATTRIBUTION_KEYS)[number], string>> {
  const out: Partial<Record<(typeof ATTRIBUTION_KEYS)[number], string>> = {};
  let params: URLSearchParams;
  try { params = new URL(href).searchParams; } catch { return out; }
  for (const k of ATTRIBUTION_KEYS) { const v = params.get(k); if (v) out[k] = v.slice(0, 300); }
  return out;
}

/**
 * What to keep for this page view, or null to keep what is stored. The first page of a visit is kept; a later page replaces it only when it carries new
 * campaign tags (a new ad click). The referrer is kept only when it is another site (a page of this site isn't a source).
 */
export function captureAttribution(href: string, referrer: string, stored: string | null): Attribution | null {
  const fromUrl = tagsOf(href);
  if (stored && !Object.keys(fromUrl).length) return null;
  let origin = "";
  try { origin = new URL(href).origin; } catch { /* keep "" */ }
  const outside = referrer && (!origin || !referrer.startsWith(origin)) ? referrer.slice(0, 1000) : "";
  return { landing_page: href.slice(0, 1000), ...(outside ? { referrer: outside } : {}), ...fromUrl };
}

/** The hidden fields the form sends: the stored visit, else this page. `_landing` and `_ref` go to TTR OS as the landing page and referrer. */
export function attributionFields(stored: string | null, href: string, referrer: string): Record<string, string> {
  let a: Attribution | null = null;
  try { a = stored ? (JSON.parse(stored) as Attribution) : null; } catch { a = null; }
  a = a ?? captureAttribution(href, referrer, null) ?? {};
  const out: Record<string, string> = {};
  for (const k of ATTRIBUTION_KEYS) if (a[k]) out[k] = String(a[k]);
  if (a.landing_page) out._landing = String(a.landing_page);
  if (a.referrer) out._ref = String(a.referrer);
  return out;
}
