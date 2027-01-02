// The form guard (TTR-5054) on the Valencia site: with TTR_FORM_SECRET set, the copy for TTR OS is signed (HMAC-SHA256 of the exact
// body, with ttr_ts and ttr_ip) and counts as delivered only when TTR OS answers 200 with ok=true; a refusal is final. Without the
// secret nothing changes: the same unsigned copy as before.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { deliverLead, type Lead } from "./lead.ts";
import { signedBody, ttrOsSignature } from "./ttr-os-sign.ts";

const lead: Lead = { form: "Contact form", page: "https://www.valenciasmileexpert.com/contact/", fields: { "First name": "TTR TEST", Email: "admin@ttrdigitalmarketing.com" },
  values: { first_name: "TTR TEST", email: "admin@ttrdigitalmarketing.com", message: "[TEST] hello" }, utm: {}, submittedAt: "2027-01-02T00:00:00Z", ip: "203.0.113.9" };

async function withFetch(answer: () => Response, env: Record<string, string | undefined>, run: (calls: { url: string; init: RequestInit }[]) => Promise<void>) {
  const real = globalThis.fetch, saved: Record<string, string | undefined> = {};
  const calls: { url: string; init: RequestInit }[] = [];
  for (const k of ["TTR_FORM_SECRET", "GHL_WEBHOOK_URL", "RESEND_API_KEY", "LEAD_EMAIL_TO"]) { saved[k] = process.env[k]; delete process.env[k]; }
  Object.assign(process.env, env);
  globalThis.fetch = (async (url: string, init: RequestInit) => { calls.push({ url: String(url), init }); return answer(); }) as typeof fetch;
  try { await run(calls); } finally {
    globalThis.fetch = real;
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
}

test("signed: the exact body is signed, with ttr_ts and the visitor's address; kept means delivered", async () => {
  await withFetch(() => new Response(JSON.stringify({ ok: true, outcome: "lead" }), { status: 200 }), { TTR_FORM_SECRET: "s3cret" }, async (calls) => {
    const r = await deliverLead(lead);
    assert.equal(r.delivered, true);
    assert.equal(calls.length, 1);
    const body = String(calls[0].init.body), headers = calls[0].init.headers as Record<string, string>;
    assert.equal(headers["x-ttr-signature"], createHmac("sha256", "s3cret").update(body, "utf8").digest("hex"));
    const q = new URLSearchParams(body);
    assert.equal(q.get("ttr_ip"), "203.0.113.9"); assert.ok(Number(q.get("ttr_ts")) > 0); assert.equal(q.get("f_email"), "admin@ttrdigitalmarketing.com");
  });
});

test("signed: a refusal (a pitch, a bad signature) is not delivered and is not tried again", async () => {
  await withFetch(() => new Response(JSON.stringify({ ok: false, outcome: "refused", reason: "bad_signature" }), { status: 200 }), { TTR_FORM_SECRET: "s3cret" }, async (calls) => {
    const r = await deliverLead(lead);
    assert.equal(r.delivered, false);
    assert.equal(calls.length, 1);
  });
});

test("no secret: the same unsigned copy as before, and a 204 is delivered", async () => {
  await withFetch(() => new Response(null, { status: 204 }), {}, async (calls) => {
    const r = await deliverLead(lead);
    assert.equal(r.delivered, true);
    const headers = calls[0].init.headers as Record<string, string>;
    assert.equal(headers["x-ttr-signature"], undefined);
    assert.equal(new URLSearchParams(String(calls[0].init.body)).get("ttr_ts"), null);
  });
});

test("signedBody and ttrOsSignature are stable", () => {
  const b = signedBody(new URLSearchParams({ k: "key", f_name: "x" }), { now: 1000, ip: "1.2.3.4" });
  assert.equal(b, "k=key&f_name=x&ttr_bot=unknown&ttr_ip=1.2.3.4&ttr_ts=1000");
  assert.equal(ttrOsSignature(b, "s"), createHmac("sha256", "s").update(b).digest("hex"));
});
