import assert from "node:assert/strict";
import test from "node:test";
import { getSyncAstronomy } from "../src/lib/qizheng/astronomy.ts";
import {
  buildWesternPaidReading,
  computeMoonPhase,
  getWesternDignityZh,
  TRANSIT_STANDARD_ORB,
} from "../src/lib/astrology/paid-reading.ts";

const taipei = {
  name: "Taipei",
  display: "台北",
  country: "TW",
  timezone: "Asia/Taipei",
  latitude: 25.033,
  longitude: 121.5654,
};

const samples = {
  A: { year: 1990, month: 5, day: 17, hour: 14, minute: 30, timeUnknown: false, gender: "male", relation: "unset", useTrueSolar: true, ziPolicy: "midnight", city: taipei },
  B: { year: 1987, month: 11, day: 3, hour: 6, minute: 15, timeUnknown: false, gender: "female", relation: "unset", useTrueSolar: true, ziPolicy: "midnight", city: taipei },
  C: { year: 1992, month: 12, day: 10, hour: 16, minute: 30, timeUnknown: false, gender: "male", relation: "unset", useTrueSolar: true, ziPolicy: "midnight", city: taipei },
};

const REF_DATE = new Date("2027-01-02T00:00:00.000Z");
const api = getSyncAstronomy();

const BANNED_TERMS = [
  // 其他系統
  "八字", "紫微", "七政", "四餘", "印度", "Dasha", "Yoga", "九分盤", "恆星黃道",
  "一掌經", "六道", "生命靈數", "日主", "用神", "四化", "大限",
  // 內部語氣
  "本站", "本系統", "演算法", "尚未驗證", "TODO", "limited", "includeTransits",
  // 恐嚇與保證
  "必", "一定", "注定", "大凶", "災難", "破財必然",
];

function paidBodyOf(reading) {
  return reading.chapters.map((c) => [c.title, c.body, c.highlight, c.caution, c.action].join("\n")).join("\n");
}

function proseOnlyOf(reading) {
  return reading.chapters.map((c) => [c.body, c.highlight, c.caution, c.action].join("")).join("");
}

function countHan(text) {
  return (text.match(/\p{Script=Han}/gu) ?? []).length;
}

function sentencesOf(text) {
  return text.split(/[。！？；\n]/).map((s) => s.trim()).filter((s) => s.length >= 6);
}

function norm(x) {
  return ((x % 360) + 360) % 360;
}

function signedDelta(x) {
  return ((x + 540) % 360) - 180;
}

test("基本尊貴度映射符合托勒密古典表與規格（入廟／曜升／落陷／失勢／平常）", () => {
  // 入廟 (domicile)
  assert.equal(getWesternDignityZh("Sun", 4), "入廟");
  assert.equal(getWesternDignityZh("Moon", 3), "入廟");
  assert.equal(getWesternDignityZh("Mercury", 2), "入廟");
  assert.equal(getWesternDignityZh("Mercury", 5), "入廟");
  assert.equal(getWesternDignityZh("Venus", 1), "入廟");
  assert.equal(getWesternDignityZh("Venus", 6), "入廟");
  assert.equal(getWesternDignityZh("Mars", 0), "入廟");
  assert.equal(getWesternDignityZh("Mars", 7), "入廟");
  assert.equal(getWesternDignityZh("Jupiter", 8), "入廟");
  assert.equal(getWesternDignityZh("Jupiter", 11), "入廟");
  assert.equal(getWesternDignityZh("Saturn", 9), "入廟");
  assert.equal(getWesternDignityZh("Saturn", 10), "入廟");
  // 曜升 (exaltation)
  assert.equal(getWesternDignityZh("Sun", 0), "曜升");
  assert.equal(getWesternDignityZh("Moon", 1), "曜升");
  assert.equal(getWesternDignityZh("Venus", 11), "曜升");
  assert.equal(getWesternDignityZh("Mars", 9), "曜升");
  assert.equal(getWesternDignityZh("Jupiter", 3), "曜升");
  assert.equal(getWesternDignityZh("Saturn", 6), "曜升");
  // 落陷 (detriment = opposite of domicile)
  assert.equal(getWesternDignityZh("Sun", 10), "落陷");
  assert.equal(getWesternDignityZh("Moon", 9), "落陷");
  assert.equal(getWesternDignityZh("Mercury", 8), "落陷");
  assert.equal(getWesternDignityZh("Mercury", 11), "落陷");
  assert.equal(getWesternDignityZh("Venus", 7), "落陷");
  assert.equal(getWesternDignityZh("Venus", 0), "落陷");
  assert.equal(getWesternDignityZh("Mars", 6), "落陷");
  assert.equal(getWesternDignityZh("Mars", 1), "落陷");
  assert.equal(getWesternDignityZh("Jupiter", 2), "落陷");
  assert.equal(getWesternDignityZh("Jupiter", 5), "落陷");
  assert.equal(getWesternDignityZh("Saturn", 3), "落陷");
  assert.equal(getWesternDignityZh("Saturn", 4), "落陷");
  // 失勢 (fall = opposite of exaltation)
  assert.equal(getWesternDignityZh("Sun", 6), "失勢");
  assert.equal(getWesternDignityZh("Moon", 7), "失勢");
  assert.equal(getWesternDignityZh("Venus", 5), "失勢");
  assert.equal(getWesternDignityZh("Mars", 3), "失勢");
  assert.equal(getWesternDignityZh("Jupiter", 9), "失勢");
  assert.equal(getWesternDignityZh("Saturn", 0), "失勢");
  // 平常 (peregrine)
  assert.equal(getWesternDignityZh("Sun", 1), "平常");
  assert.equal(getWesternDignityZh("Jupiter", 0), "平常");
});

