import assert from "node:assert/strict";
import test from "node:test";
import { calculateLifeNumber } from "../src/lib/numerology.ts";
import {
  buildNumerologyPaidReading,
  calculateBirthdayNumber,
  calculatePersonalYear,
  calculatePinnaclesAndChallenges,
  METHOD_DISCLOSURE_ZH,
} from "../src/lib/numerology/paid-reading.ts";

const BANNED_TERMS = [
  // 其他系統用語
  "八字", "紫微", "七政", "四餘", "西洋占星", "印度占星", "一掌經", "六道",
  "日主", "用神", "四化", "大限", "上升點", "九分盤", "宮位", "行運", "相位",
  // 內部／開發語氣
  "本站", "本系統", "演算法", "尚未驗證", "TODO", "referenceYear",
  // 恐嚇與保證詞
  "必", "一定", "注定", "大凶", "災難",
  // 姓名數詞彙
  "命運數", "靈魂數", "人格數", "姓名靈數",
];

const BANNED_EN_TAGS = [
  "Pythagorean", "Pinnacle", "Challenge", "Personal Year", "Life Path", "Birthday", "Master Number",
];

const STRICT_TRAD_ONLY = /[為與這會對說語詞讀寫記錄歷來後裡變動開關長線節點組處覺創發現實際穩紮準確認驗證據條約縮減總並僅從將當著無幾單雙專學習積層獨難雜錯誤覆豐調養護顧讓給卻練壓體邊歸結構態勢質價觀範圍餘標籤簡慣責補貼預險驚亂煩協過達離斂細膩斷顯應帶進還優屬類區權導輪換載釋觸擊衝順運風熱財務職擴緩鬆緊繞彎圓傾聽議籌備醞釀隱畫劃訊彈築堅執競維續舊捨師啟療癒錨題擇經統傳轉環夠遠該適連遲輕終損歡樂愛願夢聲講談論問陰陽內鬧靜淨溫潔慮辦幫壞裝攤擺擔攬託賺賠綁鋒飽顆貫別門戶牆廳國鄉鎮徑橋雲霧葉樹種鳥魚龍馬豬雞晝們嗎囉兒隻項冊韻氣慾腦頭臉頸脈髮齒識聰鈍塗紛擾惱憂鬱悶懼厲惡醜澀鹹濃爛蕪寧齊華麗絕勝贏須憑審視聞嚐試尋趕領訓礪鍛鍊燒設銳盪佈鎖虛負綱繫張虧殘飛帳賬諮謹碼頻檯闊寬團頓幹勁揮夥釐軌絡賢獻輩萬眾勞費傷戀謀筆澤綿遷決乾濕暢礙昇興榮貴貧餓饑閒棲躍臥牽掛憶懷擁衛棄儲繩網絲縷塊頁殼鬚鬍額頰膽腸臟淚營兩儀偽側偵俠倆儉債償兌則刪劍縣參疊響園場壇墳壟墾報夾奪奮獎婦薑娛憲寶爾塵崗島嶺幣帥庫廟異繼憐掃揚擋揭攜攝撐晉曉暈術檔樓機橫畢匯漢湯溝沒測濟渦澱濾災煉紀納縱繪編罰聯脫藝薦獲雖規討許詳訴診謂資賦賴賽讚趙踐車較輔違選遞邏遺鄰鄭鐘針錢鏈錦間隨鳴鮮礎暫殺諾饋鍵擁贈訪誠課跡輯郵鑑閉閱隊陸韓駕鬥鵝黨齡綠藍銀駐併桿鋪騰擠撈攪攔撫撿鏡顛驅龜潛護軌軸鑰錶樑櫃枠採靈搖憊覽廣蒐丟倖僥勵嘗攏槓狹簽紙績繃腳諧貢貪軍邁釘鋸鑽闢驟]/;

function fullTextOf(reading) {
  return reading.sections
    .map((s) => [s.title, s.body, s.highlight, s.caution, s.action].join("\n"))
    .join("\n");
}

function bodyOnlyOf(reading) {
  return reading.sections
    .map((s) => `${s.body}${s.highlight}${s.caution}${s.action}`)
    .join("");
}

function countHan(text) {
  return (text.match(/\p{Script=Han}/gu) ?? []).length;
}

function sentencesOf(text) {
  return text
    .split(/[。！？；\n]/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6);
}

function sharedRatio(aText, bText) {
  const aSet = new Set(sentencesOf(aText));
  const bSet = new Set(sentencesOf(bText));
  let inter = 0;
  for (const s of aSet) {
    if (bSet.has(s)) inter += 1;
  }
  const union = aSet.size + bSet.size - inter;
  return { inter, union, ratio: union === 0 ? 0 : inter / union };
}

