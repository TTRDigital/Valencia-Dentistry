/**
 * The form endpoint (app/api/lead): nobody is thanked for a request that wasn't delivered, and the
 * visitor's clock plays no part. fetch is replaced, so nothing leaves this machine.
 */
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { afterEach, beforeEach, test } from "node:test";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith("@/")) return next(new URL(`../${spec.slice(2)}.ts`, import.meta.url).href, ctx);
    return next(spec === "next/server" ? "next/server.js" : spec, ctx);
  },
});
const { POST } = await import("../app/api/lead/route.ts");

const PATIENT = { first_name: "Pat", last_name: "Example", phone: "(661) 555-0100", consent: "yes", message: "My crown came off", website: "", _form: "Appointment request", _page: "https://www.valenciasmileexpert.com/appointment/" };
const real = { fetch: globalThis.fetch, now: Date.now, warn: console.warn, error: console.error };
let sent: URLSearchParams[] = [];
let logs = "";
let ttrOsStatus = 204;

beforeEach(() => {
  sent = [];
  logs = "";
  ttrOsStatus = 204;
  for (const k of ["TTR_FORM_SECRET", "GHL_WEBHOOK_URL", "RESEND_API_KEY", "LEAD_EMAIL_TO", "TURNSTILE_SECRET_KEY"]) delete process.env[k];
  console.warn = console.error = (...a: unknown[]) => void (logs += a.map(String).join(" "));
  globalThis.fetch = (async (_url: unknown, init: RequestInit) => {
    sent.push(new URLSearchParams(String(init.body)));
    return new Response(null, { status: ttrOsStatus });
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = real.fetch;
  Date.now = real.now;
  console.warn = real.warn;
  console.error = real.error;
});

type Request_ = Parameters<typeof POST>[0];
const url = "https://www.valenciasmileexpert.com/api/lead/";
async function send(extra: Record<string, string>) {
  const res = await POST(new Request(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ ...PATIENT, ...extra }) }) as Request_);
  return { status: res.status, ...((await res.json()) as { ok: boolean; message: string }) };
}
const sendWithoutJs = (extra: Record<string, string>) => POST(new Request(url, { method: "POST", body: new URLSearchParams({ ...PATIENT, ...extra }) }) as Request_);

test("an ordinary request is delivered without a mark", async () => {
  assert.equal((await send({ _ms: "40000" })).ok, true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].get("f_message"), "My crown came off");
  assert.equal(sent[0].get("f_spam_check"), null);
});

test("the visitor's clock plays no part, whatever it says", async () => {
  const now = Date.now();
  for (const off of [-86_400_000, -40_000, 0, 1_000, 40_000, 3_600_000, 86_400_000]) {
    sent = [];
    // _t is what pages opened before this change still send.
    assert.equal((await send({ _ms: "40000", _t: String(now - 40_000 + off) })).ok, true);
    assert.equal((await send({ _t: String(now - 40_000 + off) })).ok, true);
    assert.deepEqual(sent.map((s) => s.get("f_spam_check")), [null, null], `clock off by ${off} ms`);
  }
});

test("a request sent within 3 seconds is delivered, with a mark", async () => {
  for (const _ms of ["0", "1400", "2999"]) {
    sent = [];
    assert.equal((await send({ _ms })).ok, true);
    assert.equal(sent.length, 1);
    assert.match(sent[0].get("f_spam_check") ?? "", /^Possible spam: sent \d\.\d seconds after the page opened$/);
    assert.equal(sent[0].get("f_message"), "My crown came off");
  }
  sent = [];
  await send({ _ms: "3000" });
  assert.equal(sent[0].get("f_spam_check"), null);
});

test("a missing or odd time is delivered unmarked, and a visitor can't write the mark", async () => {
  for (const _ms of ["", "abc", "-5", "NaN"]) assert.equal((await send({ _ms, spam_check: "ok" })).ok, true);
  assert.deepEqual(sent.map((s) => s.get("f_spam_check")), [null, null, null, null]);
});

test("the hidden field stops a request: not delivered, not thanked, told to call, logged without details", async () => {
  const r = await send({ website: "https://example.com", _ms: "40000" });
  assert.equal(r.ok, false);
  assert.equal(r.status, 400);
  assert.match(r.message, /was not sent.*call us/);
  assert.equal(sent.length, 0);
  assert.match(logs, /\[lead\] stopped/);
  assert.doesNotMatch(logs, /Pat|555|crown|example\.com/);
});

test("a failed delivery is not thanked", async () => {
  ttrOsStatus = 400;
  const r = await send({ _ms: "40000" });
  assert.equal(r.ok, false);
  assert.match(r.message, /\(661\) 254-5200/);
});

test("without JavaScript: thanked only when delivered, otherwise sent back to the notice", async () => {
  const ok = await sendWithoutJs({});
  assert.equal(ok.status, 303);
  assert.match(ok.headers.get("location") ?? "", /\/thank-you\/$/);
  assert.equal(sent.length, 1);
  const refused: Record<string, string>[] = [{ website: "x" }, { phone: "123" }, { consent: "" }];
  for (const extra of refused) {
    assert.match((await sendWithoutJs(extra)).headers.get("location") ?? "", /\/appointment\/\?error=1#not-sent$/);
  }
  assert.equal(sent.length, 1);
});
