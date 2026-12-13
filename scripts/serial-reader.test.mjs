import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { serveChapter } from "../supabase/functions/novel-chapter/handler.mjs";
import {
  splitEnChapterTitle,
  splitZhChapterTitle,
  splitZhSubtitlePhrases,
  VOL1_CHAPTERS,
} from "../src/lib/novel-vol1.ts";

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

function makeDeps(chapters = { "vol1/ch04": "Ch4 body", "vol1/ch05": "Ch5 body", "vol1/ch06": "Ch6 body", "vol1/ch07": "Ch7 body" }) {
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

test("novel-chapter delivers paid chapters 4–21 (including optional bodyEn) and existing future rows when entitled", async () => {
  const deps = makeDeps({
    "vol1/ch04": { body: "Ch4 body", bodyEn: "Ch4 English body" },
    "vol1/ch05": { body: "Ch5 body", bodyEn: "Ch5 English body" },
    "vol1/ch06": { body: "Ch6 body", bodyEn: null },
    "vol1/ch07": { body: "Ch7 body", bodyEn: "Ch7 English body" },
    "vol1/ch08": { body: "Ch8 body", bodyEn: "Ch8 English body" },
    "vol1/ch09": { body: "Ch9 body", bodyEn: "Ch9 English body" },
    "vol1/ch10": { body: "Ch10 body", bodyEn: "Ch10 English body" },
    "vol1/ch11": { body: "Ch11 body", bodyEn: "Ch11 English body" },
    "vol1/ch12": { body: "Ch12 body", bodyEn: "Ch12 English body" },
    "vol1/ch13": { body: "Ch13 body", bodyEn: "Ch13 English body" },
    "vol1/ch14": { body: "Ch14 body", bodyEn: "Ch14 English body" },
    "vol1/ch15": { body: "Ch15 body", bodyEn: "Ch15 English body" },
    "vol1/ch16": { body: "Ch16 body", bodyEn: "Ch16 English body" },
    "vol1/ch17": { body: "Ch17 body", bodyEn: "Ch17 English body" },
    "vol1/ch18": { body: "Ch18 body", bodyEn: "Ch18 English body" },
    "vol1/ch19": { body: "Ch19 body", bodyEn: "Ch19 English body" },
    "vol1/ch20": { body: "Ch20 body", bodyEn: "Ch20 English body" },
    "vol1/ch21": { body: "Ch21 body", bodyEn: "Ch21 English body" },
    "vol1/ch99": { body: "Future body", bodyEn: "Future English body" },
  });
  for (const chapterId of ["vol1/ch04", "vol1/ch05", "vol1/ch06", "vol1/ch07", "vol1/ch08", "vol1/ch09", "vol1/ch10", "vol1/ch11", "vol1/ch12", "vol1/ch13", "vol1/ch14", "vol1/ch15", "vol1/ch16", "vol1/ch17", "vol1/ch18", "vol1/ch19", "vol1/ch20", "vol1/ch21", "vol1/ch99"]) {
    const res = await serveChapter(post({ sessionId, chapterId }), deps);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.state, "ready");
    assert.ok(body.chapter.length > 0);
    if (chapterId !== "vol1/ch06") assert.ok(body.chapterEn?.length > 0);
    else assert.equal(body.chapterEn, undefined);
  }
  for (const chapterId of ["vol1/ch00", "vol1/ch22"]) {
    const missing = await serveChapter(post({ sessionId, chapterId }), deps);
    assert.equal(missing.status, 503);
    assert.equal((await missing.json()).state, "unavailable");
  }
  for (const chapterId of ["vol2/ch09", "vol1/ch9", "vol1/ch009", "vol1/ch09\n", ["vol1/ch09"], null]) {
    const bad = await serveChapter(post({ sessionId, chapterId }), deps);
    assert.equal(bad.status, 400);
    assert.equal((await bad.json()).state, "locked");
  }
});

