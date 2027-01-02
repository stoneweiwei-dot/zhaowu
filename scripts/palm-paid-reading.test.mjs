import assert from "node:assert/strict";
import test from "node:test";
import { buildPalm } from "../src/lib/yizhangjing/engine.ts";
import {
  analyzePalmDaoStats,
  buildPalmPaidReading,
  MISSING_HOUR_EXPLICIT_ZH,
} from "../src/lib/palm/paid-reading.ts";
import {
  buildPalmHistoryPayload,
  gateSpecialistHistoryEntry,
  saveSpecialistHistory,
  readSpecialistHistory,
} from "../src/lib/specialist-history.ts";

const BANNED_TERMS = [
  // 其他系統用語
  "八字", "日主", "用神", "十神", "大運",
  "紫微", "四化", "三方四正", "大限",
  "七政", "四餘",
  "西洋占星", "行星", "相位", "上升點",
  "印度占星", "九分盤", "宿曜",
  "生命靈數",
  // 內部／開發語氣
  "本站", "本系統", "演算法", "尚未驗證", "TODO", "ready=false",
  // 恐嚇與保證斷語
  "必", "一定", "注定", "大凶", "剋親", "災厄必至", "孤老終生",
];

function makePalace(key, zhi, star, dao) {
  return { key, label: key, lifeLabel: key, range: "", zhi, star, dao, verse: "", meaning: "" };
}

function makeFakeReading(palaces, ready = palaces.length === 4) {
  return {
    version: "ZW-PALM-1.0",
    ready,
    missing: ready ? [] : ["出生時辰（時宮／最近一世）"],
    forward: true,
    lunarLabel: "農曆1990年4月23日　男命順行",
    palaces,
    latest: ready ? palaces.find((p) => p.key === "time") ?? null : null,
    firstSentence: "",
    cause: "",
    fruit: "",
    seed: "",
    minggongNote: "",
    boundary: "傳統民俗分類，僅供參考。",
  };
}

function fullTextOf(paid) {
  return paid.sections.map((s) => [s.title, s.body, s.highlight, s.caution, s.action].join("\n")).join("\n");
}

function sentencesOf(text) {
  return text.split(/[。！？；\n]/).map((s) => s.trim()).filter((s) => s.length >= 6);
}

test("六道比例與重犯星／重犯道結構判定（四道皆異、同道異星、同星重見、兩對、三同帶一、四宮同道）", () => {
  // 1) 四道皆異
  const sAllDiff = analyzePalmDaoStats([
    makePalace("year", "午", "天福星", "佛道"),
    makePalace("month", "酉", "天刃星", "畜生道"),
    makePalace("day", "未", "天驛星", "鬼道"),
    makePalace("time", "寅", "天權星", "人道"),
  ]);
  assert.equal(sAllDiff.patternLabel, "四道皆異");
  assert.equal(sAllDiff.repeatedStars.length, 0);
  assert.equal(sAllDiff.repeatedDaos.length, 0);
  assert.deepEqual(sAllDiff.activeRatios.map((x) => x.pct), [25, 25, 25, 25]);

  // 2) 重犯道（同道異星：子天貴 + 午天福 = 佛道）
  const sDiffStarSameDao = analyzePalmDaoStats([
    makePalace("year", "子", "天貴星", "佛道"),
    makePalace("month", "午", "天福星", "佛道"),
    makePalace("day", "寅", "天權星", "人道"),
    makePalace("time", "巳", "天文星", "仙道"),
  ]);
  assert.equal(sDiffStarSameDao.patternLabel, "一雙兩單");
  assert.equal(sDiffStarSameDao.repeatedStars.length, 0);
  assert.equal(sDiffStarSameDao.repeatedDaos.length, 1);
  assert.equal(sDiffStarSameDao.repeatedDaos[0].dao, "佛道");
  assert.equal(sDiffStarSameDao.repeatedDaos[0].diffStars, true);
  assert.equal(sDiffStarSameDao.repeatedDaos[0].sameStar, false);
  const rDiff = buildPalmPaidReading(makeFakeReading([
    makePalace("year", "子", "天貴星", "佛道"),
    makePalace("month", "午", "天福星", "佛道"),
    makePalace("day", "寅", "天權星", "人道"),
    makePalace("time", "巳", "天文星", "仙道"),
  ]));
  assert.match(fullTextOf(rDiff), /同道異星/);

  // 3) 重犯星（同支同星：午天福 x2）
  const sSameStar = analyzePalmDaoStats([
    makePalace("year", "申", "天孤星", "人道"),
    makePalace("month", "午", "天福星", "佛道"),
    makePalace("day", "戌", "天藝星", "修羅道"),
    makePalace("time", "午", "天福星", "佛道"),
  ]);
  assert.equal(sSameStar.patternLabel, "一雙兩單");
  assert.equal(sSameStar.repeatedStars.length, 1);
  assert.equal(sSameStar.repeatedStars[0].zhi, "午");
  assert.deepEqual(sSameStar.repeatedStars[0].palaces, ["月宮", "時宮"]);
  assert.equal(sSameStar.repeatedDaos[0].sameStar, true);

  // 4) 兩對並見 & 三同帶一 & 四宮同道
  assert.equal(analyzePalmDaoStats([
    makePalace("year", "子", "天貴星", "佛道"),
    makePalace("month", "午", "天福星", "佛道"),
    makePalace("day", "丑", "天厄星", "鬼道"),
    makePalace("time", "未", "天驛星", "鬼道"),
  ]).patternLabel, "兩對並見");

  assert.equal(analyzePalmDaoStats([
    makePalace("year", "子", "天貴星", "佛道"),
    makePalace("month", "子", "天貴星", "佛道"),
    makePalace("day", "午", "天福星", "佛道"),
    makePalace("time", "寅", "天權星", "人道"),
  ]).patternLabel, "三同帶一");

  assert.equal(analyzePalmDaoStats([
    makePalace("year", "丑", "天厄星", "鬼道"),
    makePalace("month", "丑", "天厄星", "鬼道"),
    makePalace("day", "未", "天驛星", "鬼道"),
    makePalace("time", "未", "天驛星", "鬼道"),
  ]).patternLabel, "四宮同道");
});

