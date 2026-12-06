import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, rm } from "node:fs/promises";
import { tsImport } from "tsx/esm/api";

const checkoutTestUrl = new URL("./.novel-vol1-checkout-runtime.test.ts", import.meta.url);
let checkoutSource = await readFile(new URL("../supabase/functions/stripe-checkout/index.ts", import.meta.url), "utf8");
checkoutSource = checkoutSource.replace(/^import .*;\r?\n/, "").replace("if (D?.serve) D.serve((req: Request) => handle(req));", "");
await writeFile(checkoutTestUrl, checkoutSource);
const { handle } = await tsImport(checkoutTestUrl.href, import.meta.url);
await rm(checkoutTestUrl);

let lastStripe;
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  lastStripe = { url: String(url), init };
  if (init?.signal === "throw") throw new Error("no");
  return Response.json({
    id: "cs_test_mocknovel1234567890",
    mode: "payment",
    url: "https://checkout.stripe.com/c/pay/cs_test_mocknovel1234567890",
  });
};
test.after(() => { globalThis.fetch = originalFetch; });

const env = {
  supabaseUrl: "https://mock.supabase.co",
  supabaseSecretKey: "service_role_mock_only",
  stripeSecretKey: "sk_test_mock",
  stripePriceNovelVol1: "price_1234567890abcdefghij",
  origins: "https://zhao-wu.com",
};
const accessKey = "12345678-1234-4234-8234-123456789abc";

function post(body, extraEnv = {}) {
  return handle(new Request("https://zhao-wu.com/functions/v1/stripe-checkout", {
    method: "POST",
    headers: { origin: "https://zhao-wu.com", "content-type": "application/json" },
    body: JSON.stringify(body),
  }), { ...env, ...extraEnv });
}

test("creates a one-time checkout session for novel-vol1", async () => {
  lastStripe = null;
  const response = await post({ product: "novel-vol1", access_key: accessKey });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.url, "https://checkout.stripe.com/c/pay/cs_test_mocknovel1234567890");
  const params = new URLSearchParams(lastStripe.init.body);
  assert.equal(params.get("mode"), "payment");
  assert.equal(params.get("client_reference_id"), "novel-vol1-" + accessKey);
  assert.equal(params.get("metadata[series]"), "novel-vol1");
  assert.equal(params.get("line_items[0][price]"), "price_1234567890abcdefghij");
  assert.equal(params.get("mode") === "subscription", false);
});

test("returns PRICE_NOT_CONFIGURED when the price env is missing", async () => {
  const response = await post({ product: "novel-vol1", access_key: accessKey }, { stripePriceNovelVol1: "" });
  const body = await response.json();
  assert.equal(response.status, 503);
  assert.equal(body.error.code, "PRICE_NOT_CONFIGURED");
});

test("existing GET verification still works", async () => {
  const admin = {
    from() {
      return {
        select() { return this; },
        eq() { return this; },
        async maybeSingle() { return { data: { product_id: "system", system_id: "bazi", status: "paid" }, error: null }; },
      };
    },
  };
  const response = await handle(
    new Request("https://zhao-wu.com/functions/v1/stripe-checkout?session_id=cs_test_mockpaid1234567890"),
    { supabaseUrl: "https://mock.supabase.co", supabaseSecretKey: "service_role_mock_only" },
    admin,
  );
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.paid, true);
  assert.equal(body.product, "system");
});
