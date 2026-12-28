import assert from "node:assert/strict";
import test from "node:test";

const { FEATURED_CITIES, filterFeatured, localizeCityHit } = await import("../src/lib/bazi/cities.ts");
const { findLocalExactPlace, searchLocalPlaces } = await import("../src/lib/geo/city-search.ts");

test("birthplace library keeps the original cities and adds the world list", () => {
  assert.equal(FEATURED_CITIES[0].display, "臺北，臺灣");
  for (const display of ["廣州，中國", "東京，日本", "雪梨，澳洲", "洛杉磯，美國", "溫哥華，加拿大"]) {
    assert.ok(FEATURED_CITIES.some((c) => c.display === display), `${display} must be kept`);
  }
  assert.ok(FEATURED_CITIES.length >= 320, `expected 320+ cities, got ${FEATURED_CITIES.length}`);
  const names = FEATURED_CITIES.map((c) => c.display);
  assert.equal(new Set(names).size, names.length, "no duplicate displays");
});

test("every city carries coordinates and a valid IANA timezone", () => {
  for (const city of FEATURED_CITIES) {
    assert.ok(city.latitude >= -90 && city.latitude <= 90, city.display);
    assert.ok(city.longitude >= -180 && city.longitude <= 180, city.display);
    assert.doesNotThrow(() => new Intl.DateTimeFormat("en-US", { timeZone: city.timezone }), city.display);
  }
});

test("search finds provincial capitals, Taiwan counties and overseas cities offline", () => {
  const cases = [
    ["武漢", "武漢，湖北，中國", "Asia/Shanghai"],
    ["武汉", "武漢，湖北，中國", "Asia/Shanghai"],
    ["三明", "三明，福建，中國", "Asia/Shanghai"],
    ["花蓮", "花蓮縣，臺灣", "Asia/Taipei"],
    ["多倫多", "多倫多，加拿大", "America/Toronto"],
    ["Toronto", "多倫多，加拿大", "America/Toronto"],
    ["布里斯本", "布里斯本，澳洲", "Australia/Brisbane"],
    ["巴黎", "巴黎，法國", "Europe/Paris"],
    ["烏魯木齊", "烏魯木齊，新疆，中國", "Asia/Shanghai"],
  ];
  for (const [q, display, timezone] of cases) {
    const rows = searchLocalPlaces(q);
    assert.ok(rows.some((r) => r.display === display && r.timezone === timezone), `${q} -> ${display}`);
  }
  assert.equal(findLocalExactPlace("多倫多")?.display, "多倫多，加拿大");
  // Shared country aliases must never silently pick one city.
  assert.equal(findLocalExactPlace("Australia"), null);
  assert.equal(findLocalExactPlace("Taiwan"), null);
});

test("typed search ranks exact names first and returns a scrollable dozen", () => {
  assert.equal(filterFeatured("洛陽")[0].display, "洛陽，中國");
  assert.equal(filterFeatured("").length, 12);
  assert.ok(filterFeatured("美國").length > 8);
});

test("new cities localise to Simplified and English", () => {
  const toronto = FEATURED_CITIES.find((c) => c.display === "多倫多，加拿大");
  assert.equal(localizeCityHit(toronto, "zh-Hans").display, "多伦多，加拿大");
  assert.equal(localizeCityHit(toronto, "en").display, "Toronto, Canada");
});