test("日宮×時宮組合依實際雙宮變化產生不同解讀", () => {
  const r1 = buildPalmPaidReading(makeFakeReading([
    makePalace("year", "午", "天福星", "佛道"),
    makePalace("month", "酉", "天刃星", "畜生道"),
    makePalace("day", "未", "天驛星", "鬼道"),
    makePalace("time", "寅", "天權星", "人道"),
  ]));
  const r2 = buildPalmPaidReading(makeFakeReading([
    makePalace("year", "卯", "天破星", "畜生道"),
    makePalace("month", "未", "天驛星", "鬼道"),
    makePalace("day", "申", "天孤星", "人道"),
    makePalace("time", "巳", "天文星", "仙道"),
  ]));
  assert.notEqual(r1.sections[2].body, r2.sections[2].body);
  assert.match(r1.sections[2].body, /未天驛星/);
  assert.match(r1.sections[2].body, /寅天權星/);
  assert.match(r2.sections[2].body, /申天孤星/);
  assert.match(r2.sections[2].body, /巳天文星/);
});

test("樣本 A/B/C：字數 1300–1700（A/B）、共用句 < 35%、零重複句、無禁用詞、零英文殘留且無杜撰書名", () => {
  const samples = {
    A: { year: 1990, month: 5, day: 17, hour: 14, timeUnknown: false, gender: "male" },
    B: { year: 1987, month: 11, day: 3, hour: 6, timeUnknown: false, gender: "female" },
    C: { year: 1992, month: 12, day: 10, hour: 16, timeUnknown: false, gender: "male" },
  };
  const bodies = {};
  for (const [label, input] of Object.entries(samples)) {
    const raw = buildPalm(input);
    const paid = buildPalmPaidReading(raw, "zh-Hant");
    assert.equal(paid.isCompleteFourPalace, true);
    assert.equal(paid.sections.length, 4);
    const text = fullTextOf(paid);
    bodies[label] = text;

    if (label === "A" || label === "B") {
      assert.ok(paid.hanCount >= 1300 && paid.hanCount <= 1700, `Sample ${label} Han count ${paid.hanCount} out of [1300, 1700]`);
    }
    assert.equal(text.match(/[A-Za-z]+/g), null, `Sample ${label} leaked ASCII letters`);
    for (const term of BANNED_TERMS) {
      assert.ok(!text.includes(term), `Sample ${label} leaked banned term: ${term}`);
    }
    assert.match(text, /傳統口訣/);
    assert.ok(!/大藏經|永樂大典|四庫全書|卷[一二三四五六七八九十]/.test(text), `Sample ${label} fabricated classical citation`);

    const seen = new Set();
    for (const s of sentencesOf(text)) {
      assert.ok(!seen.has(s), `Sample ${label} duplicate sentence: ${s}`);
      seen.add(s);
    }
  }

  for (const [n1, n2] of [["A", "B"], ["A", "C"], ["B", "C"]]) {
    const s1 = new Set(sentencesOf(bodies[n1]));
    const s2 = new Set(sentencesOf(bodies[n2]));
    const shared = [...s1].filter((x) => s2.has(x)).length;
    const ratio = shared / Math.min(s1.size, s2.size);
    assert.ok(ratio < 0.35, `Similarity ${n1} vs ${n2} too high: ${shared}/${Math.min(s1.size, s2.size)} (${(ratio * 100).toFixed(1)}%)`);
  }
});

test("缺出生時辰（timeUnknown=true）：僅排三宮、絕不把日宮冒充前一世，明確省略時宮與日×時合論", () => {
  const raw = buildPalm({ year: 1990, month: 5, day: 17, hour: 12, timeUnknown: true, gender: "male" });
  assert.equal(raw.ready, false);
  assert.equal(raw.palaces.length, 3);
  assert.equal(raw.latest, null);
  const paid = buildPalmPaidReading(raw, "zh-Hant");
  assert.equal(paid.isCompleteFourPalace, false);
  assert.equal(paid.stats.patternLabel, "三道皆異");
  const text = fullTextOf(paid);
  assert.ok(text.includes(MISSING_HOUR_EXPLICIT_ZH));
  assert.ok(!text.includes("【時宮"));
  assert.ok(!text.includes("前一世落在"));
  assert.equal(text.match(/[A-Za-z]+/g), null);
  for (const term of BANNED_TERMS) {
    assert.ok(!text.includes(term), `Unknown-hour leaked banned term: ${term}`);
  }
});

