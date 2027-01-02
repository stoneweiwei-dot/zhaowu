import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { buildChart } from "../src/lib/bazi/chart.ts";
import { buildBaziPaidReading } from "../src/lib/bazi/paid-reading.ts";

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
  year: 1985, month: 1, day: 20, hour: 5, minute: 30, timeUnknown: false,
  gender: "female", relation: "unset", useTrueSolar: true, ziPolicy: "midnight", city: taipei,
};
const sampleE1 = { ...sampleA, month: 5, day: 15 };
const sampleE2 = { ...sampleA, month: 11, day: 26 };
const missingHour = { ...sampleA, timeUnknown: true, hour: 12, minute: 0 };
const missingGender = { ...sampleA, gender: "unspecified" };

const BANNED_NON_ZIPING_TERMS = [
  "紫微", "天府", "天相", "天梁", "破軍", "七殺星", "貪狼", "廉貞", "武曲", "巨門", "文曲",
  "擎羊", "陀羅", "鈴星", "天魁", "天鉞", "化祿", "化權", "化科", "化忌", "三方四正",
  "宮主星", "上升", "星座", "星盤相位", "水星逆行", "火星能量",
  "Nakshatra", "靈數", "生命靈數", "靈魂碎片", "脈輪", "高我",
  "七政", "四餘", "羅睺", "計都", "紫氣", "紫炁", "月孛", "二十八宿", "黃道十二宮",
  "印度占星", "D60", "D-60", "九曜",
  "一掌經", "達摩一掌經", "六道", "佛道", "鬼道", "修羅道", "畜生道", "仙道", "人道",
  "前世", "來世", "宿世", "天貴星", "天厄星", "天驛星", "天權星",
  "必定橫禍", "一定破產", "必離異", "夭折", "絕症", "死劫",
];

function stripTags(html) {
  return html.replace(/<[^>]+>/g, "");
}

function countHan(text) {
  return (text.match(/\p{Script=Han}/gu) ?? []).length;
}

function extractFormalBody(html) {
  const match = html.match(/<div class="zhaowu-unified-report-flow" data-report-mode="formal">([\s\S]*?)<\/div><\/div><\/section>$/);
  assert.ok(match, "formal report container not found");
  const withoutInserts = match[1]
    .replace(/<aside[\s\S]*?<\/aside>/g, "")
    .replace(/<footer[\s\S]*?<\/footer>/g, "");
  return [...withoutInserts.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => stripTags(m[1])).join("");
}

function renderFormal(record, locale = "zh-Hant") {
  const require = createRequire(import.meta.url);
  const original = require.extensions[".css"];
  require.extensions[".css"] = () => {};
  try {
    const { UnifiedBirthReport } = require("../src/components/unified-birth-report.tsx");
    const chart = buildChart({ ...record, question: "", locale });
    const html = renderToStaticMarkup(createElement(UnifiedBirthReport, {
      birth: record,
      chart,
      locale,
      dayMaster: chart.dayMaster,
      notes: [],
      termsLabel: "基礎排盤術語",
      terms: null,
    }));
    return { chart, html, formalBody: extractFormalBody(html) };
  } finally {
    if (original) require.extensions[".css"] = original;
    else delete require.extensions[".css"];
  }
}

function sentencesOf(text) {
  return new Set(
    text.split(/[。！？；]/).map((s) => s.trim()).filter((s) => s.length >= 6),
  );
}

