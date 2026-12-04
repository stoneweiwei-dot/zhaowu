import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import ts from "typescript";

const source = await readFile(new URL("../supabase/functions/stripe-webhook/index.ts", import.meta.url), "utf8");
const fixtureKey = "local-fixture";
const digest = createHash("sha256").update(fixtureKey).digest("hex");
let status = null;
const client = {
  from: () => ({
    select() { return this; },
    eq() { return this; },
    maybeSingle: () => ({ data: status ? { status } : null, error: null }),
  }),
};
globalThis.bundleTestClient = client;
const fixture = source.replace(/^import .*createClient.*$/m, "const createClient = () => globalThis.bundleTestClient;")
  .replace(/^const WEBHOOK_TOKEN_SHA256\s*=.*$/m, 'const WEBHOOK_TOKEN_SHA256 = "' + digest + '";')
  .replace("Deno.serve(handle);", "");
globalThis.Deno = { env: { get: () => "fixture" } };
const js = ts.transpileModule(fixture, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { handle } = await import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));
async function direct(overrides) {
  const session = { id: "cs_live_abcdefghijkl", mode: "payment", livemode: true, payment_status: "paid",
    amount_total: 3990, currency: "AUD", metadata: { system: "bundle" }, ...overrides };
  return handle(new Request("https://fixture.invalid/?key=" + fixtureKey, { method: "POST",
    body: JSON.stringify({ id: "evt_fixture", type: "checkout.session.completed", livemode: true, data: { object: session } }) }));
}
for (const [name, input] of Object.entries({ amount: { amount_total: 399 }, currency: { currency: "usd" },
  unpaid: { payment_status: "unpaid" }, mode: { mode: "subscription" }, sandbox: { livemode: false }, unknownProduct: { metadata: {} } })) {
  test("rejects direct bundle with invalid " + name, async () => assert.equal((await direct(input)).status, 400));
}
test("skips an unbound customer and preserves paid and refunded sessions", async () => {
  assert.equal((await (await direct({ customer_email: "unknown@example.invalid" })).json()).skipped, "NO_VERIFIED_ACCESS_KEY");
  for (const [existing, expected] of [["paid", "ALREADY_PAID"], ["refunded", "ALREADY_REFUNDED"]]) {
    status = existing;
    assert.equal((await (await direct({})).json()).ignored, expected);
  }
});
