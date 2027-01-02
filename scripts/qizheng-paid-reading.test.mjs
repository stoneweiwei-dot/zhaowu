import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { calculateQizheng } from "../src/lib/qizheng/engine.ts";
import { getSyncAstronomy } from "../src/lib/qizheng/astronomy.ts";
import { computeMansionBoundaries, locateMansion } from "../src/lib/qizheng/mansions.ts";
import { buildQizhengPaidReading } from "../src/lib/qizheng/paid-reading.ts";
import { buildQizhengReading } from "../src/lib/specialist-reading.ts";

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

const BANNED_TERMS = [
  // 八字
  "日主", "用神", "忌神", "十神", "食神", "傷官", "比肩", "劫財",
  "正財", "偏財", "正官", "七殺", "正印", "偏印", "扶抑", "調候", "月令",
  // 紫微
  "紫微斗數", "命宮主星", "化祿", "化權", "化科", "化忌", "左輔", "右弼", "擎羊", "陀羅",
  // 印度 / 誤字
  "Rahu", "Ketu", "羅喉", "nakshatra", "Vimshottari", "Navamsa", "Shadbala", "大運",
  // 內部開發語氣或過於技術之字眼
  "本站", "本系統採用", "演算法", "TODO", "Astronomy Engine", "J2000", "ICRS",
  "實盤位置檢核", "巨爵座", "獵戶δ", "黃經遞增序", "瞬時黃經變化", "參先觜後",
  // 恐嚇或保證斷語
  "必", "一定", "注定", "大凶", "刑傷",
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

function clausesOf(text) {
  return text.split(/[，；。！？：\n——]/).map((s) => s.trim()).filter((s) => countHan(s) >= 10);
}

function maxParenDepth(text) {
  let depth = 0;
  let maxDepth = 0;
  for (const ch of text) {
    if (ch === "（" || ch === "(") {
      depth++;
      if (depth > maxDepth) maxDepth = depth;
    } else if (ch === "）" || ch === ")") {
      depth = Math.max(0, depth - 1);
    }
  }
  return maxDepth;
}

test("二十八宿距星定界、歲差（1900 vs 2027）、角宿邊界與春分點太陽宿位皆符合天文參考值", () => {
  const api = getSyncAstronomy();
  assert.ok(api, "Astronomy Engine should load synchronously in Node");

  // 1) J2000.0 角宿一（Spica, HIP 65474）真黃經 ≈ 203.837°（SIMBAD/Hipparcos J2000 平黃經 203°50′ ± 0.02° 含章動）
  const b2000 = computeMansionBoundaries(api, new Date("2000-01-01T12:00:00Z"));
  assert.equal(b2000.length, 28);
  const sumWidth = b2000.reduce((sum, x) => sum + x.width, 0);
  assert.ok(Math.abs(sumWidth - 360) < 1e-6, `mansion widths sum ${sumWidth} != 360`);
  const spica2000 = b2000.find((x) => x.name === "角");
  assert.ok(Math.abs(spica2000.startLon - 203.837) < 0.02, `Spica 2000 = ${spica2000.startLon}`);

  // 2) 歲差驗證：1900 → 2027 共 127 年，總歲差 ≈ 127 × 50.29″/yr = 1.774°
  const b1900 = computeMansionBoundaries(api, new Date("1900-01-01T12:00:00Z"));
  const b2027 = computeMansionBoundaries(api, new Date("2027-01-01T12:00:00Z"));
  const spica1900 = b1900.find((x) => x.name === "角").startLon;
  const spica2027 = b2027.find((x) => x.name === "角").startLon;
  const precDiff = spica2027 - spica1900;
  assert.ok(Math.abs(precDiff - 1.774) < 0.05, `precession 1900→2027 = ${precDiff.toFixed(4)}°`);

  // 3) 乾隆十七年（1752）《儀象考成》後現行距星制（觜 λ Ori、參 ζ Ori）：嚴格維持畢→觜→參→井，不可顛倒重排
  for (const [label, b] of [["1900", b1900], ["2000", b2000], ["2027", b2027]]) {
    const biIdx = b.findIndex((x) => x.name === "畢");
    const zuiIdx = b.findIndex((x) => x.name === "觜");
    const shenIdx = b.findIndex((x) => x.name === "參");
    const jingIdx = b.findIndex((x) => x.name === "井");
    assert.deepEqual([zuiIdx, shenIdx, jingIdx], [biIdx + 1, biIdx + 2, biIdx + 3], `${label} order should be 畢→觜→參→井`);
    assert.ok(b[zuiIdx].startLon < b[shenIdx].startLon, `${label} 觜 (${b[zuiIdx].startLon}) must precede 參 (${b[shenIdx].startLon})`);
    assert.ok(b[zuiIdx].width < b[shenIdx].width, `${label} 觜 width (${b[zuiIdx].width}) should be narrower than 參 width (${b[shenIdx].width})`);
    assert.ok(b[zuiIdx].width > 0.5 && b[zuiIdx].width < 2.0, `${label} 觜 width unexpected: ${b[zuiIdx].width}`);
    assert.ok(b[shenIdx].width > 9 && b[shenIdx].width < 12, `${label} 參 width unexpected: ${b[shenIdx].width}`);
  }

  // 3b) 2024-06-14 / 15 / 16 太陽依序跨越 畢 → 觜 → 參
  const jun14 = calculateQizheng({ year: 2024, month: 6, day: 14, hour: 0, minute: 0, timezone: "UTC" }, { ephemeris: "astronomy-engine", astronomy: api });
  const jun15 = calculateQizheng({ year: 2024, month: 6, day: 15, hour: 0, minute: 0, timezone: "UTC" }, { ephemeris: "astronomy-engine", astronomy: api });
  const jun16 = calculateQizheng({ year: 2024, month: 6, day: 16, hour: 0, minute: 0, timezone: "UTC" }, { ephemeris: "astronomy-engine", astronomy: api });
  const bJun = computeMansionBoundaries(api, new Date(jun15.utcIso));
  assert.equal(locateMansion(jun14.bodies.find((x) => x.key === "sun").longitude, bJun).name, "畢");
  assert.equal(locateMansion(jun15.bodies.find((x) => x.key === "sun").longitude, bJun).name, "觜");
  assert.equal(locateMansion(jun16.bodies.find((x) => x.key === "sun").longitude, bJun).name, "參");

  // 4) 2024 春分（2024-03-20 03:06:21Z）太陽黃經 ≈ 0°，落「室」宿（飛馬α ~353.8° 與飛馬γ ~9.5° 之間）
  const eqxChart = calculateQizheng(
    { year: 2024, month: 3, day: 20, hour: 3, minute: 6, timezone: "UTC" },
    { ephemeris: "astronomy-engine", astronomy: api },
  );
  const b2024Eqx = computeMansionBoundaries(api, new Date(eqxChart.utcIso));
  const eqxSun = eqxChart.bodies.find((b) => b.key === "sun").longitude;
  const eqxMansion = locateMansion(eqxSun, b2024Eqx);
  assert.equal(eqxMansion.name, "室");
  assert.ok(eqxMansion.degree > 5 && eqxMansion.degree < 7, `Vernal equinox Sun in 室 = ${eqxMansion.degree}`);

  // 5) 角宿起點邊界驗證：太陽跨過角宿一（2024-03-20 附近距星 ~204.18°；2024-10-17 09:00Z 已入角宿，12 小時前仍在軫宿）
  const preJiao = calculateQizheng(
    { year: 2024, month: 10, day: 16, hour: 21, minute: 0, timezone: "UTC" },
    { ephemeris: "astronomy-engine", astronomy: api },
  );
  const postJiao = calculateQizheng(
    { year: 2024, month: 10, day: 17, hour: 15, minute: 0, timezone: "UTC" },
    { ephemeris: "astronomy-engine", astronomy: api },
  );
  const bOct = computeMansionBoundaries(api, new Date(postJiao.utcIso));
  assert.equal(locateMansion(preJiao.bodies.find((b) => b.key === "sun").longitude, bOct).name, "軫");
  const jiaoHit = locateMansion(postJiao.bodies.find((b) => b.key === "sun").longitude, bOct);
  assert.equal(jiaoHit.name, "角");
  assert.ok(jiaoHit.degree >= 0 && jiaoHit.degree < 1, `Sun just entered 角: ${jiaoHit.degree}`);
});

test("E9 與 E10 回歸：羅睺／計都順逆依實際運動、月亮跨界與 Astronomy Engine 一致", () => {
  const api = getSyncAstronomy();
  const r06 = calculateQizheng({ year: 2024, month: 2, day: 1, hour: 6, minute: 0, timezone: "UTC" }, { ephemeris: "astronomy-engine", astronomy: api });
  const r12 = calculateQizheng({ year: 2024, month: 2, day: 1, hour: 12, minute: 0, timezone: "UTC" }, { ephemeris: "astronomy-engine", astronomy: api });
  const r18 = calculateQizheng({ year: 2024, month: 2, day: 1, hour: 18, minute: 0, timezone: "UTC" }, { ephemeris: "astronomy-engine", astronomy: api });
  const ji06 = r06.bodies.find((b) => b.key === "ji").longitude;
  const ji12 = r12.bodies.find((b) => b.key === "ji");
  const luo12 = r12.bodies.find((b) => b.key === "luo");
  const ji18 = r18.bodies.find((b) => b.key === "ji").longitude;
  assert.ok(ji06 < ji12.longitude && ji12.longitude < ji18, `expected forward motion at 2024-02-01: ${ji06} → ${ji12.longitude} → ${ji18}`);
  assert.equal(ji12.retrograde, false, "計都 should reflect instantaneous direct motion on 2024-02-01 12Z");
  assert.equal(luo12.retrograde, false, "羅睺 should reflect instantaneous direct motion on 2024-02-01 12Z");

  // legacy 路徑亦同修 E9
  const legacy12 = calculateQizheng({ year: 2024, month: 2, day: 1, hour: 12, minute: 0, timezone: "UTC" });
  assert.equal(legacy12.bodies.find((b) => b.key === "ji").retrograde, false);
  assert.equal(legacy12.bodies.find((b) => b.key === "luo").retrograde, false);

  // E10 案例 1 與 2
  const e10a = calculateQizheng({ year: 2024, month: 1, day: 3, hour: 0, minute: 46, timezone: "UTC" }, { ephemeris: "astronomy-engine", astronomy: api });
  const m1 = e10a.bodies.find((b) => b.key === "moon");
  assert.ok(Math.abs(m1.longitude - 179.993942) < 0.01, `E10a moon = ${m1.longitude}`);
  assert.equal(m1.palace, "巳");

  const e10b = calculateQizheng({ year: 2024, month: 1, day: 5, hour: 12, minute: 39, timezone: "UTC" }, { ephemeris: "astronomy-engine", astronomy: api });
  const m2 = e10b.bodies.find((b) => b.key === "moon");
  assert.ok(Math.abs(m2.longitude - 209.996577) < 0.01, `E10b moon = ${m2.longitude}`);
  assert.equal(m2.palace, "辰");
});

test("七政付費正文三盤差異度 < 35%、字數 1600–2000、無重複句、無跨系統禁用詞或內部語氣", () => {
  const results = {
    A: buildQizhengReading(sampleA, "zh-Hant"),
    B: buildQizhengReading(sampleB, "zh-Hant"),
    C: buildQizhengReading(sampleC, "zh-Hant"),
  };

  const bodies = {};
  for (const [label, reading] of Object.entries(results)) {
    const body = paidBodyOf(reading);
    bodies[label] = body;
    const han = countHan(body);
    assert.ok(han >= 1600 && han <= 2000, `Sample ${label} Han count ${han} out of [1600, 2000]`);

    const seen = new Set();
    for (const s of sentencesOf(body)) {
      assert.ok(!seen.has(s), `Sample ${label} duplicate sentence: ${s}`);
      seen.add(s);
    }
    const seenClauses = new Set();
    for (const c of clausesOf(body)) {
      assert.ok(!seenClauses.has(c), `Sample ${label} duplicate clause (>=10 Han): ${c}`);
      seenClauses.add(c);
    }

    for (const term of BANNED_TERMS) {
      assert.ok(!body.includes(term), `Sample ${label} leaked banned term: ${term}`);
    }
    assert.ok(maxParenDepth(body) <= 1, `Sample ${label} nested parentheses depth=${maxParenDepth(body)}`);

    // 確認免費版維持舊版 lead，不與付費版混淆
    assert.notEqual(reading.lead, reading.paidOverview);
    assert.equal(reading.sections.length, 6);
  }

  for (const [n1, n2] of [["A", "B"], ["A", "C"], ["B", "C"]]) {
    const s1 = new Set(sentencesOf(bodies[n1]));
    const s2 = new Set(sentencesOf(bodies[n2]));
    const shared = [...s1].filter((s) => s2.has(s)).length;
    const ratio = shared / Math.min(s1.size, s2.size);
    assert.ok(ratio < 0.35, `Similarity ${n1} vs ${n2} too high: ${shared}/${Math.min(s1.size, s2.size)} (${(ratio * 100).toFixed(1)}%)`);
  }
});

test("缺時處理、多語系不崩潰與 specialist-system-page 僅對紫微與七政切換付費正文", () => {
  const unknown = buildQizhengReading({ ...sampleA, timeUnknown: true }, "zh-Hant");
  assert.equal(unknown.chart, undefined);
  assert.equal(unknown.paidOverview, undefined);
  assert.equal(unknown.paidSections, undefined);

  const api = getSyncAstronomy();
  const baseChart = calculateQizheng(
    { year: sampleA.year, month: sampleA.month, day: sampleA.day, hour: 12, minute: 0, timezone: taipei.timezone },
    { ephemeris: "astronomy-engine", astronomy: api },
  );
  const noTimePaid = buildQizhengPaidReading(
    { chart: baseChart, latitude: taipei.latitude, longitude: taipei.longitude, timeUnknown: true, astronomy: api },
    "zh-Hant",
  );
  assert.equal(noTimePaid.meta.hasLifeDegree, false);
  assert.match(noTimePaid.overview, /缺少出生時辰/);
  assert.match(noTimePaid.sections[4].body, /改以身度主/);

  const hans = buildQizhengReading(sampleA, "zh-Hans");
  assert.ok(hans.paidOverview && !hans.paidOverview.includes("宮"));
  const en = buildQizhengReading(sampleA, "en");
  assert.ok(en.paidOverview && en.paidOverview.includes("Life degree"));
  assert.ok(!en.paidSections[4].body.includes("Shen precedes Zui"));

  // 星曆未就緒時不得靜默退回舊近似星曆
  const notReady = buildQizhengReading(sampleA, "zh-Hant", null);
  assert.equal(notReady.chart, undefined);
  assert.equal(notReady.paidOverview, undefined);
  assert.equal(notReady.paidSections, undefined);
  assert.match(notReady.lead, /星曆資料尚未就緒/);

  const page = readFileSync(new URL("../src/components/specialist-system-page.tsx", import.meta.url), "utf8");
  assert.match(page, /\(id === "ziwei" \|\| id === "qizheng"\) && reading\.paidOverview/);
  assert.match(page, /\(id === "ziwei" \|\| id === "qizheng"\) && reading\.paidSections/);
  assert.match(page, /waitingForQizhengAstro/);
  assert.match(page, /data-qizheng-ephemeris-state/);
  assert.match(page, /重新載入/);
});
