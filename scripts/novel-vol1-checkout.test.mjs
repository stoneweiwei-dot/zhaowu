import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(new URL("../supabase/functions/stripe-checkout/index.ts", import.meta.url), "utf8");
const fixture = source.replace(/^import .*;\r?\n/, "");
const { outputText } = ts.transpileModule(fixture, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
});
const { handle } = await import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));
const endpoint = "https://zhao-wu.com/functions/v1/stripe-checkout";
const accessKey = "12345678-1234-4234-8234-123456789abc";

test("checkout session creation stays on Stripe Payment Links", async () => {
  const response = await handle(new Request(endpoint, { method: "POST" }), {});
  assert.equal(response.status, 405);
  assert.equal((await response.json()).error.code, "PAYMENT_LINKS_ONLY");
});

test("looks up the latest serial entitlement for this browser and product", async () => {
  const filters = [];
  const row = { product_id: "novel-vol1", system_id: null, status: "paid" };
  const admin = {
    from(table) {
      assert.equal(table, "report_purchase_entitlements");
      return {
        select() { return this; },
        eq(column, value) { filters.push([column, value]); return this; },
        order() { return this; },
        async limit() { return { data: [row], error: null }; },
      };
    },
  };
  const response = await handle(new Request(endpoint + "?" + new URLSearchParams({
    access_key: accessKey,
    product: "novel-vol1",
  })), {}, admin);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.paid, true);
  assert.equal(body.product, "novel-vol1");
  assert.deepEqual(filters, [["access_key", accessKey], ["product_id", "novel-vol1"]]);
});
