import assert from "node:assert/strict";
import test from "node:test";
import { serveChapter, paymentState } from "../supabase/functions/novel-chapter/handler.mjs";

const sessionId = "cs_live_ExampleFixture00001";
const accessKey = "synthetic-access-key-00001";
const origin = "https://zhao-wu.com";
const paidRow = { product_id: "novel-vol1", status: "paid", checkout_session_id: sessionId,
  amount_cents: 990, currency: "aud", stripe_event_id: "evt_Synthetic", payment_intent_id: "pi_SyntheticContent01" };
const promoRow = { ...paidRow, amount_cents: 0, payment_intent_id: null };
const fakeChapter = "測試段落甲。\n\n測試段落乙。";
function setup({ row = paidRow, stripe = "paid", body = fakeChapter, published = true } = {}) {
  const calls = [];
  return { calls, deps: {
    origins: new Set([origin]),
    clientKey: "publishable-test",
    ready: true,
    lookup: async (id) => { calls.push(id); return row; },
    checkPayment: async (id) => { calls.push(id); return stripe; },
    chapterExists: async () => published,
    readChapter: async () => { calls.push("read"); return body; },
  } };
}
const post = (payload, opts = {}) => new Request("https://zhao-wu.com/sb/functions/v1/novel-chapter", {
  method: "POST", body: JSON.stringify(payload), headers: { origin, "content-type": "application/json", apikey: "publishable-test", ...opts },
});
for (const credential of [{ sessionId }, { accessKey }]) test(`valid paid purchase returns private text via ${Object.keys(credential)[0]}`, async () => {
  const { deps, calls } = setup();
  const r = await serveChapter(post(credential), deps);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("cache-control"), "private, no-store");
  assert.equal(r.headers.get("access-control-allow-origin"), origin);
  assert.deepEqual(await r.json(), { state: "ready", chapter: fakeChapter });
  assert.deepEqual(calls, [credential, sessionId, "read"]);
});
for (const payment_status of ["paid", "no_payment_required"]) {
  test(`fully discounted purchase unlocks without a PaymentIntent (${payment_status})`, async () => {
    const checkout = { id: sessionId, mode: "payment", amount_total: 0, payment_status, payment_intent: null };
    const { deps, calls } = setup({ row: promoRow, stripe: paymentState(checkout, sessionId) });
    const response = await serveChapter(post({ sessionId }), deps);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { state: "ready", chapter: fakeChapter });
    assert.deepEqual(calls, [{ sessionId }, sessionId, "read"]);
  });
}

for (const [name, opts, status, count] of [
  ["unknown purchase", { row: null }, 403, 1],
  ["purchases must stay paused when the chapter has not been loaded", { row: null, published: false }, 503, 1],
  ["other product", { row: { product_id: "bazi", status: "paid" } }, 403, 1],
  ["pending", { row: { product_id: "novel-vol1", status: "pending" } }, 202, 1],
  ["refunded promo row", { row: { ...promoRow, status: "refunded" } }, 403, 1],
  ["promo row with wrong currency", { row: { ...promoRow, currency: "usd" } }, 503, 1],
  ["refunded row", { row: { product_id: "novel-vol1", status: "refunded" } }, 403, 1],
  ["paid state without aud amount cannot read", { row: { ...paidRow, amount_cents: 1 } }, 503, 1],
  ["paid state without refund-trackable intent cannot read", { row: { ...paidRow, payment_intent_id: null } }, 503, 1],
  ["Stripe revocation", { stripe: "locked" }, 403, 2],
  ["Stripe unavailable", { stripe: "unavailable" }, 503, 2],
  ["missing private body", { body: null }, 503, 3],
]) test(name, async () => {
  const { deps, calls } = setup(opts);
  const r = await serveChapter(post({ sessionId }), deps);
  assert.equal(r.status, status);
  assert.equal("chapter" in await r.json(), false);
  assert.equal(calls.length, count);
  assert.match(r.headers.get("cache-control"), /no-store/);
});
test("anonymous, wrong origin, invalid client key, test checkout ID and overlong bodies cannot reach lookup", async () => {
  const { deps, calls } = setup();
  for (const r of [
    new Request("https://zhao-wu.com/sb/functions/v1/novel-chapter"),
    post({}), post({ sessionId: sessionId.replace("live_", "test_") }),
    post({ sessionId, padding: "a".repeat(1500) }),
    post({ sessionId }, { origin: "https://other.example" }),
    post({ sessionId }, { apikey: "" }),
  ]) {
    const result = await serveChapter(r, deps);
    assert.ok([400, 401, 403, 405].includes(result.status));
    assert.equal("chapter" in await result.json(), false);
  }
  assert.deepEqual(calls, []);
});
test("Stripe requires a paid, non-refunded and undisputed expanded charge for the exact session", () => {
  const checkout = { id: sessionId, mode: "payment", payment_status: "paid",
    payment_intent: { latest_charge: { paid: true, refunded: false, disputed: false, amount_refunded: 0 } } };
  assert.equal(paymentState(checkout, sessionId), "paid");
  assert.equal(paymentState({ ...checkout, amount_total: 990, payment_intent: null }, sessionId), "unavailable");
  assert.equal(paymentState({ ...checkout, amount_total: 0, payment_intent: null, payment_status: "unpaid" }, sessionId), "pending");
  assert.equal(paymentState({ ...checkout, payment_status: "unpaid" }, sessionId), "pending");
  assert.equal(paymentState({ ...checkout, id: "mismatch" }, sessionId), "unavailable");
  assert.equal(paymentState({ ...checkout, payment_intent: "pi_id" }, sessionId), "unavailable");
  for (const charge of [{ refunded: true }, { disputed: true }, { amount_refunded: 1 }]) {
    assert.equal(paymentState({ ...checkout, payment_intent: { latest_charge: { ...checkout.payment_intent.latest_charge, ...charge } } }, sessionId), "locked");
  }
});