test("月相八階段計算正確", () => {
  assert.equal(computeMoonPhase(10, 20).phaseName, "新月");
  assert.equal(computeMoonPhase(10, 65).phaseName, "娥眉月");
  assert.equal(computeMoonPhase(10, 110).phaseName, "上弦月");
  assert.equal(computeMoonPhase(10, 160).phaseName, "盈凸月");
  assert.equal(computeMoonPhase(10, 200).phaseName, "滿月");
  assert.equal(computeMoonPhase(10, 250).phaseName, "虧凸月");
  assert.equal(computeMoonPhase(10, 290).phaseName, "下弦月");
  assert.equal(computeMoonPhase(10, 340).phaseName, "殘月");
});

test("樣本 A/B/C：命主星、第 2/6/7/10 飛宮、實算行運精度、字數 1800–2500、差異度與禁用詞檢查", () => {
  const bodies = {};
  for (const [label, birth] of Object.entries(samples)) {
    const r = buildWesternPaidReading(birth, { referenceDate: REF_DATE, locale: "zh-Hant", astronomy: api });
    assert.equal(r.chapters.length, 4);
    assert.equal(r.facts.effectiveHouseSystem, "placidus");
    assert.ok(r.facts.ascRuler !== null);
    assert.deepEqual(r.facts.houseRulers.map((h) => h.sourceHouse), [2, 6, 7, 10]);

    // 確認所有行運視窗起訖合理且高峰日實際黃經夾角確實落在容許度內
    assert.ok(r.facts.transitWindows.length >= 1, `Sample ${label} should have real transit windows`);
    for (const w of r.facts.transitWindows) {
      assert.ok(w.startDate.getTime() <= w.endDate.getTime(), `Window start > end for ${label}`);
      assert.equal(w.peakDates.length, w.peakOrbs.length);
      for (let i = 0; i < w.peakDates.length; i += 1) {
        const pd = w.peakDates[i];
        assert.ok(pd.getTime() >= w.startDate.getTime() - 86_400_000 && pd.getTime() <= w.endDate.getTime() + 86_400_000);
        const movingLon = norm(api.Ecliptic(api.GeoVector(w.movingPlanet, pd, true)).elon);
        const sep = Math.abs(signedDelta(movingLon - w.natalLongitude));
        const orb = Math.abs(sep - w.exactAngle);
        const maxAllowed = w.isExtendedOrb ? 3.05 : TRANSIT_STANDARD_ORB[w.movingPlanet] + 0.05;
        assert.ok(orb <= maxAllowed, `Peak orb ${orb.toFixed(3)} exceeds ${maxAllowed} for ${w.movingPlanet} ${w.aspect} ${w.natalPoint}`);
      }
    }

    const body = paidBodyOf(r);
    bodies[label] = body;
    const han = countHan(proseOnlyOf(r));
    if (label === "A" || label === "B") {
      assert.ok(han >= 1800 && han <= 2500, `Sample ${label} Han count ${han} out of [1800, 2500]`);
    }

    // 零英文殘留（中文正文不應出現任何 ASCII 英文字母）
    const asciiMatch = body.match(/[A-Za-z]+/g);
    assert.equal(asciiMatch, null, `Sample ${label} leaked ASCII text: ${asciiMatch?.join(", ")}`);

    // 禁用詞檢查
    for (const term of BANNED_TERMS) {
      assert.ok(!body.includes(term), `Sample ${label} leaked banned term: ${term}`);
    }

    // 零重複句（長度 >= 6）
    const seen = new Set();
    for (const s of sentencesOf(body)) {
      assert.ok(!seen.has(s), `Sample ${label} duplicate sentence: ${s}`);
      seen.add(s);
    }
  }

  // 樣本 B 火星貼近宮界時仍完整輸出四章且明確註記交界
  const rB = buildWesternPaidReading(samples.B, { referenceDate: REF_DATE, locale: "zh-Hant", astronomy: api });
  assert.equal(rB.chapters.length, 4);
  const marsB = rB.facts.planets.find((p) => p.key === "Mars");
  assert.ok(marsB && marsB.cuspBoundary !== null, "Sample B Mars should detect cusp boundary");
  assert.match(paidBodyOf(rB), /交界/);

  // 樣本 A/B/C 共用句比例 < 35%
  for (const [n1, n2] of [["A", "B"], ["A", "C"], ["B", "C"]]) {
    const s1 = new Set(sentencesOf(bodies[n1]));
    const s2 = new Set(sentencesOf(bodies[n2]));
    const shared = [...s1].filter((x) => s2.has(x)).length;
    const ratio = shared / Math.min(s1.size, s2.size);
    assert.ok(ratio < 0.35, `Similarity ${n1} vs ${n2} too high: ${shared}/${Math.min(s1.size, s2.size)} (${(ratio * 100).toFixed(1)}%)`);
  }
});