test("paid chapters 4–21 manuscripts are never committed in src/content/serial-vol1", () => {
  for (const slug of ["ch04", "ch05", "ch06", "ch07", "ch08", "ch09", "ch10", "ch11", "ch12", "ch13", "ch14", "ch15", "ch16", "ch17", "ch18", "ch19", "ch20", "ch21"]) {
    assert.equal(existsSync(new URL(`../src/content/serial-vol1/${slug}.md`, import.meta.url)), false);
  }
  const migration = readFileSync(new URL("../supabase/migrations/20261213100000_novel_paid_chapters_chapter_id_pattern.sql", import.meta.url), "utf8");
  assert.ok(migration.includes("CHECK (chapter_id ~ '^vol1/ch[0-9]{2}$')"));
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

test("homepage portal uses single ordinary novel handoff tile and main navigation omits serial", () => {
  const painted = readFileSync(new URL("../src/components/painted-home.tsx", import.meta.url), "utf8");
  const nav = readFileSync(new URL("../src/components/journey-navigation.tsx", import.meta.url), "utf8");
  const novelLib = readFileSync(new URL("../src/lib/novel-vol1.ts", import.meta.url), "utf8");
  assert.doesNotMatch(painted, /data-home-serial-card/);
  assert.doesNotMatch(painted, /wl-serial-hero-card/);
  assert.doesNotMatch(painted, /to="\/serial"/);
  assert.match(painted, /\/home-tiles\/serial-jiutian\.webp/);
  assert.match(painted, /https:\/\/zhao-wu\.com\/novel-handoff\/\?to=\//);
  assert.match(painted, /https:\/\/zhao-wu\.com\/novel-handoff\/\?to=\/en\//);
  assert.doesNotMatch(nav, /href:\s*"\/serial"/);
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

test("series hub route, data, gallery assets, and YouTube CSP rules follow series-brief", () => {
  const hub = readFileSync(new URL("../src/components/series-hub-view.tsx", import.meta.url), "utf8");
  const player = readFileSync(new URL("../src/components/serial-video-player.tsx", import.meta.url), "utf8");
  const data = readFileSync(new URL("../src/lib/series-hub-data.ts", import.meta.url), "utf8");
  const redirects = readFileSync(new URL("../public/_redirects", import.meta.url), "utf8");
  const headers = readFileSync(new URL("../public/_headers", import.meta.url), "utf8");
  assert.doesNotMatch(redirects, /^\/serial\/?\s+\/serial\/vol1\//m);
  assert.doesNotMatch(redirects, /^\/(?:(?:zh-hans|en|ja|ko|hi|th|id|vi|fil)\/)?serial\/vol1\/\*/m);
  assert.match(redirects, /^\/serial\/vol1\/ch\* \/ 200$/m);
  assert.match(redirects, /^\/en\/serial\/vol1\/ch\* \/en\/ 200$/m);
  assert.match(headers, /frame-src 'self' https:\/\/www\.youtube-nocookie\.com/);
  assert.match(data, /敢問九霄誰是真・掃開浮霧見星辰/);
  assert.match(data, /每晚 8 點更新/);
  assert.doesNotMatch(data, /紅娘子|红娘子/);
  assert.match(data, /youtubeId:\s*"xPfHJAxC0sU"/);
  assert.match(data, /youtubeIdEn:\s*"M74NicajuUU"/);
  assert.match(data, /youtubeId:\s*"5jEMBxxCFYA"/);
  assert.match(data, /youtubeIdEn:\s*"AQpjhvH6mKc"/);
  assert.match(data, /resolveSeriesVideoEmbedUrl/);
  assert.match(data, /lingzhi-herbal\.webp/);
  assert.match(hub, /loading="lazy"/);
  assert.match(hub, /data-series-spoiler-gallery/);
  assert.match(hub, /data-series-spoiler-characters/);
  assert.doesNotMatch(hub, /<details[^>]*\bopen\b[^>]*data-series-spoiler/);
  assert.match(hub, /data-shenzhao-portrait-slot/);
  assert.match(hub, /data-shenzhao-card/);
  assert.doesNotMatch(data, /待含右臂刺青|原含浮水印|watermarked reference|畫卷留白/);
  assert.match(data, /spoiler:\s*true/);
  assert.match(hub, /<SerialVideoPlayer/);
  assert.match(player, /data-series-video-poster/);
  assert.match(player, /loading="lazy"/);
  for (const webp of [
    "i1-banner.webp",
    "i2-worldoutline.webp",
    "i3-mindmap.webp",
    "i4-tengrotto.webp",
    "video-main-cover.webp",
    "video-short-cover.webp",
    "video-short-cover-en.webp",
    "shenzhao-portrait.webp",
    "shenzhao-card-bg.webp",
    "lingzhi-herbal.webp",
  ]) {
    const filePath = new URL(`../public/serial-gallery/${webp}`, import.meta.url);
    assert.equal(existsSync(filePath), true, `missing public/serial-gallery/${webp}`);
    assert.ok(readFileSync(filePath).byteLength < 250_000, `${webp} must be <250KB`);
  }

  // Exact verbatim Royal Road official profile line in /serial/, /serial/vol1/, and static HTML
  const vol1Route = readFileSync(new URL("../src/routes/serial.vol1.tsx", import.meta.url), "utf8");
  const buildRoute = readFileSync(new URL("./build-route-html.mjs", import.meta.url), "utf8");
  const readerFile = readFileSync(new URL("../src/components/serial-reader.tsx", import.meta.url), "utf8");
  for (const [label, src] of [["series-hub-view", hub], ["serial-reader", readerFile], ["serial.vol1", vol1Route], ["build-route-html", buildRoute]]) {
    assert.match(src, /English edition on Royal Road by ZhaowuS \(official\)/, `${label} missing Royal Road text`);
    assert.match(src, /https:\/\/www\.royalroad\.com\/profile\/1155232/, `${label} missing Royal Road URL`);
  }

  const novelLib = readFileSync(new URL("../src/lib/novel-vol1.ts", import.meta.url), "utf8");
  assert.match(novelLib, /The Ninefold Empyrean: A Chronicle of Maya's End/);
  assert.match(novelLib, /Chapter 1: Heaven Rewrites the Law, and the World Is Kindling/);
  assert.match(novelLib, /Chapter 6: The Mirror Reflects Karmic Fire, and Blood Breaks the Ring/);
  assert.match(hub, /serial-bilingual-title-zh/);
  assert.match(readerFile, /serial-bilingual-title-zh/);
  assert.match(readerFile, /serial-bilingual-sub/);

  // Free English manuscripts ch01-en..ch03-en align 1:1 with Chinese body paragraphs and omit trailing buyout lines
  const filterZh = (raw) => raw.trim().split(/\r?\n|\x0b/).slice(1).map((l) => l.trim()).filter(
    (l) => l && l !== "昭梧・S 原創" && l !== "---" && !l.startsWith("卷一全本買斷") && !l.startsWith("《九天破妄記》為 S"),
  );
  const filterEn = (raw) => raw.trim().split(/\r?\n/).slice(1).map((l) => l.trim()).filter(Boolean);
  for (const slug of ["ch01", "ch02", "ch03"]) {
    const zhParas = filterZh(readFileSync(new URL(`../src/content/serial-vol1/${slug}.md`, import.meta.url), "utf8"));
    const enRaw = readFileSync(new URL(`../src/content/serial-vol1/${slug}-en.md`, import.meta.url), "utf8");
    assert.doesNotMatch(enRaw, /A\$9\.90|zhao-wu\.com\/serial\/vol1/, `${slug}-en.md still contains trailing buyout prompt`);
    const enParas = filterEn(enRaw);
    assert.equal(enParas.length, zhParas.length, `${slug}-en.md paragraph count (${enParas.length}) must match ${slug}.md (${zhParas.length})`);
  }
});

test("serial index chapter titles split into chapter-number kicker and comma/colon-bounded phrases", () => {
  for (const ch of VOL1_CHAPTERS) {
    const zh = splitZhChapterTitle(ch.title);
    assert.match(zh.label, /^第[一二三四五六七八九十百零\d]+章$/);
    assert.ok(zh.clauses.length >= 1, `${ch.slug} missing zh title clauses`);
    assert.equal(zh.clauses.join(""), ch.title.replace(/^第[一二三四五六七八九十百零\d]+章[\s\u3000]+/, ""));

    const en = splitEnChapterTitle(ch.titleEn);
    assert.equal(en.label, `Chapter ${ch.number}`);
    assert.ok(en.clauses.length >= 1, `${ch.slug} missing en title clauses`);
    assert.equal(en.clauses.join(" "), ch.titleEn.replace(/^Chapter\s+\d+\s*:\s*/i, ""));

    const sub = splitZhSubtitlePhrases(ch.title);
    assert.equal(sub.join(""), ch.title);
  }

  const ch11Zh = splitZhChapterTitle("第十一章　彩羽吞災，金蟬誅偽");
  assert.deepEqual(ch11Zh, { label: "第十一章", clauses: ["彩羽吞災，", "金蟬誅偽"] });

  const ch11En = splitEnChapterTitle("Chapter 11: Bright Feathers Swallow Calamity, and the Golden Cicada Slays the Impostor");
  assert.deepEqual(ch11En, {
    label: "Chapter 11",
    clauses: ["Bright Feathers Swallow Calamity,", "and the Golden Cicada Slays the Impostor"],
  });

  const hub = readFileSync(new URL("../src/components/series-hub-view.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/serial-reader.css", import.meta.url), "utf8");
  assert.match(hub, /function TocChapterTitle/);
  assert.match(hub, /data-serial-toc-kicker/);
  assert.match(hub, /data-serial-toc-name/);
  assert.match(css, /\.serial-toc-phrase\s*\{[^}]*white-space:\s*nowrap/);
  assert.match(css, /\.serial-toc-title--en\s*\{[^}]*word-break:\s*normal/);
});
