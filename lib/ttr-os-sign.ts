import { createHmac } from "node:crypto";

/**
 * The form guard (TTR-5054): the copy for TTR OS signed with the site's form secret (TTR_FORM_SECRET in Vercel), the same
 * contract as the agency's other client sites (TTR-4129). TTR OS then checks the signature and answers what it did:
 * JSON { ok, outcome, reason }, where only 200 with ok=true means it kept the lead. Without the secret nothing changes:
 * the copy goes unsigned, as before. Server only (node:crypto); lib/ttr-os.ts stays importable anywhere.
 */

/** The fields a signed copy adds: when it was signed (TTR OS refuses one older than 5 minutes), the visitor's address (so TTR OS's
 *  limits count the visitor, not this server) and "unknown" for the bot check this site doesn't run (kept, tagged unverified). */
export function signedBody(body: URLSearchParams, o: { now?: number; ip?: string } = {}): string {
  const b = new URLSearchParams(body);
  b.set("ttr_bot", "unknown");
  b.set("ttr_ip", (o.ip || "").slice(0, 64));
  b.set("ttr_ts", String(o.now ?? Date.now()));
  return b.toString();
}

/** x-ttr-signature: lowercase hex HMAC-SHA256 of the exact body, keyed with the form secret. */
export const ttrOsSignature = (body: string, secret: string) => createHmac("sha256", secret).update(body, "utf8").digest("hex");

/** TTR OS's own short words only, never a visitor's details. */
const word = (v: unknown) => (typeof v === "string" && /^[a-z0-9_]{1,40}$/i.test(v) ? v : "");

/** Did TTR OS keep a signed copy? Throws a reason that is safe to log when it didn't. */
export async function keptBySigned(res: Response): Promise<string> {
  const answer = ((await res.json().catch(() => null)) || {}) as { ok?: unknown; outcome?: unknown; reason?: unknown };
  if (res.status === 200 && answer.ok === true) return word(answer.outcome) || "lead";
  const words = [word(answer.outcome), word(answer.reason)].filter(Boolean).join(", ");
  throw new Error(`TTR OS answered ${res.status}${words ? ` (${words})` : ""} to the signed copy`);
}
