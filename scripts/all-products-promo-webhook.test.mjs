import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import ts from "typescript";

// Owner 2026-12-13: ZHAOWU2026 (100% off) must unlock every paid product, not only 卷一.
const source = await readFile(new URL("../supabase/functions/stripe-webhook/index.ts", import.meta.url), "utf8");
const fixtureKey = "local-fixture";
const digest = createHash("sha256").update(fixtureKey).digest("hex");
let lastUpsert = null;
globalThis.allProductsTestClient = {
  from: () => ({
    select() { return this; },
    eq() { return this; },
    maybeSingle: () => ({ data: null, error: null }),
    upsert: async (row) => { lastUpsert = row; return { error: null }; },
  }),
};
const fixture = source.replace(/^import .*createClient.*$/m, "const createClient = () => globalThis.allProductsTestClient;")
  .replace(/^const WEBHOOK_TOKEN_SHA256\s*=.*$/m, 'const WEBHOOK_TOKEN_SHA256 = "' + digest + '";')
  .replace("Deno.serve(handle);", "");
globalThis.Deno = { env: { get: () => "fixture" } };
const js = ts.transpileModule(fixture, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { handle } = await import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));

const ACCESS_KEY = "12345678-1234-4234-8234-123456789abc";
const cases = [
  ["bazi deep aud", "plink_1USFDVFAzopdCCaxPfQyQj5c", "aud", 2490, "system", "bazi"],
  ["ziwei deep usd", "plink_1USFDLFAzopdCCaxvBb5LiS3", "usd", 1690, "system", "ziwei"],
  ["western standard aud", "plink_1UP3okFAzopdCCaxZRHjxXQj", "aud", 1490, "system", "western"],
  ["palm standard cny", "plink_1UP3ooFAzopdCCaxurLK18pw", "cny", 6800, "system", "palm"],
  ["bundle aud", "plink_1UgCyHFAzopdCCaxmKlvAkVT", "aud", 3990, "bundle", null],
  ["bundle usd legacy", "plink_1UfFodFAzopdCCaxGspp7VGQ", "usd", 2690, "bundle", null],
];

async function post(link, currency, subtotal, overrides = {}) {
  lastUpsert = null;
  const session = {
    id: "cs_live_abcdefghijkl", mode: "payment", livemode: true, payment_status: "no_payment_required",
    payment_link: link, currency, amount_total: 0, amount_subtotal: subtotal,
    total_details: { amount_discount: subtotal }, payment_intent: null,
    client_reference_id: ACCESS_KEY, metadata: {}, ...overrides,
  };
  return handle(new Request("https://fixture.invalid/?key=" + fixtureKey, {
    method: "POST",
    body: JSON.stringify({ id: "evt_fixture", type: "checkout.session.completed", livemode: true, data: { object: session } }),
  }));
}

for (const [name, link, currency, subtotal, product, system] of cases) {
  for (const payment_status of ["paid", "no_payment_required"]) {
    test("records a 100%-off " + name + " session as paid (" + payment_status + ")", async () => {
      const response = await post(link, currency, subtotal, { payment_status });
      assert.equal(response.status, 200);
      assert.equal((await response.json()).status, "paid");
      assert.equal(lastUpsert.product_id, product);
      assert.equal(lastUpsert.system_id, system);
      assert.equal(lastUpsert.amount_cents, 0);
      assert.equal(lastUpsert.currency, currency);
      assert.equal(lastUpsert.status, "paid");
    });
  }
}

test("rejects zero-amount sessions that are not a full discount of the list price", async () => {
  const [, link, currency, subtotal] = cases[0];
  for (const overrides of [
    { total_details: { amount_discount: subtotal - 1 } },
    { total_details: undefined },
    { amount_subtotal: subtotal - 1, total_details: { amount_discount: subtotal - 1 } },
    { amount_subtotal: undefined },
  ]) {
    assert.equal((await post(link, currency, subtotal, overrides)).status, 400);
    assert.equal(lastUpsert, null);
  }
  assert.equal((await post("plink_unknown", currency, subtotal)).status, 400);
});

test("a zero-amount session never counts as paid while unpaid", async () => {
  const [, link, currency, subtotal] = cases[0];
  const response = await post(link, currency, subtotal, { payment_status: "unpaid" });
  assert.equal((await response.json()).status, "pending");
});
