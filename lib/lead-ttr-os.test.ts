/**
 * The TTR OS copy of a lead (lib/lead.ts): what counts as delivered, signed and unsigned (TTR-4129).
 *   npm test
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { deliverLead, type Lead } from "./lead.ts";
import { signature } from "./ttr-os-signed.ts";

const LEAD: Lead = { form: "Appointment request", page: "https://www.valenciasmileexpert.com/contact/", fields: { Name: "Pat Example", Phone: "6615550100" }, values: { name: "Pat Example", phone: "6615550100" }, utm: {}, submittedAt: "2026-12-13T12:00:00Z", ip: "203.0.113.8" };
const SECRET = "9".repeat(64);
const realFetch = globalThis.fetch, realError = console.error;
let calls: RequestInit[] = [];
let logs: string[] = [];

function ttrOs(...answers: [number, Record<string, unknown> | null][]) {
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    calls.push(init);
    const [status, json] = answers[Math.min(calls.length - 1, answers.length - 1)];
    return new Response(json === null ? null : JSON.stringify(json), { status });
  }) as typeof fetch;
}

beforeEach(() => {
  calls = [];
  logs = [];
  console.error = (...a: unknown[]) => void logs.push(a.map(String).join(" "));
  for (const k of ["TTR_FORM_SECRET", "GHL_WEBHOOK_URL", "RESEND_API_KEY", "LEAD_EMAIL_TO"]) delete process.env[k];
});
afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
  delete process.env.TTR_FORM_SECRET;
});

test("no form secret: unsigned as before, and TTR OS's 204 counts", async () => {
  ttrOs([204, null]);
  assert.equal((await deliverLead(LEAD)).delivered, true);
  assert.equal((calls[0].headers as Record<string, string>)["x-ttr-signature"], undefined);
});

test("with the form secret: signed, and only ok=true counts", async () => {
  process.env.TTR_FORM_SECRET = SECRET;
  ttrOs([200, { ok: true, outcome: "lead", reason: null }]);
  assert.equal((await deliverLead(LEAD)).delivered, true);
  const raw = String(calls[0].body);
  assert.equal((calls[0].headers as Record<string, string>)["x-ttr-signature"], signature(raw, SECRET));
  assert.equal(new URLSearchParams(raw).get("ttr_ip"), "203.0.113.8");
});

test("with the form secret: a refusal or an empty 204 is not delivered, and a refusal is not retried", async () => {
  process.env.TTR_FORM_SECRET = SECRET;
  ttrOs([200, { ok: false, outcome: "refused", reason: "rate_limit" }]);
  assert.equal((await deliverLead(LEAD)).delivered, false);
  assert.equal(calls.length, 1);
  assert.match(logs.join("\n"), /answered 200 \(outcome refused, reason rate_limit\)/);
  calls = [];
  ttrOs([401, { ok: false, outcome: "refused", reason: "signature" }]);
  assert.equal((await deliverLead(LEAD)).delivered, false);
  assert.equal(calls.length, 1);
  calls = [];
  ttrOs([204, null]);
  assert.equal((await deliverLead(LEAD)).delivered, false);
});

test("a 5xx is retried, and a later ok=true is delivered", async () => {
  process.env.TTR_FORM_SECRET = SECRET;
  ttrOs([503, null], [200, { ok: true, outcome: "lead", reason: null }]);
  assert.equal((await deliverLead(LEAD)).delivered, true);
  assert.equal(calls.length, 2);
});