test("生命路徑數維持既有規則（含 11／22／33 大師數測例）", () => {
  assert.equal(calculateLifeNumber(2000, 1, 8).number, 11);
  assert.equal(calculateLifeNumber(1990, 1, 2).number, 22);
  assert.equal(calculateLifeNumber(1990, 5, 18).number, 33);
  assert.equal(calculateLifeNumber(1990, 5, 17).number, 5);
  assert.equal(calculateLifeNumber(1990, 6, 16).number, 5);
  assert.equal(calculateLifeNumber(1987, 11, 3).number, 3);
  assert.equal(calculateLifeNumber(1992, 12, 10).number, 7);
});

test("生日數計算（含 11、22、29→11、一般日期）", () => {
  const b11 = calculateBirthdayNumber(11);
  assert.equal(b11.number, 11);
  assert.equal(b11.single, 2);
  assert.equal(b11.isMaster, true);

  const b22 = calculateBirthdayNumber(22);
  assert.equal(b22.number, 22);
  assert.equal(b22.single, 4);
  assert.equal(b22.isMaster, true);

  const b29 = calculateBirthdayNumber(29);
  assert.equal(b29.rawDay, 29);
  assert.equal(b29.number, 11);
  assert.equal(b29.single, 2);
  assert.equal(b29.isMaster, true);

  const b17 = calculateBirthdayNumber(17);
  assert.equal(b17.number, 8);
  assert.equal(b17.isMaster, false);
  assert.deepEqual(b17.compoundDigits, [1, 7]);

  const b3 = calculateBirthdayNumber(3);
  assert.equal(b3.number, 3);
  assert.equal(b3.compoundDigits, null);
});

test("個人年（固定 referenceYear=2027）與四段高峰／挑戰計算驗證", () => {
  // Sample A: 1990-05-17 -> m=5, d=8, y(1990)=1, lp=5, ref2027=2
  const pyA = calculatePersonalYear(5, 17, 2027);
  assert.equal(pyA.monthReduced, 5);
  assert.equal(pyA.dayReduced, 8);
  assert.equal(pyA.yearReduced, 2);
  assert.equal(pyA.sum, 15);
  assert.equal(pyA.number, 6);

  const cycA = calculatePinnaclesAndChallenges(1990, 5, 17, 2027);
  assert.equal(cycA.firstEndAge, 31); // 36 - 5
  assert.deepEqual(cycA.pinnacles, [4, 9, 4, 6]);
  assert.deepEqual(cycA.challenges, [3, 7, 4, 4]);
  assert.equal(cycA.age, 37);
  assert.equal(cycA.currentStage.index, 2);
  assert.equal(cycA.currentStage.ageRangeLabel, "32–40 歲");

  // Zero challenge case: 1992-12-10 -> m=3, d=1, y=3 -> C=[2,2,0,0], P=[4,4,8,6]
  const cycC = calculatePinnaclesAndChallenges(1992, 12, 10, 2027);
  assert.equal(cycC.firstEndAge, 29); // 36 - 7
  assert.deepEqual(cycC.pinnacles, [4, 4, 8, 6]);
  assert.deepEqual(cycC.challenges, [2, 2, 0, 0]);
  assert.equal(cycC.currentStage.index, 2);

  // Master pinnacle 11 & 22 case: 1991-02-09 -> m=2, d=9, y=2 -> P1=11, P2=11, P3=22, P4=4; C=[7,7,0,0]
  const cycM = calculatePinnaclesAndChallenges(1991, 2, 9, 2027);
  assert.deepEqual(cycM.pinnacles, [11, 11, 22, 4]);
  assert.deepEqual(cycM.challenges, [7, 7, 0, 0]);
  const rM = buildNumerologyPaidReading({ year: 1991, month: 2, day: 9 }, { referenceYear: 2027 });
  assert.match(fullTextOf(rM), /全數選擇與自我定錨的課題/);
  assert.match(fullTextOf(rM), /大師高峰/);
});

test("同生命路徑不同生日對照（1990-05-17 vs 1990-06-16，皆為 5 號）", () => {
  const r1 = buildNumerologyPaidReading({ year: 1990, month: 5, day: 17 }, { referenceYear: 2027 });
  const r2 = buildNumerologyPaidReading({ year: 1990, month: 6, day: 16 }, { referenceYear: 2027 });

  assert.equal(r1.lifePath.number, 5);
  assert.equal(r2.lifePath.number, 5);
  assert.notEqual(r1.birthday.number, r2.birthday.number);
  assert.notDeepEqual(r1.cycles.pinnacles, r2.cycles.pinnacles);
  assert.notDeepEqual(r1.cycles.challenges, r2.cycles.challenges);

  // 四章正文皆必須有實質差異（含同為個人年 6 的第三章）
  for (let i = 0; i < 4; i += 1) {
    assert.notEqual(r1.sections[i].body, r2.sections[i].body, `section ${i + 1} body must differ`);
  }
  const sim = sharedRatio(fullTextOf(r1), fullTextOf(r2));
  assert.ok(sim.ratio < 0.35, `same-LP pair similarity too high: ${(sim.ratio * 100).toFixed(1)}%`);
});

