import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";

const { resolveLocalSiteGuide, SITE_GUIDE_ROUTES } =
  await import("../src/lib/site-guide.ts");

test("common navigation requests resolve locally in all three languages", () => {
  assert.equal(resolveLocalSiteGuide("我想看性格兩面", "zh-Hant"), null);
  assert.equal(resolveLocalSiteGuide("Show me two sides of character", "en"), null);
  assert.equal(
    resolveLocalSiteGuide("我要登入保存報告", "zh-Hant")?.route,
    "/member",
  );
  assert.equal(
    resolveLocalSiteGuide("Where are my saved reports?", "en")?.route,
    "/history",
  );
  assert.equal(resolveLocalSiteGuide("我想看七政四餘", "zh-Hant")?.route, "/#birth-form");
  assert.equal(resolveLocalSiteGuide("我想看以前的紫微报告", "zh-Hans")?.route, "/#birth-form");
  assert.equal(resolveLocalSiteGuide("Open Dharma Palm", "en")?.route, "/#birth-form");
  assert.equal(
    resolveLocalSiteGuide("I want a career analysis", "en")?.route,
    "/#birth-form",
  );
  assert.equal(
    resolveLocalSiteGuide("Take me to the full report", "en")?.route,
    "/#birth-form",
  );
  assert.equal(
    resolveLocalSiteGuide("帶我去看完整報告", "zh-Hant")?.route,
    "/#birth-form",
  );
});

test("compatibility requests open the pair chart in the active language", () => {
  for (const [locale, message, cta] of [
    ["zh-Hant", "八字合盤", "開啟合盤"],
    ["zh-Hans", "缘分", "打开合盘"],
    ["en", "relationship compatibility", "Open compatibility"],
    ["ja", "相性", "相性を見る"],
    ["ko", "궁합", "궁합 보기"],
    ["hi", "अनुकूलता", "अनुकूलता देखें"],
    ["th", "ดูคู่", "ดูดวงคู่"],
    ["id", "Kecocokan", "Lihat kecocokan"],
    ["vi", "Xem hợp", "Xem độ hợp nhau"],
    ["fil", "synastry", "Tingnan ang compatibility"],
  ]) {
    const result = resolveLocalSiteGuide(message, locale);
    assert.equal(result?.route, "/hepan");
    assert.equal(result.cta, cta);
  }
});

test("the guide can only recommend real public site routes", () => {
  assert.deepEqual(SITE_GUIDE_ROUTES, [
    "/",
    "/#birth-form",
    "/history",
    "/account",
    "/login",
    "/member",
    "/hepan",
  ]);
});

test("the shell mounts the non-blocking local-only site guide inside the utility dock", async () => {
  const shell = await readFile(
    new URL("../src/components/site-shell.tsx", import.meta.url),
    "utf8",
  );
  const guide = await readFile(
    new URL("../src/components/green-dragon-guide.tsx", import.meta.url),
    "utf8",
  );
  const stylesheet = await readFile(
    new URL("../src/zhaowu-layered-styles.css", import.meta.url),
    "utf8",
  );
  const sections = stylesheet.split(/\/\* ─── /);
  const styles = sections.find(section => section.startsWith("green-dragon-guide.css"));
  const layout = sections.find(section => section.startsWith("content-layout-fixes.css"));
  const edge = await readFile(
    new URL("../supabase/functions/site-guide/index.ts", import.meta.url),
    "utf8",
  );
  // #656: the dragon component stays in source as history; the public shell now mounts the guide via SiteUtilityDock.
  assert.doesNotMatch(shell, /<GreenDragonGuide \/>/);
  assert.match(shell, /<SiteUtilityDock \/>/);
  assert.match(guide, /data-site-guide/);
  assert.doesNotMatch(guide, /DAILY_AI_LIMIT|needsAI|spendCall|AI questions|每天可問 AI|每天可问 AI/);
  assert.match(styles, /volume-01\.webp|volume-03\.webp/);
  assert.match(edge, /ALLOWED_ROUTES|provider-free/);
  assert.match(edge, /source: "local"/);
  assert.doesNotMatch(edge, /gpt-4\.1-nano|api\.openai\.com|\/v1\/responses/);
  assert.doesNotMatch(guide, /性格兩面|性格两面|Two sides|tianji-dual/);
  assert.doesNotMatch(guide, /go\("\/(?:qizheng|yizhangjing|ziwei)"\)/);
  assert.match(guide, /完整綜合報告/);
  assert.match(guide, /我的紀錄/);
  assert.doesNotMatch(edge, /性格兩面|性格两面|Two sides|tianji-dual/);
  assert.match(guide, /data-dragon-assistant/);
  assert.match(guide, /onPointerDown=\{beginDrag\}/);
  assert.match(guide, /POSITION_STORAGE_KEY/);
  assert.match(styles, /\.zhaowu-dragon-guide \{[\s\S]*position: fixed/);
  assert.match(styles, /\.zhaowu-dragon-guide-panel \{[\s\S]*position: absolute/);
  assert.doesNotMatch(layout, /\.zhaowu-dragon-guide-panel \{[\s\S]*position: static/);
  assert.doesNotMatch(layout, /\.zhaowu-dragon-guide \{[\s\S]*position: relative/);
  assert.doesNotMatch(guide, /雙軌命盤|双轨命盘|Dual chart/);
  assert.doesNotMatch(guide, /Suspense|await.*render/);
});