test("八字付費完整命書在 2027 目標年對三張不同命盤產生明顯不同正文且無跨系統術語", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 5, 1) });
  const results = {
    A: renderFormal(sampleA),
    B: renderFormal(sampleB),
    C: renderFormal(sampleC),
  };

  assert.equal(results.A.chart.currentYear, "丁未");
  assert.notEqual(results.A.chart.dayMaster, results.B.chart.dayMaster);
  assert.notEqual(results.B.chart.dayMaster, results.C.chart.dayMaster);
  assert.notEqual(results.A.chart.monthBranch, results.C.monthBranch);

  for (const [name, { formalBody, chart }] of Object.entries(results)) {
    const han = countHan(formalBody);
    assert.ok(han >= 1600 && han <= 2200, `Sample ${name} Han count ${han} out of [1600, 2200]`);
    assert.ok(formalBody.includes(chart.currentYear), `Sample ${name} should mention dynamic currentYear ${chart.currentYear}`);
    assert.doesNotMatch(formalBody, /農曆對應農曆|。；|幹擾/, `Sample ${name} formatting artifact`);
    for (const term of BANNED_NON_ZIPING_TERMS) {
      assert.ok(!formalBody.includes(term), `Sample ${name} unexpectedly contains banned term: ${term}`);
    }
  }

  for (const [n1, n2] of [["A", "B"], ["A", "C"], ["B", "C"]]) {
    const s1 = sentencesOf(results[n1].formalBody);
    const s2 = sentencesOf(results[n2].formalBody);
    const shared = [...s1].filter((s) => s2.has(s)).length;
    const ratio = shared / Math.min(s1.size, s2.size);
    assert.ok(ratio < 0.35, `Similarity ${n1} vs ${n2} too high: ${shared}/${Math.min(s1.size, s2.size)} (${(ratio * 100).toFixed(1)}%)`);
  }

  // Ensure every core Ziping chapter differs between pairs
  const readings = {
    A: buildBaziPaidReading(results.A.chart, "zh-Hant"),
    B: buildBaziPaidReading(results.B.chart, "zh-Hant"),
    C: buildBaziPaidReading(results.C.chart, "zh-Hant"),
  };
  for (const key of ["basis", "structure", "balance", "dayPillar", "timing"]) {
    const textOf = (r) => r.chapters.find((c) => c.key === key).body.join("");
    assert.notEqual(textOf(readings.A), textOf(readings.B), `Chapter ${key} A vs B identical`);
    assert.notEqual(textOf(readings.A), textOf(readings.C), `Chapter ${key} A vs C identical`);
    assert.notEqual(textOf(readings.B), textOf(readings.C), `Chapter ${key} B vs C identical`);
  }
});

test("E1 與 E2 付費正文嚴格區分食神／傷官與正官／七殺，不出現錯誤格名", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 5, 1) });
  const e1 = renderFormal(sampleE1);
  const e2 = renderFormal(sampleE2);

  const e1Han = countHan(e1.formalBody);
  const e2Han = countHan(e2.formalBody);
  assert.ok(e1Han >= 1600 && e1Han <= 2200, `E1 Han count ${e1Han} out of [1600, 2200]`);
  assert.ok(e2Han >= 1600 && e2Han <= 2200, `E2 Han count ${e2Han} out of [1600, 2200]`);

  assert.doesNotMatch(e1.formalBody, /食神制殺|食神/);
  const e2Structure = buildBaziPaidReading(e2.chart, "zh-Hant").chapters.find((c) => c.key === "structure").body.join("");
  assert.doesNotMatch(e2.formalBody, /殺印相生|官殺混雜/);
  assert.doesNotMatch(e2Structure, /七殺/);
});

test("缺出生時辰與未填性別不崩潰、不捏造大運，且字數維持在合理區間", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 5, 1) });
  for (const [label, rec, expectedText] of [
    ["timeUnknown", missingHour, "缺少確切出生時辰"],
    ["genderUnspecified", missingGender, "未選擇乾造／坤造"],
  ]) {
    const { chart, formalBody } = renderFormal(rec);
    assert.equal(chart.dayun.length, 0, `${label} should keep dayun empty`);
    assert.equal(chart.currentDayun, null, `${label} should keep currentDayun null`);
    assert.ok(formalBody.includes(expectedText), `${label} should explain why dayun is withheld`);
    assert.doesNotMatch(formalBody, /目前正行「/, `${label} must not fabricate active dayun`);
    assert.doesNotMatch(formalBody, /接續兩步大運前瞻/, `${label} must not fabricate future dayun`);
    const han = countHan(formalBody);
    assert.ok(han >= 1600 && han <= 2200, `${label} Han count ${han} out of [1600, 2200]`);
    for (const term of BANNED_NON_ZIPING_TERMS) {
      assert.ok(!formalBody.includes(term), `${label} unexpectedly contains banned term: ${term}`);
    }
  }
});

