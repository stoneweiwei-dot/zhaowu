import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildQizhengReading, buildWesternReading, buildZiweiReading } from "../src/lib/specialist-reading.ts";

const taipei = {
  name: "Taipei",
  display: "台北",
  country: "TW",
  timezone: "Asia/Taipei",
  latitude: 25.033,
  longitude: 121.5654,
};

const sampleA = {
  year: 1990, month: 5, day: 17, hour: 14, minute: 30, timeUnknown: false,
  gender: "male", relation: "unset", useTrueSolar: true, ziPolicy: "midnight", city: taipei,
};
const sampleB = {
  year: 1987, month: 11, day: 3, hour: 6, minute: 15, timeUnknown: false,
  gender: "female", relation: "unset", useTrueSolar: true, ziPolicy: "midnight", city: taipei,
};
const sampleC = {
  year: 1978, month: 3, day: 22, hour: 22, minute: 10, timeUnknown: false,
  gender: "male", relation: "unset", useTrueSolar: true, ziPolicy: "midnight", city: taipei,
};

// 七殺為紫微十四主星之一，故不列入禁用詞；其餘八字專用語一律不得出現在紫微付費正文。
const BAZI_BANNED_TERMS = [
  "日主", "用神", "忌神", "十神", "食神", "傷官", "比肩", "劫財",
  "正財", "偏財", "正官", "正印", "偏印", "扶抑", "調候", "格局成敗", "月令", "旺衰",
];

function countHan(text) {
  return (text.match(/\p{Script=Han}/gu) ?? []).length;
}

function sentencesOf(text) {
  return text.split(/[。！？；\n]/).map((s) => s.trim()).filter((s) => s.length >= 6);
}

function paidBodyOf(reading) {
  assert.ok(reading.paidOverview, "missing paidOverview");
  assert.ok(Array.isArray(reading.paidSections) && reading.paidSections.length === 5, "expected 5 paid sections");
  return [reading.paidOverview, ...reading.paidSections.map((s) => s.body)].join("\n");
}

test("紫微付費命書對三張不同命盤產生明顯不同正文、無重複句、無八字用語，且字數在 1800–2400 漢字", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 5, 1) });
  const results = {
    A: buildZiweiReading(sampleA, "zh-Hant"),
    B: buildZiweiReading(sampleB, "zh-Hant"),
    C: buildZiweiReading(sampleC, "zh-Hant"),
  };

  const bodies = {};
  for (const [label, reading] of Object.entries(results)) {
    const body = paidBodyOf(reading);
    bodies[label] = body;
    const han = countHan(body);
    assert.ok(han >= 1800 && han <= 2400, `Sample ${label} Han count ${han} out of [1800, 2400]`);

    // 無完全相同重複句
    const seen = new Set();
    for (const s of sentencesOf(body)) {
      assert.ok(!seen.has(s), `Sample ${label} duplicate sentence: ${s}`);
      seen.add(s);
    }

    // 無八字專用語
    for (const term of BAZI_BANNED_TERMS) {
      assert.ok(!body.includes(term), `Sample ${label} leaked Bazi term: ${term}`);
    }

    // 無雙標點或巢狀括號
    assert.doesNotMatch(body, /。；|。。|（[廟旺得利平不陷]（/, `Sample ${label} punctuation artifact`);

    // 免費 quick 版維持原本無專業術語的六段白話總解（不與 paid 混淆）
    assert.notEqual(reading.lead, reading.paidOverview);
    assert.equal(reading.sections.length, 5);
  }

  for (const [n1, n2] of [["A", "B"], ["A", "C"], ["B", "C"]]) {
    const s1 = new Set(sentencesOf(bodies[n1]));
    const s2 = new Set(sentencesOf(bodies[n2]));
    const shared = [...s1].filter((s) => s2.has(s)).length;
    const ratio = shared / Math.min(s1.size, s2.size);
    assert.ok(ratio < 0.35, `Similarity ${n1} vs ${n2} too high: ${shared}/${Math.min(s1.size, s2.size)} (${(ratio * 100).toFixed(1)}%)`);
  }
});

test("樣本 A 在 2027 年之當前大限必為 35–44 歲、丑宮、田宅，且正確列出大限與流年四化", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 5, 1) });
  const rA = buildZiweiReading(sampleA, "zh-Hant");
  assert.match(rA.paidOverview, /35–44 歲丑位大限（疊本命田宅宮）/);
  const timing = rA.paidSections.find((s) => s.title === "當前大限與流年").body;
  assert.match(timing, /虛歲 35–44 歲.*己丑.*田宅宮/);
  assert.match(timing, /大限四化（己干）：.*武曲化祿.*貪狼化權.*天梁化科.*文曲化忌/);
  assert.match(timing, /2027 年（丁未流年）.*流年四化：.*太陰化祿.*天同化權.*天機化科.*巨門化忌/);
  assert.match(timing, /父母宮同時匯聚大限文曲化忌、流年巨門化忌/);
  assert.doesNotMatch(rA.paidSections.find((s) => s.title === "命身格局與性情").body, /紫府同宮坐命/);
  assert.match(rA.paidSections.find((s) => s.title === "命身格局與性情").body, /紫府同宮（夫妻宮）/);
  assert.match(rA.paidSections.find((s) => s.title === "命身格局與性情").body, /殺破狼/);
});

test("十二宮明暗並見判定正確、缺時辰不捏造盤面，且七政與西占輸出維持原狀", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 5, 1) });
  const rA = buildZiweiReading(sampleA, "zh-Hant");
  const twelve = rA.paidSections.find((s) => s.title === "十二宮逐宮短解").body;
  assert.match(twelve, /【福德宮｜戊子〔身宮〕】坐廉貞（平）、天相（廟）（明暗並見）/);

  const unknown = buildZiweiReading({ ...sampleA, timeUnknown: true }, "zh-Hant");
  assert.equal(unknown.chart, undefined);
  assert.equal(unknown.paidOverview, undefined);
  assert.equal(unknown.paidSections, undefined);

  // 簡體與英文不崩潰
  const hans = buildZiweiReading(sampleA, "zh-Hans");
  assert.ok(hans.paidOverview && !hans.paidOverview.includes("宮"));
  const en = buildZiweiReading(sampleA, "en");
  assert.ok(en.paidOverview && en.paidOverview.includes("35–44"));

  // 七政、西占輸出結構與內容完整無變動
  const qz = buildQizhengReading(sampleA, "zh-Hant");
  const ws = buildWesternReading(sampleA, "zh-Hant");
  assert.equal(qz.paidOverview, undefined);
  assert.equal(qz.paidSections, undefined);
  assert.equal(ws.paidOverview, undefined);
  assert.equal(ws.paidSections, undefined);
  assert.equal(qz.sections.length, 6);
  assert.equal(ws.sections.length, 4);

  // 檢查 specialist-system-page 僅在 ziwei 的 full 分支切換 paid 內容
  const page = readFileSync(new URL("../src/components/specialist-system-page.tsx", import.meta.url), "utf8");
  assert.match(page, /id === "ziwei" && reading\.paidOverview/);
  assert.match(page, /id === "ziwei" && reading\.paidSections/);
  assert.match(page, /quick=\{<div data-reading-prose className="zhaowu-specialist-sections">[\s\S]*?reading\.lead[\s\S]*?reading\.sections\.slice\(0, 2\)/);
});