test("付費牆外洩封堵：未解鎖不存付費正文，/history 閘門遮蔽付費與舊版一掌經紀錄且不影響他卷", () => {
  const raw = buildPalm({ year: 1990, month: 5, day: 17, hour: 14, timeUnknown: false, gender: "male" });
  const paidSample = buildPalmPaidReading(raw, "zh-Hant");
  const secretSnippet = paidSample.sections[2].body.slice(0, 12);

  // 1) 未解鎖寫入歷史：只含免費摘要，不含付費正文
  const lockedPayload = buildPalmHistoryPayload({
    reading: raw,
    locale: "zh-Hant",
    title: "前四世・六道習性報告",
    inputSummary: "1990-05-17 · 14:30",
    isPaidUnlocked: false,
    boundary: "傳統民俗分類。",
  });
  assert.equal(lockedPayload.hasPaidContent, false);
  const lockedSavedText = lockedPayload.sections.map((s) => s.title + s.body).join("\n");
  assert.match(lockedSavedText, /天福星/);
  assert.ok(!lockedSavedText.includes(secretSnippet), "Unlocked paid snippet leaked into free history payload!");
  assert.ok(!lockedSavedText.includes("傳統口訣"), "Paid verse leaked into free history payload!");

  // 2) 已解鎖寫入歷史：標記 hasPaidContent: true 且含完整四章
  const unlockedPayload = buildPalmHistoryPayload({
    reading: raw,
    locale: "zh-Hant",
    title: "前四世・六道習性報告",
    inputSummary: "1990-05-17 · 14:30",
    isPaidUnlocked: true,
    boundary: "傳統民俗分類。",
  });
  assert.equal(unlockedPayload.hasPaidContent, true);
  assert.equal(unlockedPayload.sections.length, 5); // 1 free summary + 4 paid sections

  // 3) 模擬 localStorage + /history 閘門邏輯
  const map = new Map();
  const mockStorage = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
  const savedFree = saveSpecialistHistory(lockedPayload, mockStorage);
  const savedPaid = saveSpecialistHistory(unlockedPayload, mockStorage);
  const savedLegacy = saveSpecialistHistory({
    kind: "yizhangjing",
    locale: "zh-Hant",
    sourcePath: "/yizhangjing",
    title: "舊版已存一掌經",
    inputSummary: "1990-05-17 · 14:30",
    sections: [{ title: "離今生最近的一世", body: "舊版付費段落內容" }],
    closing: "邊界說明",
  }, mockStorage);
  const savedOther = saveSpecialistHistory({
    kind: "fun-five-element",
    locale: "zh-Hant",
    sourcePath: "/fun-tests",
    title: "五行測驗",
    inputSummary: "sample",
    sections: [{ title: "結果", body: "五行分布" }],
    closing: "",
  }, mockStorage);

  const loaded = readSpecialistHistory(mockStorage);
  assert.equal(loaded.length, 4);

  // 未解鎖狀態
  assert.equal(gateSpecialistHistoryEntry(savedFree, { palm: false }).locked, false);
  assert.equal(gateSpecialistHistoryEntry(savedPaid, { palm: false }).locked, true);
  assert.ok(!gateSpecialistHistoryEntry(savedPaid, { palm: false }).entry.sections[0].body.includes(secretSnippet));
  assert.equal(gateSpecialistHistoryEntry(savedLegacy, { palm: false }).locked, true);
  assert.ok(!gateSpecialistHistoryEntry(savedLegacy, { palm: false }).entry.sections[0].body.includes("舊版付費段落內容"));
  assert.equal(gateSpecialistHistoryEntry(savedOther, { palm: false }).locked, false);

  // 已解鎖狀態
  const reopenedPaid = gateSpecialistHistoryEntry(savedPaid, { palm: true });
  assert.equal(reopenedPaid.locked, false);
  assert.equal(reopenedPaid.entry.sections.length, 5);
  assert.equal(gateSpecialistHistoryEntry(savedLegacy, { palm: true }).locked, false);
});

test("簡體與英文輸出無崩潰且無跨語殘留", () => {
  const raw = buildPalm({ year: 1990, month: 5, day: 17, hour: 14, timeUnknown: false, gender: "male" });
  const hans = buildPalmPaidReading(raw, "zh-Hans");
  const hansText = fullTextOf(hans);
  assert.equal(hansText.match(/[A-Za-z]+/g), null);
  assert.ok(!/[宮羅壽驛權藝貴訣傳統實際穩]/.test(hansText));
  const en = buildPalmPaidReading(raw, "en");
  assert.equal(en.sections.length, 4);
  assert.ok(!/\p{Script=Han}/u.test(fullTextOf(en)));
});