test("歲運併臨與天剋地沖觸發邏輯正確，且簡中與英文可正常輸出", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 5, 1) });
  const baseChart = buildChart({ ...sampleA, question: "", locale: "zh-Hant" });

  const samePillar = buildBaziPaidReading({
    ...baseChart,
    currentYear: "乙酉",
    currentDayun: { ...baseChart.currentDayun, ganZhi: "乙酉" },
  }, "zh-Hant");
  assert.match(samePillar.chapters.find((c) => c.key === "timing").body.join(""), /歲運併臨/);

  const clashPillar = buildBaziPaidReading({
    ...baseChart,
    currentYear: "辛卯",
    currentDayun: { ...baseChart.currentDayun, ganZhi: "乙酉" },
  }, "zh-Hant");
  assert.match(clashPillar.chapters.find((c) => c.key === "timing").body.join(""), /天剋地沖/);

  const hans = renderFormal(sampleA, "zh-Hans");
  assert.ok(countHan(hans.formalBody) >= 1600);
  assert.doesNotMatch(hans.formalBody, /格局與成敗|當前大運|夫妻宮/);

  const en = renderFormal(sampleA, "en");
  assert.ok(en.formalBody.includes("Ding") || en.formalBody.includes("丁未"));
});

test("用神取用次序：冬夏缺有力調候之神才調候優先，已有有力調候之神或春秋月改扶抑優先，來源分標且無內部語句或簡體殘留", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 5, 1) });

  const winterMissingFire = { ...sampleA, year: 1992, month: 12, day: 10, hour: 16, minute: 30, gender: "male" };
  const winterWithFire = sampleC; // 1985-01-20 05:30 female: 甲子／丁丑／己未／丁卯（丁透月干、時干）
  const summerMissingWater = { ...sampleA, year: 1998, month: 6, day: 28, hour: 19, minute: 15, gender: "male" };
  const summerRootlessDayMaster = sampleA; // 1990-05-17 14:30 male: 庚午／辛巳／壬午／丁未（孤立無根日干壬不算已自調）
  const summerWithStrongWater = sampleE1; // 1990-05-15 14:30 male: 庚午／辛巳／庚辰／癸未（癸透時干且藏辰）
  const springChart = { ...sampleA, year: 1984, month: 3, day: 8, hour: 9, minute: 40, gender: "male" };
  const autumnChart = sampleB; // 1987-11-03 06:15 female: 丁卯／庚戌／丙辰／辛卯

  const cases = [
    ["winterMissingFire", winterMissingFire, "冬", "climate", false],
    ["winterWithFire", winterWithFire, "冬", "strength", true],
    ["summerMissingWater", summerMissingWater, "夏", "climate", false],
    ["sampleA_rootlessRen", summerRootlessDayMaster, "夏", "climate", false],
    ["summerWithStrongWater_E1", summerWithStrongWater, "夏", "strength", true],
    ["spring", springChart, "春", "strength", false],
    ["autumn", autumnChart, "秋", "strength", false],
  ];

  const DEV_PHRASES = /不為了湊答案|硬指定用神|R6\.|runtime|百分比喜忌|十神票數|不虛構已成立的藥|冬夏先調候，春秋先扶抑|不預設性別角色|低權重象徵|缺什麼補什麼|不作健康判斷|不作壽命判斷|中和偏旺或中和/;
  const SIMPLIFIED_ONLY = /[与个两为书买乱争于云产亲仅从仓仪们优会伪体余价众传伤伦侧侣侦侠俭债倾偿关兴养冲决准减几击划则刚创别删剑动务势劳区医华单卖卫压县参发变叠叶号后听启员响园围国图圆场坚坏块坛坟垄垦执报墙声处备够写头夹夺奋奖妇娱学实审宪宝将对导尔尘层岁岗岛岭币帅师帐带帮库应庙开异弃张强归当继录径忆忧怀态总恶悯惯愿戏户扩扫扬护担择挡损据换揭携摄摆撑数断无时显晋晓晕术权条来极构标样档桥检楼机横欢残毕气汇汉汤沟没泽洁测济涡润淀渐温湿满滤灾炼烦热闷荡爱牵状独猫环现画疗症监盖盘着确碍礼种积称稳穷窝笔筛简类粮约级纪纯纲纳纵纷线练组细终结绘给统续缘编缓缩输罚罗职联肤胜脑脱舍艺节范荐药获营虑虽补装见规观觉触计认讨让训议讯记讲许论设证评识诉诊词试该详语误说请诸读调谈谓负财责败质费资赋赖赚赛赞赶赵践车转轮软轻较辅边过运还进远违连迟适载选递逻遗邻郑酝释钟针钱链错锦门问间阴阶际随隐难雾静须顾领风饭饮馆验鱼鲜鸟鸣龙齐]/;

  for (const [label, rec, season, priority, hasRegulator] of cases) {
    const { chart, formalBody } = renderFormal(rec, "zh-Hant");
    const reading = buildBaziPaidReading(chart, "zh-Hant");
    const decision = reading.yongshenDecision;

    assert.equal(decision.season, season, `${label} season`);
    assert.equal(decision.priority, priority, `${label} priority`);
    assert.equal(decision.hasClimateRegulator, hasRegulator, `${label} hasClimateRegulator`);
    assert.ok(formalBody.includes("《窮通寶鑑》") && formalBody.includes("《滴天髓》"), `${label} missing climate classics attribution`);
    assert.ok(formalBody.includes("《子平真詮》"), `${label} missing structure classic attribution`);
    if (priority === "climate") {
      assert.ok(formalBody.includes("判為「調候優先」"), `${label} prose must state 調候優先`);
    } else {
      assert.ok(!formalBody.includes("判為「調候優先」"), `${label} prose must not state 調候優先`);
      assert.ok(formalBody.includes("「扶抑優先」"), `${label} prose must state 扶抑優先`);
    }
    const bodyStage = reading.bodyStageLines.join("");
    if (season === "夏" && hasRegulator) {
      assert.doesNotMatch(bodyStage, /水源易竭/, `${label} bodyStage contradicts self-regulated summer water`);
    }
    if (season === "冬" && hasRegulator) {
      assert.doesNotMatch(bodyStage, /土凍水冷|冰結|金凍/, `${label} bodyStage contradicts self-regulated winter fire`);
    }
    assert.doesNotMatch(formalBody, DEV_PHRASES, `${label} contains internal phrasing, vague strength, or fake quote`);
    assert.doesNotMatch(formalBody, SIMPLIFIED_ONLY, `${label} contains leftover Simplified character`);
    const han = countHan(formalBody);
    assert.ok(han >= 1600 && han <= 2200, `${label} Han count ${han} out of [1600, 2200]`);
  }
});

