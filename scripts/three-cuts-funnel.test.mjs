import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("cut 1: homepage portals below form are sample only, rest in menu", () => {
  const painted = read("src/components/painted-home.tsx");
  const cards = painted.match(/id="wl-portals"[\s\S]*?<\/nav>/)?.[0] ?? "";
  assert.equal([...cards.matchAll(/key: '/g)].length, 1);
  assert.match(cards, /'\/sample-report'[\s\S]*公開命書示例/);
  assert.doesNotMatch(cards, /pricing|命書價目|命书价目|Report prices/);
  assert.doesNotMatch(cards, /serial-vol1|sky-events|wutong-study/);
  const menu = painted.match(/wl-menu[\s\S]*?<\/nav>/)?.[0] ?? "";
  assert.match(menu, /novel-handoff/); assert.match(menu, /#sky-events/); assert.match(menu, /\/wutong-study/);
});

test("cut 2: pricing proposition on top, unlock primary, free secondary, currency below cards", () => {
  const pricing = read("src/routes/pricing.tsx");
  assert.match(pricing, /data-pricing-proposition[\s\S]*八字完整命書 · A\$24\.90 · 單次 · 無訂閱/);
  assert.ok(pricing.indexOf("data-pricing-proposition") < pricing.indexOf("data-pricing-cards"));
  assert.match(pricing, /data-pricing-primary-cta[\s\S]*解鎖完整命書/);
  assert.match(pricing, /data-pricing-secondary-cta[\s\S]*免費排盤/);
  assert.ok(pricing.indexOf("data-pricing-currency-note") > pricing.indexOf("data-pricing-cards"));
  assert.match(pricing, /trackConversion\("content_cta_clicked", \{ source: "pricing_primary"/);
});

test("cut 2: old CTA wordings gone from src (changelog history excluded)", () => {
  const walk = (d) => readdirSync(new URL(`../${d}`, import.meta.url), { withFileTypes: true })
    .flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
  for (const file of walk("src").filter(f => /\.(tsx|ts)$/.test(f) && !f.endsWith("public-changelog.ts") && !f.endsWith("customer-chrome.ts"))) {
    const s = read(file);
    for (const old of ["Create a free chart", "Start free chart", "Generate my Destiny Book", "Create my free chart", "Start my free chart", "開始免費排盤", "前往解鎖"])
      assert.ok(!s.includes(old), `${file} still has ${old}`);
  }
});

test("cut 3 + funnel + changelog present", () => {
  assert.match(read("src/lib/i18n.ts"), /繁中優先/);
  const telemetry = read("src/lib/observability/conversion-telemetry.ts");
  for (const e of ["zhaowu_visit","chart_started","chart_completed","zhaowu_paywall_viewed","unlock_clicked","zhaowu_checkout_clicked","zhaowu_purchase_confirmed"])
    assert.ok(telemetry.includes(e), e);
  assert.match(read("src/lib/public-changelog.ts"), /2027-01-01-three-cuts-funnel-cta/);
});
