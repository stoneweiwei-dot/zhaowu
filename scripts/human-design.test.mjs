import assert from "node:assert/strict";
import test from "node:test";
import { getSyncAstronomy } from "../src/lib/qizheng/astronomy.ts";
import {
  BODY_ORDER,
  computeHumanDesignChart,
  HD_CENTERS,
  HD_CHANNELS,
  HD_MODERN_NOTICE_ZH,
  WHEEL_GATES,
} from "../src/lib/human-design/engine.ts";
import { buildHumanDesignPaidReading } from "../src/lib/human-design/paid-reading.ts";

const api = getSyncAstronomy();

const BANNED_TERMS = [
  // 其他系統用語
  "八字", "紫微", "七政", "四餘", "西洋占星", "印度占星", "一掌經", "六道",
  "日主", "用神", "四化", "大限", "十神", "宮位", "行運", "上升點", "九分盤",
  "生命靈數", "個人年",
  // 內部／開發語氣
  "本站", "本系統", "演算法", "尚未驗證", "TODO",
  // 恐嚇與保證詞
  "必", "一定", "注定", "大凶", "災難",
];

const STRICT_TRAD_ONLY = /[為與這會對說語詞讀寫記錄歷來後裡變動開關長線節點組處覺創發現實際穩紮準確認驗證據條約縮減總並僅從將當無幾單雙專學習積層獨難雜錯誤覆豐調養護顧讓給卻練壓體邊歸結構態勢質價觀範圍餘標籤簡慣責補貼預險驚亂煩協過達離斂細膩斷顯應帶進還優屬類區權導輪換載釋觸擊衝順運風熱財務職擴緩鬆緊繞彎圓傾聽議籌備醞釀隱畫劃訊彈築堅執競維續舊捨師啟療癒錨題擇經統傳轉環夠遠該適連遲輕終損歡樂愛願夢聲講談論問陰陽內鬧靜淨溫潔慮辦幫壞裝攤擺擔攬託賺賠綁鋒飽顆貫別門戶牆廳國鄉鎮徑橋雲霧葉樹種鳥魚龍馬豬雞晝們嗎囉兒隻項冊韻氣慾腦頭臉頸脈髮齒識聰鈍塗紛擾惱憂鬱悶懼厲惡醜澀鹹濃爛蕪寧齊華麗絕勝贏須憑審視聞嚐試尋趕領訓礪鍛鍊燒設銳盪佈鎖虛負綱繫張虧殘飛帳賬諮謹碼頻檯闊寬團頓幹勁揮夥釐軌絡賢獻輩萬眾勞費傷戀謀筆澤綿遷決乾濕暢礙昇興榮貴貧餓饑閒棲躍臥牽掛憶懷擁衛棄儲繩網絲縷塊頁殼鬚鬍額頰膽腸臟淚營兩儀偽側偵俠倆儉債償兌則刪劍縣參疊響園場壇墳壟墾報夾奪奮獎婦薑娛憲寶爾塵崗島嶺幣帥庫廟異繼憐掃揚擋揭攜攝撐晉曉暈術檔樓機橫畢匯漢湯溝沒測濟渦澱濾災煉紀納縱繪編罰聯脫藝薦獲雖規討許詳訴診謂資賦賴賽讚趙踐車較輔違選遞邏遺鄰鄭鐘針錢鏈錦間隨鳴鮮礎暫殺諾饋鍵擁贈訪誠課跡輯郵鑑閉閱隊陸韓駕鬥鵝黨齡綠藍銀駐併桿鋪騰擠撈攪攔撫撿鏡顛驅龜潛護軌軸鑰錶樑櫃枠採靈搖憊覽廣蒐丟倖僥勵嘗攏槓狹簽紙績繃腳諧貢貪軍邁釘鋸鑽闢驟蛻掙閘歲篩劇嘩悅憤懸拚搶渾湧燈篤織蘊詢誰誼譯賞週遊鑼閃]/;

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
  return union === 0 ? 0 : inter / union;
}

test("64 閘門輪盤、9 中心與 36 通道結構完整性", () => {
  assert.equal(WHEEL_GATES.length, 64);
  assert.equal(new Set(WHEEL_GATES).size, 64);
  assert.equal(WHEEL_GATES[0], 41);
  assert.equal(HD_CENTERS.length, 9);
  assert.equal(HD_CHANNELS.length, 36);
  assert.equal(new Set(HD_CHANNELS.map((c) => c.key)).size, 36);
  assert.equal(BODY_ORDER.length, 13);
});