test("夫妻宮重複地支關係合併、全篇無完全相同重複句，且修正後用神與喜忌／大運完全一致", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 5, 1) });
  const all = [
    ["A", sampleA],
    ["B", sampleB],
    ["C", sampleC],
    ["E1", sampleE1],
    ["E2", sampleE2],
    ["missingHour", missingHour],
    ["missingGender", missingGender],
    ["winterMissingFire", { ...sampleA, year: 1992, month: 12, day: 10, hour: 16, minute: 30, gender: "male" }],
    ["summerMissingWater", { ...sampleA, year: 1998, month: 6, day: 28, hour: 19, minute: 15, gender: "male" }],
  ];

  for (const [label, rec] of all) {
    const { chart, formalBody } = renderFormal(rec, "zh-Hant");
    const reading = buildBaziPaidReading(chart, "zh-Hant");
    const decision = reading.yongshenDecision;

    // 1. No duplicate sentences anywhere in formalBody
    const list = formalBody.split(/[。！？；]/).map((s) => s.trim()).filter((s) => s.length >= 6);
    const seen = new Set();
    for (const s of list) {
      assert.ok(!seen.has(s), `${label} contains duplicate sentence: ${s}`);
      seen.add(s);
    }

    // 2. helps / drains titles match finalUseful / finalDrain and are disjoint
    const balance = reading.chapters.find((c) => c.key === "balance");
    const helpsTitle = balance.notes.find((n) => n.key === "helps").title;
    const drainsTitle = balance.notes.find((n) => n.key === "drains").title;
    assert.ok(helpsTitle.includes(`最終用神：${decision.finalUseful.join("、")}`), `${label} helps title mismatch: ${helpsTitle}`);
    assert.ok(drainsTitle.includes(decision.finalDrain.join("、")), `${label} drains title mismatch: ${drainsTitle}`);
    for (const u of decision.finalUseful) {
      assert.ok(!decision.finalDrain.includes(u), `${label} useful ${u} overlaps drain`);
    }

    // 3. When structure adjusts useful elements, explicitly state replaced & added & final
    if (decision.structureAdjusted) {
      for (const r of decision.replacedElements) {
        assert.ok(decision.structureCheckNote.includes(r), `${label} check note missing replaced ${r}`);
      }
      for (const a of decision.addedElements) {
        assert.ok(decision.structureCheckNote.includes(a), `${label} check note missing added ${a}`);
      }
      assert.ok(decision.structureCheckNote.includes(`「${decision.finalUseful.join("、")}」`), `${label} check note missing final useful`);
    }
  }

  // Specific check: Sample B merges 年柱/時柱 卯辰六害 and explains 火 -> 金 adjustment
  const rB = buildBaziPaidReading(buildChart({ ...sampleB, question: "", locale: "zh-Hant" }), "zh-Hant");
  assert.match(rB.chapters.find((c) => c.key === "dayPillar").body[2], /與年柱、時柱卯形成「卯辰六害」/);
  assert.equal(rB.yongshenDecision.structureAdjusted, true);
  assert.deepEqual(rB.yongshenDecision.finalUseful, ["金", "木"]);
  assert.match(rB.yongshenDecision.structureCheckNote, /火.*換為金.*「金、木」/);
  // Sample B current dayun 甲寅 (木木) aligns with finalUseful [金, 木] -> 助用順行
  assert.match(rB.chapters.find((c) => c.key === "timing").body[0], /助用順行/);
});