test("三盤變異度、字數區間、禁用詞、零英文標籤、現代方法聲明與重複句檢查", () => {
  const sampleA = buildNumerologyPaidReading({ year: 1990, month: 5, day: 17 }, { referenceYear: 2027 });
  const sampleB = buildNumerologyPaidReading({ year: 1987, month: 11, day: 3 }, { referenceYear: 2027 });
  const sampleC = buildNumerologyPaidReading({ year: 1992, month: 12, day: 10 }, { referenceYear: 2027 });

  for (const [label, r] of [["A", sampleA], ["B", sampleB], ["C", sampleC]]) {
    assert.equal(r.sections.length, 4, `${label} must have 4 sections`);
    const han = countHan(bodyOnlyOf(r));
    assert.equal(r.hanCount, han);
    assert.ok(han >= 1200 && han <= 1600, `Sample ${label} Han count ${han} out of 1200-1600`);

    const text = fullTextOf(r);
    assert.ok(text.includes(METHOD_DISCLOSURE_ZH), `Sample ${label} missing exact method disclosure`);
    assert.match(text, /現代畢達哥拉斯派生命靈數方法，並非傳統古籍命理/);

    for (const term of BANNED_TERMS) {
      assert.ok(!text.includes(term), `Sample ${label} contains banned term: ${term}`);
    }
    for (const tag of BANNED_EN_TAGS) {
      assert.ok(!text.toLowerCase().includes(tag.toLowerCase()), `Sample ${label} leaks English tag: ${tag}`);
    }
    assert.ok(!/[A-Za-z]/.test(text), `Sample ${label} leaks ASCII letters in Chinese prose`);

    // Check zero duplicate long sentences inside a single reading
    const sents = sentencesOf(text);
    const seen = new Set();
    for (const s of sents) {
      assert.ok(!seen.has(s), `Sample ${label} duplicate sentence: ${s}`);
      seen.add(s);
    }
  }

  const simAB = sharedRatio(fullTextOf(sampleA), fullTextOf(sampleB));
  const simAC = sharedRatio(fullTextOf(sampleA), fullTextOf(sampleC));
  const simBC = sharedRatio(fullTextOf(sampleB), fullTextOf(sampleC));
  assert.ok(simAB.ratio < 0.35, `A vs B shared ratio ${(simAB.ratio * 100).toFixed(1)}% >= 35%`);
  assert.ok(simAC.ratio < 0.35, `A vs C shared ratio ${(simAC.ratio * 100).toFixed(1)}% >= 35%`);
  assert.ok(simBC.ratio < 0.35, `B vs C shared ratio ${(simBC.ratio * 100).toFixed(1)}% >= 35%`);
});

test("簡體與英文語系輸出純淨度檢查（含廣域抽樣、零繁體漏轉、零英文漢字洩漏）", () => {
  const sweep = [
    { year: 1990, month: 5, day: 17 },
    { year: 1987, month: 11, day: 3 },
    { year: 1992, month: 12, day: 10 },
    { year: 1990, month: 6, day: 16 },
    { year: 1991, month: 2, day: 9 },
    { year: 2000, month: 1, day: 8 },
    { year: 1990, month: 1, day: 2 },
    { year: 1990, month: 5, day: 18 },
    { year: 1985, month: 11, day: 22 },
    { year: 1988, month: 8, day: 11 },
    { year: 1990, month: 5, day: 29 },
  ];
  for (let y = 1974; y <= 2002; y += 4) {
    for (let m = 1; m <= 12; m += 3) {
      for (let d = 1; d <= 26; d += 5) {
        sweep.push({ year: y, month: m, day: d });
      }
    }
  }
  for (const birth of sweep) {
    const hans = buildNumerologyPaidReading(birth, { referenceYear: 2027, locale: "zh-Hans" });
    const hansText = fullTextOf(hans);
    const leak = hansText.match(STRICT_TRAD_ONLY);
    assert.equal(leak, null, `${birth.year}-${birth.month}-${birth.day} zh-Hans leaked Traditional char: ${leak?.[0]}`);
    assert.ok(!hansText.includes("显着"), "zh-Hans must use 显著");
    assert.ok(!hansText.includes("透过"), "zh-Hans must use 通过");
    assert.ok(!hansText.includes("计画"), "zh-Hans must use 计划");
    assert.ok(!/[A-Za-z]/.test(hansText), "zh-Hans must not leak ASCII letters");

    const en = buildNumerologyPaidReading(birth, { referenceYear: 2027, locale: "en" });
    const enText = fullTextOf(en);
    assert.ok(!/\p{Script=Han}/u.test(enText), "en output must not leak Han characters");
    assert.match(enText, /modern Pythagorean numerology method, not a classical ancient text/);
  }
});
