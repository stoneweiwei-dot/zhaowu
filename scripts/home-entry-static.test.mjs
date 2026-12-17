import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { injectStaticPage } from "./build-route-html.mjs";

const fixture = '<html><head></head><body><main class="zw-static-shell"><p>homepage only</p></main></body></html>';
const cases = [["zh-Hant", "排盤系統", "首頁直達免費排盤與命書價目", "/sample-report"], ["zh-Hans", "排盘系统", "首页直达免费排盘与命书价目", "/zh-hans/sample-report"], ["en", "Chart system", "Direct access to free charts and report prices", "/en/sample-report"]];

for (const [locale, chart, update, sample] of cases) {
  test(`static ${locale} prices and recent updates use their own public content`, () => {
    const prices = injectStaticPage(fixture, "/pricing", "https://zhao-wu.com", locale);
    const updates = injectStaticPage(fixture, "/updates", "https://zhao-wu.com", locale);
    assert.equal((prices.match(/<th scope="row">/g) ?? []).length, 7);
    for (const value of ["A$14.90", "A$24.90", "A$39.90", chart, `href="${sample}"`]) assert.ok(prices.includes(value), value);
    assert.doesNotMatch(prices, /homepage only/);
    assert.ok(updates.includes(update));
    assert.equal((updates.match(/<time datetime=/g) ?? []).length, 3);
    assert.doesNotMatch(updates, /homepage only/);
  });
}

test("the homepage hero keeps one primary free-chart action plus the single sample link, pricing stays in portals", () => {
  const painted = readFileSync(new URL("../src/components/painted-home.tsx", import.meta.url), "utf8");
  const source = painted.split("data-home-entry-actions>")[1].split("</div>")[0];
  assert.match(source, /onOpen\('form'\)/);
  assert.match(source, /className="wl-sample-link" href="\/sample-report"/);
  assert.equal((source.match(/href="/g) ?? []).length, 1);
  assert.doesNotMatch(source, /to="\/pricing"|href="\/pricing"/);
  assert.doesNotMatch(source, /checkout|startBundle/i);
  const portals = painted.match(/id="wl-portals"[\s\S]*?<\/nav>/)?.[0] ?? "";
  assert.match(portals, /'\/sample-report'/);
  assert.match(portals, /'\/pricing'/);
});