test("調候輔助建議若落在忌神清單，同段必有明確調和句，且不含「本站取用次序」內部語氣", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 5, 1) });
  const eightPlusCharts = [
    ["A", sampleA],
    ["B", sampleB],
    ["C", sampleC],
    ["W_1992", { ...sampleA, year: 1992, month: 12, day: 10, hour: 16, minute: 30, gender: "male" }],
    ["S_1998", { ...sampleA, year: 1998, month: 6, day: 28, hour: 19, minute: 15, gender: "male" }],
    ["Sp_1984", { ...sampleA, year: 1984, month: 3, day: 8, hour: 9, minute: 40, gender: "male" }],
    ["Au_1978", { ...sampleA, year: 1978, month: 10, day: 12, hour: 11, minute: 0, gender: "male" }],
    ["Sp_1995", { ...sampleA, year: 1995, month: 4, day: 10, hour: 8, minute: 0, gender: "female" }],
    ["E1", sampleE1],
  ];
  const SUGGEST_PATTERNS = [
    ["木", /(?:宜取|首重|最重|宜先以|宜借|宜見)[^。]*?(?:木氣|疏通之木|木之條達|木)/],
    ["火", /(?:宜取|首重|最重|宜先以|宜借|宜見)[^。]*?(?:火氣|火意|微火|暖陽|烘暖|溫陽|升溫)/],
    ["土", /(?:宜取|首重|最重|宜先以|宜借|宜見)[^。]*?(?:土源|溫潤適中之土|厚土|固土)/],
    ["金", /(?:宜取|首重|最重|宜先以|宜借|宜見)[^。]*?(?:金氣|細金|清金)/],
    ["水", /(?:宜取|首重|最重|宜先以|宜借|宜見)[^。]*?(?:水氣|取水|清泉|甘霖|水潤|補水|淘洗)/],
  ];

  for (const [label, rec] of eightPlusCharts) {
    const chart = buildChart({ ...rec, question: "", locale: "zh-Hant" });
    const reading = buildBaziPaidReading(chart, "zh-Hant");
    const balance = reading.chapters.find((c) => c.key === "balance");
    const stepTwoPara = balance.body[1];
    assert.ok(!balance.body.join("").includes("本站取用次序"), `${label} contains internal wording 本站取用次序`);
    for (const [el, re] of SUGGEST_PATTERNS) {
      if (reading.yongshenDecision.finalDrain.includes(el) && re.test(stepTwoPara)) {
        assert.match(
          stepTwoPara,
          new RegExp(`惟[^。]*${el}[^。]*屬忌神`),
          `${label} recommends ${el} while ${el} is in finalDrain without reconciliation: ${stepTwoPara}`,
        );
      }
    }
    const han = countHan(renderFormal(rec, "zh-Hant").formalBody);
    assert.ok(han >= 1600 && han <= 2200, `${label} Han count ${han} out of [1600, 2200]`);
  }

  // Specific check for Sample B: 水 is in finalDrain, so reconciliation must appear right in stepTwoPara
  const rB = buildBaziPaidReading(buildChart({ ...sampleB, question: "", locale: "zh-Hant" }), "zh-Hant");
  assert.match(rB.chapters.find((c) => c.key === "balance").body[1], /惟水在本局屬忌神，只宜作少量調節輔助，不宜多用/);
});
