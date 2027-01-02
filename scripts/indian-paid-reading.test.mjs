import assert from "node:assert/strict";
import test from "node:test";
import { localBirthToUtc } from "../src/lib/qizheng/engine.ts";
import { getSyncAstronomy } from "../src/lib/qizheng/astronomy.ts";
import { lahiriAyanamsa, tropicalAscendant } from "../src/lib/indian-astrology/engine.ts";
import {
  calculateJyotishChart,
  d9Sign,
  d9SignByModality,
} from "../src/lib/indian-astrology/parashari-engine.ts";
import { createParashariReading } from "../src/lib/indian-astrology/parashari-report.ts";
import { detectParashariYogas } from "../src/lib/indian-astrology/paid-reading.ts";
import { getParashariDignity } from "../src/lib/indian-astrology/paid-reading-rules.ts";

const taipei = { latitude: 25.033, longitude: 121.5654, timezone: "Asia/Taipei" };
const api = getSyncAstronomy();
const norm = (x) => ((x % 360) + 360) % 360;
const diff = (a, b) => ((a - b + 540) % 360) - 180;
const meanNodeTropical = (date) => {
  const jd = date.getTime() / 86_400_000 + 2_440_587.5;
  const t = (jd - 2_451_545) / 36_525;
  return norm(125.04452 - 1934.136261 * t + 0.0020708 * t ** 2 + t ** 3 / 450_000);
};
const lonOf = (body, at) => norm(api.Ecliptic(api.GeoVector(body, at, true)).elon);
const speedOf = (body, at) => diff(lonOf(body, new Date(at.getTime() + 43_200_000)), lonOf(body, new Date(at.getTime() - 43_200_000)));
const eph = {
  async calculateInstant({ utc, latitude, longitude, ayanamsa }) {
    const date = new Date(utc);
    const offset = lahiriAyanamsa(date);
    const bodies = {};
    for (const g of ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]) {
      bodies[g] = { longitude: norm(lonOf(g, date) - offset), speedLongitude: speedOf(g, date) };
    }
    const rahu = norm(meanNodeTropical(date) - offset);
    bodies.Rahu = { longitude: rahu, speedLongitude: -0.053 };
    bodies.Ketu = { longitude: norm(rahu + 180), speedLongitude: -0.053 };
    return {
      ascendantLongitude: norm(tropicalAscendant(api, date, latitude, longitude) - offset),
      bodies,
      ayanamsaDegrees: offset,
      julianDayUt: date.getTime() / 86_400_000 + 2_440_587.5,
      provenance: "Astronomy Engine 2.1.19 · project Lahiri approximation · Meeus mean lunar node; not Swiss-certified",
    };
  },
};

const BANNED_TERMS = [
  // 西洋占星
  "相位", "Placidus", "上升星座", "元素星座性格",
  // 中國命理
  "八字", "紫微", "七政", "四化", "日主", "用神", "忌神", "十神", "命宮主星", "大限",
  // 內部／開發語氣
  "本站", "本系統", "演算法", "尚未驗證", "未完成查核", "TODO", "此處未全數驗證",
  // 恐嚇或保證語氣
  "必", "一定", "注定", "大凶", "剋夫", "短命",
];

function countHan(text) {
  return (text.match(/\p{Script=Han}/gu) ?? []).length;
}

function sentencesOf(text) {
  return text.split(/[。！？；\n]/).map((s) => s.trim()).filter((s) => s.length >= 6);
}

