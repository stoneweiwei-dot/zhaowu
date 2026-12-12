import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { serveChapter } from "../supabase/functions/novel-chapter/handler.mjs";

const origin = "https://zhao-wu.com";
const sessionId = "cs_live_ExampleFixture00001";
const paidRow = {
  product_id: "novel-vol1",
  status: "paid",
  checkout_session_id: sessionId,
  amount_cents: 990,
  currency: "aud",
  stripe_event_id: "evt_Synthetic",
  payment_intent_id: "pi_SyntheticContent01",
};

function makeDeps(chapters = { "vol1/ch04": "Ch4 body", "vol1/ch05": "Ch5 body", "vol1/ch06": "Ch6 body" }) {
  return {
    origins: new Set([origin]),
    clientKey: "publishable-test",
    ready: true,
    lookup: async () => paidRow,
    checkPayment: async () => "paid",
    chapterExists: async (chapterId) => Boolean(chapters[chapterId]),
    readChapter: async (chapterId) => chapters[chapterId] ?? null,
  };
}

function post(payload) {
  return new Request(`${origin}/sb/functions/v1/novel-chapter`, {
    method: "POST",
    body: JSON.stringify(payload),
    headers: { origin, "content-type": "application/json", apikey: "publishable-test" },
  });
}

test("novel-chapter delivers paid chapters 4, 5, and 6 when entitled and rejects unknown chapterId", async () => {
  const deps = makeDeps();
  for (const chapterId of ["vol1/ch04", "vol1/ch05", "vol1/ch06"]) {
    const res = await serveChapter(post({ sessionId, chapterId }), deps);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.state, "ready");
    assert.ok(body.chapter.length > 0);
  }
  const bad = await serveChapter(post({ sessionId, chapterId: "vol1/ch99" }), deps);
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).state, "locked");
});

test("paid chapters 4-6 manuscripts are never committed in src/content/serial-vol1", () => {
  for (const slug of ["ch04", "ch05", "ch06"]) {
    assert.equal(existsSync(new URL(`../src/content/serial-vol1/${slug}.md`, import.meta.url)), false);
  }
  const migration = readFileSync(new URL("../supabase/migrations/20261212000000_expand_novel_paid_chapters.sql", import.meta.url), "utf8");
  assert.match(migration, /'vol1\/ch04', 'vol1\/ch05', 'vol1\/ch06'/);
});

test("serial reader CSS enforces 18-19px body, 1.9 line-height, ~34em width, rice paper, and Song/Kai headings", () => {
  const css = readFileSync(new URL("../src/serial-reader.css", import.meta.url), "utf8");
  assert.match(css, /font-size:\s*18px\s*!important/);
  assert.match(css, /font-size:\s*19px\s*!important/);
  assert.match(css, /line-height:\s*1\.9\s*!important/);
  assert.match(css, /max-width:\s*min\(34em,\s*100%\)/);
  assert.match(css, /padding:\s*1rem 22px 4rem/);
  assert.match(css, /zhaowu-site-utility-dock\[data-site-utility-dock\]\s*\{\s*display:\s*none\s*!important;/);
  assert.match(css, /#f7f3ea/);
  assert.match(css, /#1c2d27/);
  assert.match(css, /Songti TC/);
});

test("homepage portal and main navigation include serial entries and required copyright", () => {
  const painted = readFileSync(new URL("../src/components/painted-home.tsx", import.meta.url), "utf8");
  const nav = readFileSync(new URL("../src/components/journey-navigation.tsx", import.meta.url), "utf8");
  const novelLib = readFileSync(new URL("../src/lib/novel-vol1.ts", import.meta.url), "utf8");
  assert.match(painted, /data-home-serial-card/);
  assert.doesNotMatch(painted, /wl-serial-hero-card/);
  assert.match(painted, /開始閱讀第一章/);
  assert.match(painted, /章節目錄/);
  assert.doesNotMatch(painted, /米白宣紙閱讀頁/);
  assert.match(painted, /\/serial\/vol1/);
  assert.match(nav, /href:\s*"\/serial"/);
  assert.match(nav, /data-serial-nav-fold/);
  assert.match(novelLib, /昭梧・S 原創/);
  assert.match(novelLib, /《九天破妄記》為 S（昭梧）原創作品。© 2026 昭梧 ZHAOWU 版權所有，未經授權禁止轉載、改編或商業使用。/);
});

test("homepage serial card and /serial/vol1/ TOC omit pricing while ch03 end and ch04+ unlock stay understated", () => {
  const painted = readFileSync(new URL("../src/components/painted-home.tsx", import.meta.url), "utf8");
  const reader = readFileSync(new URL("../src/components/serial-reader.tsx", import.meta.url), "utf8");
  const ch03 = readFileSync(new URL("../src/content/serial-vol1/ch03.md", import.meta.url), "utf8");
  const cardSlice = painted.match(/id="wl-portals"[\s\S]*?<\/nav>/)?.[0] ?? "";
  assert.doesNotMatch(cardSlice, /A\$9\.90|買斷|买断|buyout|\$\d/i);
  const tocSlice = reader.slice(reader.indexOf("export function SerialVol1TocView"), reader.indexOf("function ChapterNavigationBar"));
  assert.doesNotMatch(tocSlice, /SerialBuyoutCard|SERIES_PRICE_LABEL/);
  assert.match(reader, /前三章免費試讀，請慢慢讀。/);
  assert.match(reader, /前三章免费试读，请慢慢读。/);
  assert.match(reader, /Chapters 1–3 are free to read\. Take your time\./);
  assert.match(reader, /paidBadge:\s*"卷一全本"/);
  assert.match(reader, /paidBadge:\s*"Volume 1"/);
  assert.match(reader, /卷一全本 A\$9\.90，一次開通，不自動續費/);
  assert.doesNotMatch(ch03, /A\$9\.90|買斷/);
});
