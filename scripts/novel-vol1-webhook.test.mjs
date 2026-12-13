import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import ts from "typescript";
import { readdirSync } from "node:fs";

const source = await readFile(new URL("../supabase/functions/stripe-webhook/index.ts", import.meta.url), "utf8");
const fixtureKey = "local-fixture";
const digest = createHash("sha256").update(fixtureKey).digest("hex");
let status = null;
let lastUpsert = null;
const client = {
  from: () => ({
    select() { return this; },
    eq() { return this; },
    maybeSingle: () => ({ data: status ? { status } : null, error: null }),
    upsert: async (row) => { lastUpsert = row; return { error: null }; },
  }),
};
globalThis.bundleTestClient = client;
const fixture = source.replace(/^import .*createClient.*$/m, "const createClient = () => globalThis.bundleTestClient;")
  .replace(/^const WEBHOOK_TOKEN_SHA256\s*=.*$/m, 'const WEBHOOK_TOKEN_SHA256 = "' + digest + '";')
  .replace("Deno.serve(handle);", "");
globalThis.Deno = { env: { get: () => "fixture" } };
const js = ts.transpileModule(fixture, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { handle } = await import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));

const ACCESS_KEY = "12345678-1234-4234-8234-123456789abc";

async function novel(overrides = {}) {
  lastUpsert = null;
  const session = {
    id: "cs_live_abcdefghijkl",
    mode: "payment",
    livemode: true,
    payment_status: "paid",
    payment_link: "plink_1UjqpvFAzopdCCaxMnbC1mGM",
    amount_total: 990,
    currency: "AUD",
    client_reference_id: "novel-vol1-" + ACCESS_KEY,
    metadata: { series: "novel-vol1", product: "novel-vol1" },
    ...overrides,
  };
  return handle(new Request("https://fixture.invalid/?key=" + fixtureKey, {
    method: "POST",
    body: JSON.stringify({ id: "evt_fixture", type: "checkout.session.completed", livemode: true, data: { object: session } }),
  }));
}

test("authorizes a paid novel-vol1 session at 990 aud", async () => {
  status = null;
  const response = await novel();
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.status, "paid");
  assert.equal(lastUpsert.product_id, "novel-vol1");
  assert.equal(lastUpsert.system_id, null);
  assert.equal(lastUpsert.access_key, ACCESS_KEY);
  assert.equal(lastUpsert.amount_cents, 990);
  assert.equal(lastUpsert.currency, "aud");
});

const promoSession = {
  amount_total: 0,
  amount_subtotal: 990,
  total_details: { amount_discount: 990 },
  payment_intent: null,
};

for (const payment_status of ["paid", "no_payment_required"]) {
  test(`records a fully discounted novel-vol1 session as paid (${payment_status})`, async () => {
    status = null;
    const response = await novel({ ...promoSession, payment_status });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).status, "paid");
    assert.equal(lastUpsert.product_id, "novel-vol1");
    assert.equal(lastUpsert.amount_cents, 0);
    assert.equal(lastUpsert.currency, "aud");
    assert.equal(lastUpsert.status, "paid");
    assert.equal(lastUpsert.payment_intent_id, undefined);
  });
}

for (const [name, input] of Object.entries({
  amount: { amount_total: 3990 },
  missingDiscount: { ...promoSession, total_details: undefined },
  partialDiscount: { ...promoSession, total_details: { amount_discount: 989 } },
  wrongSubtotal: { ...promoSession, amount_subtotal: 989 },
  missingTotal: { ...promoSession, amount_total: null },
  currency: { currency: "usd" },
  mode: { mode: "subscription" },
  liveSession: { livemode: false },
  unrelatedProduct: { metadata: {} },
  unrelatedLink: { payment_link: "plink_unrelated" },
})) {
  test("rejects novel-vol1 with invalid " + name, async () => {
    status = null;
    assert.equal((await novel(input)).status, 400);
    assert.equal(lastUpsert, null);
  });
}

test("does not grant a second time for an already paid novel-vol1 session", async () => {
  status = "paid";
  const body = await (await novel()).json();
  assert.equal(body.ignored, "ALREADY_PAID");
});

test("keeps already refunded standard and promo novel-vol1 sessions refunded", async () => {
  status = "refunded";
  for (const session of [{}, promoSession]) {
    const body = await (await novel(session)).json();
    assert.equal(body.ignored, "ALREADY_REFUNDED");
    assert.equal(lastUpsert, null);
  }
});

test("source files use one title constant and no candidate book titles", async () => {
  const root = new URL("../", import.meta.url);
  const constant = await readFile(new URL("../src/lib/novel-vol1.ts", import.meta.url), "utf8");
  assert.match(constant, /export const SERIES_TITLE = "《九天破妄記》·卷一"/);
  const banned = ["日光無主", "人間不跪", "人間火種", "天條請附理由", "神權已讀不回", "萬物皆有席位"];
  const files = [
    "src/lib/novel-vol1.ts",
    "src/lib/report-access.ts",
    "src/lib/public-changelog.ts",
    "src/routes/serial.vol1.tsx",
    "supabase/functions/stripe-webhook/index.ts",
    "supabase/functions/stripe-checkout/index.ts",
  ];
  for (const file of files) {
    const text = await readFile(new URL(file, root), "utf8");
    for (const title of banned) assert.equal(text.includes(title), false, file + " contains " + title);
  }
  // "改天" is too short to scan the whole repo safely; keep it off the page and constant.
  const page = await readFile(new URL("../src/routes/serial.vol1.tsx", import.meta.url), "utf8");
  assert.equal(page.includes("改天"), false);
});

test("the novel-vol1 migration is additive and allows 990 aud", async () => {
  const sql = await readFile(new URL("../supabase/migrations/20261206060000_novel_vol1_entitlement.sql", import.meta.url), "utf8");
  assert.match(sql, /novel-vol1/);
  assert.match(sql, /amount_cents = 990/);
  assert.match(sql, /currency = 'aud'/);
  assert.match(sql, /product_id = 'bundle'/);
  const names = readdirSync(new URL("../supabase/migrations/", import.meta.url)).filter((name) => name.endsWith(".sql"));
  assert.equal(names.includes("20261206060000_novel_vol1_entitlement.sql"), true);
});