function paidBodyOf(report) {
  return report.units.map((u) => [u.evidence, u.meaning, u.benefit, u.imbalance, u.action].join("\n")).join("\n");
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

test("D-9 Navamsa 雙規則等價且符合全部已知測例與 3°20′ 邊界", () => {
  const cases = [
    [0, 0],           // 白羊 0° → 白羊
    [10 / 3, 1],      // 白羊 3°20′ → 金牛
    [29, 8],          // 白羊 29° → 射手
    [30, 9],          // 金牛 0° → 摩羯
    [60, 6],          // 雙子 0° → 天秤
    [90, 3],          // 巨蟹 0° → 巨蟹
    [120, 0],         // 獅子 0° → 白羊
    [150, 9],         // 處女 0° → 摩羯
    [359, 11],        // 雙魚 29° → 雙魚
  ];
  for (const [lon, expected] of cases) {
    assert.equal(d9Sign(lon), expected, `d9Sign(${lon})`);
    assert.equal(d9SignByModality(lon), expected, `d9SignByModality(${lon})`);
  }
  // 邊界兩側極小差值：3°20′ 整點歸下一段（金牛=1）
  assert.equal(d9Sign(10 / 3 - 1e-9), 0);
  assert.equal(d9Sign(10 / 3), 1);
  assert.equal(d9Sign(10 / 3 + 1e-9), 1);
  assert.equal(d9SignByModality(10 / 3 - 1e-9), 0);
  assert.equal(d9SignByModality(10 / 3 + 1e-9), 1);

  // 全部 108 個 Navamsa 中點雙規則必完全一致
  for (let i = 0; i < 108; i += 1) {
    const lon = (i + 0.5) * (30 / 9);
    assert.equal(d9Sign(lon), d9SignByModality(lon), `mismatch at navamsa #${i} (${lon}°)`);
  }

  // 羅睺、計都不判廟陷
  for (let s = 0; s < 12; s += 1) {
    assert.equal(getParashariDignity("Rahu", s), null);
    assert.equal(getParashariDignity("Ketu", s), null);
  }
});

test("Yogas（Yoga Karaka / Raja / Dhana / Gajakesari / Neecha Bhanga）正反例全驗證", () => {
  const base = {
    Sun: 0, Moon: 1, Mars: 2, Mercury: 3, Jupiter: 4, Venus: 5, Saturn: 6, Rahu: 7, Ketu: 1,
  };

  // 1) Yoga Karaka: Taurus Lagna (1) → Saturn owns H9(Capricorn=9) & H10(Aquarius=10)
  const ykPos = detectParashariYogas(base, 1);
  assert.ok(ykPos.yogaKaraka.some((x) => x.planet === "Saturn"));
  // Aries Lagna (0) → no planet owns both non-1 kendra & non-1 trikona
  const ykNeg = detectParashariYogas(base, 0);
  assert.equal(ykNeg.yogaKaraka.length, 0);

  // 2) Raja Yoga:
  //    Positive (conjunction): Aries Lagna(0), H10 lord Saturn & H9 lord Jupiter same sign (8)
  const rjConj = detectParashariYogas({ ...base, Saturn: 8, Jupiter: 8 }, 0);
  assert.ok(rjConj.rajaYogas.some((r) => [r.planetA, r.planetB].sort().join("+") === "Jupiter+Saturn" && r.via.includes("合相")));
  //    Positive (Parivartana): Aries Lagna(0), H4 lord Moon in Sagittarius(8) & H9 lord Jupiter in Cancer(3)
  const rjEx = detectParashariYogas({ ...base, Moon: 8, Jupiter: 3 }, 0);
  assert.ok(rjEx.rajaYogas.some((r) => r.via.includes("Parivartana")));
  //    Negative: H1 lord Mars alone in Aries(0) with NO other kendra/trikona lord in Aries or mutual exchange
  const rjNeg = detectParashariYogas({
    Sun: 2, Moon: 4, Mars: 0, Mercury: 5, Jupiter: 7, Venus: 10, Saturn: 11, Rahu: 1, Ketu: 7,
  }, 0);
  assert.equal(rjNeg.rajaYogas.length, 0);

  // 3) Dhana Yoga: Aries Lagna(0), H2 Venus + H5 Sun conjunct in Leo(4)
  const dhPos = detectParashariYogas({ ...base, Venus: 4, Sun: 4 }, 0);
  assert.ok(dhPos.dhanaYogas.some((d) => d.wealthHouse === 2 && d.trikonaHouse === 5));
  assert.equal(rjNeg.dhanaYogas.length, 0);

  // 4) Gajakesari Yoga: Moon Aries(0), Jupiter Cancer(3, H4 from Moon) vs Jupiter Taurus(1, H2)
  assert.equal(detectParashariYogas({ ...base, Moon: 0, Jupiter: 3 }, 0).gajakesari.present, true);
  assert.equal(detectParashariYogas({ ...base, Moon: 0, Jupiter: 1 }, 0).gajakesari.present, false);

  // 5) Neecha Bhanga: Sun debilitated in Libra(6)
  //    (1) Libra lord Venus in kendra from Lagna (0 -> H1)
  const nb1 = detectParashariYogas({ ...base, Sun: 6, Venus: 0, Saturn: 2, Moon: 1 }, 0);
  assert.ok(nb1.neechaBhangas.some((n) => n.planet === "Sun" && n.reasons.includes(1)));
  //    (2) Saturn exalted in Libra in kendra from Moon (Moon=1, Saturn=4 -> H4 from Moon)
  const nb2 = detectParashariYogas({ ...base, Sun: 6, Venus: 2, Saturn: 4, Moon: 1 }, 0);
  assert.ok(nb2.neechaBhangas.some((n) => n.planet === "Sun" && n.reasons.includes(2)));
  //    (3) Dispositor Venus conjunct Sun in Libra(6)
  const nb3 = detectParashariYogas({ ...base, Sun: 6, Venus: 6, Saturn: 2, Moon: 1 }, 0);
  assert.ok(nb3.neechaBhangas.some((n) => n.planet === "Sun" && n.reasons.includes(3)));
  //    Negative: Venus=2 (H3 from Lagna=0, H2 from Moon=1), Saturn=11 (H12 from Lagna, H11 from Moon)
  const nbNeg = detectParashariYogas({ ...base, Sun: 6, Venus: 2, Saturn: 11, Moon: 1 }, 0);
  assert.equal(nbNeg.neechaBhangas.length, 0);
});

test("童年大運區間年月須與裁切年齡一致（樣本 A）", async () => {
  const utc = localBirthToUtc({ year: 1990, month: 5, day: 17, hour: 14, minute: 30, timezone: taipei.timezone });
  const chart = await calculateJyotishChart({ birthUtc: utc.toISOString(), latitude: taipei.latitude, longitude: taipei.longitude, precision: "minute", ayanamsa: "lahiri" }, eph);
  const report = createParashariReading(chart, "zh-Hant");
  assert.deepEqual(report.childhoodWindows, [
    "火星 · 0.0–5.7 歲 · 1990-05 → 1996-02",
    "羅睺 · 5.7–18.0 歲 · 1996-02 → 2008-05",
  ]);
});

test("樣本 A/B/C 付費正文：字數 1600–2200（A/B）、共用句 < 35%、零重複句、無禁用詞且 D-12 為精簡段", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 5, 1) });
  const inputs = {
    A: { year: 1990, month: 5, day: 17, hour: 14, minute: 30 },
    B: { year: 1987, month: 11, day: 3, hour: 6, minute: 15 },
    C: { year: 1992, month: 12, day: 10, hour: 16, minute: 30 },
  };
  const bodies = {};
  for (const [label, b] of Object.entries(inputs)) {
    const utc = localBirthToUtc({ ...b, timezone: taipei.timezone });
    const chart = await calculateJyotishChart({ birthUtc: utc.toISOString(), latitude: taipei.latitude, longitude: taipei.longitude, precision: "minute", ayanamsa: "lahiri" }, eph);
    const report = createParashariReading(chart, "zh-Hant");
    const body = paidBodyOf(report);
    bodies[label] = body;
    const han = countHan(body);
    if (label === "A" || label === "B") {
      assert.ok(han >= 1600 && han <= 2200, `Sample ${label} Han count ${han} out of [1600, 2200]`);
    }
    const seen = new Set();
    for (const s of sentencesOf(body)) {
      assert.ok(!seen.has(s), `Sample ${label} duplicate sentence: ${s}`);
      seen.add(s);
    }
    for (const term of BANNED_TERMS) {
      assert.ok(!body.includes(term), `Sample ${label} leaked banned term: ${term}`);
    }
    assert.ok(!body.includes("金星或金星"), `Sample ${label} duplicated 金星或金星`);
    assert.ok(!/或金星處在不同調性/.test(body), `Sample ${label} still has template 或金星`);
    assert.ok(!body.includes("平位・非廟陷本垣"), `Sample ${label} leaked awkward dignity label`);
    assert.ok(!body.includes("或定位"), `Sample ${label} leaked redundant 或定位`);
    assert.ok(!/exaltation|own sign|debilitation/i.test(body), `Sample ${label} zh-Hant leaked English dignity label`);
    assert.ok(!/省略[A-Za-z]|呈[A-Za-z]/.test(body), `Sample ${label} missing space between CJK and ASCII`);
    assert.ok(maxParenDepth(body) <= 1, `Sample ${label} nested parentheses depth=${maxParenDepth(body)}`);
    // D-12 章節篇幅須明顯小於前四章
    assert.equal(report.units.length, 5);
    const unitLens = report.units.map((u) => countHan([u.meaning, u.benefit, u.imbalance, u.action].join("")));
    assert.ok(unitLens[4] < Math.min(...unitLens.slice(0, 4)), `Sample ${label} D-12 (${unitLens[4]}) not smaller than earlier units (${unitLens.slice(0, 4)})`);
  }

  for (const [n1, n2] of [["A", "B"], ["A", "C"], ["B", "C"]]) {
    const s1 = new Set(sentencesOf(bodies[n1]));
    const s2 = new Set(sentencesOf(bodies[n2]));
    const shared = [...s1].filter((s) => s2.has(s)).length;
    const ratio = shared / Math.min(s1.size, s2.size);
    assert.ok(ratio < 0.35, `Similarity ${n1} vs ${n2} too high: ${shared}/${Math.min(s1.size, s2.size)} (${(ratio * 100).toFixed(1)}%)`);
  }
});