test("公開計算器已知答案驗證：Ra Uru Hu、Barack Obama、Steve Jobs", () => {
  // Ra Uru Hu: 1948-04-09 00:05 EST (UTC-5) Montreal -> Manifestor / Splenic / 5/1
  const ra = computeHumanDesignChart(
    { year: 1948, month: 4, day: 9, hour: 0, minute: 5, timezone: "America/Toronto" },
    { astronomy: api },
  );
  assert.equal(ra.ready, true);
  assert.equal(ra.type, "manifestor");
  assert.equal(ra.authority, "splenic");
  assert.equal(ra.profile, "5/1");
  assert.equal(ra.definition, "single");
  assert.equal(ra.personality.Sun.gate, 51);
  assert.equal(ra.design.Sun.gate, 61);

  // Barack Obama: 1961-08-04 19:24 HST (UTC-10) Honolulu -> Projector / Emotional / 6/2
  const obama = computeHumanDesignChart(
    { year: 1961, month: 8, day: 4, hour: 19, minute: 24, timezone: "Pacific/Honolulu" },
    { astronomy: api },
  );
  assert.equal(obama.ready, true);
  assert.equal(obama.type, "projector");
  assert.equal(obama.authority, "emotional");
  assert.equal(obama.profile, "6/2");
  assert.equal(obama.definition, "single");
  assert.equal(obama.personality.Sun.gate, 33);
  assert.equal(obama.design.Sun.gate, 2);

  // Steve Jobs: 1955-02-24 19:15 PST (UTC-8) San Francisco -> Generator / Emotional / 6/3 / Split
  const jobs = computeHumanDesignChart(
    { year: 1955, month: 2, day: 24, hour: 19, minute: 15, timezone: "America/Los_Angeles" },
    { astronomy: api },
  );
  assert.equal(jobs.ready, true);
  assert.equal(jobs.type, "generator");
  assert.equal(jobs.authority, "emotional");
  assert.equal(jobs.profile, "6/3");
  assert.equal(jobs.definition, "split");
  assert.equal(jobs.personality.Sun.gate, 55);
  assert.equal(jobs.design.Sun.gate, 9);
});

test("缺出生時間不排人類圖並明確說明原因；夏令跳時／重疊時刻拒絕誤排", () => {
  const missing = computeHumanDesignChart(
    { year: 1990, month: 5, day: 17, timeUnknown: true, timezone: "Asia/Taipei" },
    { astronomy: api },
  );
  assert.equal(missing.ready, false);
  assert.equal(missing.reasonCode, "MISSING_BIRTH_TIME");
  assert.match(missing.messageZh, /未提供出生時間/);

  const gap = computeHumanDesignChart(
    { year: 2024, month: 3, day: 10, hour: 2, minute: 30, timezone: "America/New_York" },
    { astronomy: api },
  );
  assert.equal(gap.ready, false);
  assert.equal(gap.reasonCode, "AMBIGUOUS_OR_MISSING_DST");
});

test("付費正文 1,400–1,800 字、現代體系聲明、零禁用詞、零重複句、簡中與英文純淨度", () => {
  const cases = [
    ["Ra", { year: 1948, month: 4, day: 9, hour: 0, minute: 5, timezone: "America/Toronto" }],
    ["Obama", { year: 1961, month: 8, day: 4, hour: 19, minute: 24, timezone: "Pacific/Honolulu" }],
    ["Jobs", { year: 1955, month: 2, day: 24, hour: 19, minute: 15, timezone: "America/Los_Angeles" }],
    ["A", { year: 1990, month: 5, day: 17, hour: 14, minute: 30, timezone: "Asia/Taipei" }],
    ["B", { year: 1987, month: 11, day: 3, hour: 6, minute: 15, timezone: "Asia/Taipei" }],
  ];

  const readings = {};
  for (const [label, input] of cases) {
    const chart = computeHumanDesignChart(input, { astronomy: api });
    assert.equal(chart.ready, true, `${label} must compute`);
    const paid = buildHumanDesignPaidReading(chart, "zh-Hant");
    readings[label] = paid;
    assert.equal(paid.sections.length, 4);
    const han = countHan(bodyOnlyOf(paid));
    assert.equal(paid.hanCount, han);
    assert.ok(han >= 1400 && han <= 1800, `${label} Han count ${han} out of 1400-1800`);

    const text = fullTextOf(paid);
    assert.ok(text.includes(HD_MODERN_NOTICE_ZH), `${label} missing 1987 modern notice`);
    for (const term of BANNED_TERMS) {
      if (term === "一定") {
        assert.ok(!/(?<!單)一定/.test(text), `${label} contains banned term: 一定`);
      } else {
        assert.ok(!text.includes(term), `${label} contains banned term: ${term}`);
      }
    }
    const seen = new Set();
    for (const s of sentencesOf(text)) {
      assert.ok(!seen.has(s), `${label} duplicate sentence: ${s}`);
      seen.add(s);
    }

    const hans = buildHumanDesignPaidReading(chart, "zh-Hans");
    const hansText = fullTextOf(hans);
    const leak = hansText.match(STRICT_TRAD_ONLY);
    assert.equal(leak, null, `${label} zh-Hans leaked Traditional char: ${leak?.[0]}`);
    assert.ok(!hansText.includes("显着"), `${label} zh-Hans must use 显著`);
    assert.ok(!hansText.includes("计画"), `${label} zh-Hans must use 计划`);

    const en = buildHumanDesignPaidReading(chart, "en");
    assert.ok(!/\p{Script=Han}/u.test(fullTextOf(en)), `${label} en output must not leak Han`);
  }

  assert.ok(sharedRatio(fullTextOf(readings.Ra), fullTextOf(readings.Obama)) < 0.35);
  assert.ok(sharedRatio(fullTextOf(readings.Ra), fullTextOf(readings.Jobs)) < 0.35);
  assert.ok(sharedRatio(fullTextOf(readings.Obama), fullTextOf(readings.Jobs)) < 0.35);
});