test("未知時間（timeUnknown=true）明確省略四軸飛宮且保留尊貴度、日月與太陽行運", () => {
  const unk = { ...samples.A, timeUnknown: true, hour: 12, minute: 0 };
  const r = buildWesternPaidReading(unk, { referenceDate: REF_DATE, locale: "zh-Hant", astronomy: api });
  assert.equal(r.chapters.length, 3);
  assert.equal(r.facts.angles, null);
  assert.equal(r.facts.ascRuler, null);
  assert.equal(r.facts.houseRulers.length, 0);
  const body = paidBodyOf(r);
  assert.match(body, /未提供精確出生時間/);
  assert.match(body, /省略/);
  assert.match(body, /尊貴度/);
  assert.match(body, /本命太陽/);
  assert.equal(body.match(/[A-Za-z]+/g), null);
  for (const term of BANNED_TERMS) {
    assert.ok(!body.includes(term), `Unknown-time leaked banned term: ${term}`);
  }
  assert.ok(r.facts.transitWindows.every((w) => w.natalPoint === "Sun"));
});

test("簡體與英文輸出無崩潰且無跨語殘留", () => {
  const rHans = buildWesternPaidReading(samples.A, { referenceDate: REF_DATE, locale: "zh-Hans", astronomy: api });
  const hansBody = paidBodyOf(rHans);
  assert.equal(hansBody.match(/[A-Za-z]+/g), null, "zh-Hans leaked ASCII");
  assert.ok(!hansBody.includes("宮") && !hansBody.includes("軸") && !hansBody.includes("廟") && !hansBody.includes("頸"));
  assert.ok(!hansBody.includes("显着"));
  const rEn = buildWesternPaidReading(samples.A, { referenceDate: REF_DATE, locale: "en", astronomy: api });
  assert.equal(rEn.chapters.length, 4);
  assert.ok(!/\p{Script=Han}/u.test(paidBodyOf(rEn)), "en leaked Han chars");
});

test("統一宮位制：高緯度普拉西德制無法求解時自動改採整宮制並明確告知", () => {
  const arctic = {
    ...samples.A,
    city: { name: "Tromso", display: "特羅姆瑟", country: "NO", timezone: "Europe/Oslo", latitude: 69.6492, longitude: 18.9553 },
  };
  const r = buildWesternPaidReading(arctic, { houseSystem: "placidus", referenceDate: REF_DATE, locale: "zh-Hant", astronomy: api });
  assert.equal(r.facts.effectiveHouseSystem, "whole");
  assert.equal(r.facts.fellBackToWhole, true);
  assert.match(paidBodyOf(r), /整宮制/);
});