test("低精度（fifteen_minutes 不穩 / two_hours / unknown）不得無聲隱藏章節且多語系不崩潰", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 5, 1) });
  // 1) fifteen_minutes (Sample A 的 ±7.5 分鐘內至少 D-9/D-12 不穩；實測確認)
  const utcA = localBirthToUtc({ year: 1990, month: 5, day: 17, hour: 14, minute: 30, timezone: taipei.timezone });
  const c15 = await calculateJyotishChart({ birthUtc: utcA.toISOString(), latitude: taipei.latitude, longitude: taipei.longitude, precision: "fifteen_minutes", ayanamsa: "lahiri" }, eph);
  const r15 = createParashariReading(c15, "zh-Hant");
  assert.ok(r15.units.length >= 1);
  if (!c15.d9) {
    assert.match(paidBodyOf(r15), /D-9|九分盤/);
    assert.match(paidBodyOf(r15), /省略|暫緩|尚未穩定/);
  }

  // 2) two_hours
  const c2h = await calculateJyotishChart({ birthUtc: utcA.toISOString(), latitude: taipei.latitude, longitude: taipei.longitude, precision: "two_hours", ayanamsa: "lahiri" }, eph);
  const r2h = createParashariReading(c2h, "zh-Hant");
  assert.match(paidBodyOf(r2h), /已省略段落.*Lagna.*D-9.*D-12.*Vimshottari/);
  assert.match(paidBodyOf(r2h), /穩定/);

  // 3) unknown
  const dayStart = localBirthToUtc({ year: 1990, month: 5, day: 17, hour: 0, minute: 0, timezone: taipei.timezone });
  const dayEnd = localBirthToUtc({ year: 1990, month: 5, day: 18, hour: 0, minute: 0, timezone: taipei.timezone });
  const cUnk = await calculateJyotishChart({
    birthLocalDate: "1990-05-17",
    unknownLocalDayUtc: { startUtc: dayStart.toISOString(), endUtc: dayEnd.toISOString() },
    latitude: taipei.latitude, longitude: taipei.longitude, precision: "unknown", ayanamsa: "lahiri",
  }, eph);
  const rUnk = createParashariReading(cUnk, "zh-Hant");
  assert.match(paidBodyOf(rUnk), /出生時間為未知/);
  assert.match(paidBodyOf(rUnk), /已省略段落/);

  for (const [lowName, lowReport] of [["fifteen_minutes", r15], ["two_hours", r2h], ["unknown", rUnk]]) {
    const lowBody = paidBodyOf(lowReport);
    for (const term of BANNED_TERMS) {
      assert.ok(!lowBody.includes(term), `Low-precision ${lowName} leaked banned term: ${term}`);
    }
    assert.ok(!/省略[A-Za-z]|呈[A-Za-z]/.test(lowBody), `Low-precision ${lowName} missing space between CJK and ASCII`);
    assert.ok(!/exaltation|own sign|debilitation/i.test(lowBody), `Low-precision ${lowName} leaked English dignity label`);
    assert.ok(maxParenDepth(lowBody) <= 1, `Low-precision ${lowName} nested parentheses depth=${maxParenDepth(lowBody)}`);
  }

  // 簡體／英文正常輸出，且各自無混語或舊模板殘留
  const cMin = await calculateJyotishChart({ birthUtc: utcA.toISOString(), latitude: taipei.latitude, longitude: taipei.longitude, precision: "minute", ayanamsa: "lahiri" }, eph);
  const rHans = createParashariReading(cMin, "zh-Hans");
  const hansBody = paidBodyOf(rHans);
  assert.ok(!hansBody.includes("宮"));
  assert.ok(!hansBody.includes("平位・非廟陷本垣") && !hansBody.includes("平位・非庙陷本垣"));
  assert.ok(!hansBody.includes("或定位"));
  assert.ok(!/[繞紮豐韻團頓揮週軌幹釐顆夥軸樹脈絡憑輩馬賢獻膩闊驟勁頻檯寬鍊謹碼嘗蕪歷銳尋盪佈鎖貫虛]/.test(hansBody), "zh-Hans leaked Traditional chars");
  assert.ok(!hansBody.includes("显着"), "zh-Hans has incorrect 显着");
  assert.ok(!/exaltation|own sign|debilitation/i.test(hansBody), "zh-Hans leaked English dignity label");
  assert.ok(!/省略[A-Za-z]|呈[A-Za-z]/.test(hansBody), "zh-Hans missing space between CJK and ASCII");

  const rEn = createParashariReading(cMin, "en");
  assert.ok(rEn.units.length === 5);
  assert.ok(!/\p{Script=Han}/u.test(paidBodyOf(rEn)), "en minute leaked Han chars");
  const rEn2h = createParashariReading(c2h, "en");
  assert.ok(!/\p{Script=Han}/u.test(paidBodyOf(rEn2h)), "en two_hours leaked Han chars");
});
