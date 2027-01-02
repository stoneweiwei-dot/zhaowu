/**
 * Pure Chinese star-destiny (七政四餘) interpretation tables for the paid reading.
 *
 * Guardrails:
 * - Traditional Chinese (Taiwan usage), Qizheng / Guolao lineage framing only.
 * - Zero Bazi, Zi Wei, or Indian astrology terminology.
 * - Chinese naming: 計都 = true north node (ji), 羅睺 = opposite point (luo).
 * - No unverified classical quotations, no fatalistic promises/threats (avoid 必/一定/注定/大凶/刑傷).
 * - No internal developer tone.
 */

import type { QizhengBodyKey } from "./engine";
import type { DignityKind, QizhengElement, RelationBucket } from "./mansions";

export const BODY_TRAIT: Record<QizhengBodyKey, {
  short: string;
  theme: string;
  directHint: string;
  retroHint: string;
}> = {
  sun: {
    short: "陽曜",
    theme: "主外顯氣度、行事擔當與公開定位",
    directHint: "光芒順勢外放，容易在明處承擔角色",
    retroHint: "內斂自省之象",
  },
  moon: {
    short: "陰曜",
    theme: "主內在感受、起居習慣與應機變化",
    directHint: "心緒隨境流轉，重視熟悉節奏與安頓感",
    retroHint: "情緒回看較深",
  },
  mercury: {
    short: "水曜",
    theme: "司思辨、文書往來與靈巧應對",
    directHint: "思路清晰外達，擅長迅速核對細節並調整說法",
    retroHint: "逆行讓思緒向內折返，話出口前常先在心中反覆校稿",
  },
  venus: {
    short: "金曜",
    theme: "司審美取捨、親和往來與資源協調",
    directHint: "待人接物重分寸與和諧，偏好穩妥舒服的合作感",
    retroHint: "逆行讓情感與標準更為內藏，多先觀察確認安心才表態",
  },
  mars: {
    short: "火曜",
    theme: "司決斷、衝勁與面對阻力時的反應",
    directHint: "遇到關鍵關口傾向直接推進，節奏明快且態度鮮明",
    retroHint: "逆行讓火氣先向內收斂，往往在心中反覆演練後才出手",
  },
  jupiter: {
    short: "木曜",
    theme: "司格局眼界、生長契機與長線培育",
    directHint: "機會多沿著學習、合作與視野拓展而逐步展開",
    retroHint: "逆行讓成長轉為回頭整理，常在沉澱與複盤後才顯現空間",
  },
  saturn: {
    short: "土曜",
    theme: "司節制、承擔與經得起時間檢驗的秩序",
    directHint: "行事重根基與分寸，願意用耐心交換長久穩固",
    retroHint: "逆行讓要求更偏向自我檢視，容易先把嚴格留給自己",
  },
  ji: {
    short: "土餘・北交點",
    theme: "司收束、沉澱與舊習的檢核整理",
    directHint: "按當日順行之勢，提醒在既有基礎上穩健清點、去蕪存菁",
    retroHint: "逆行之際更偏回頭審視舊結與牽掛，宜放慢腳步理清頭緒",
  },
  luo: {
    short: "火餘・對點",
    theme: "司銳氣、開張與突破慣性的動能",
    directHint: "按當日順行之勢，容易將注意力拉向新嘗試與明顯張力",
    retroHint: "逆行之際張力向內積蓄，先釐清界線再調整步調更為平穩",
  },
  bei: {
    short: "水餘・遠地點",
    theme: "司幽微感受、直覺變化與未明之處的體察",
    directHint: "順行緩推，常在安靜或細微處觸發靈感與情緒起伏",
    retroHint: "逆行時感受更顯內斂深沉",
  },
  ziqi: {
    short: "木餘・傳統虛點",
    theme: "司清和之氣、進修涵養與長線醞釀",
    directHint: "緩行如木之舒展，利於靜心累積學問與調和人情",
    retroHint: "緩行收束，宜重內在涵養",
  },
};

export const DIGNITY_DESC: Record<DignityKind, string> = {
  入廟: "坐歸本宮，主軸穩固而鮮明",
  同氣: "與宮主氣脈相投，長處容易呼應",
  得生: "得宮氣滋養，推進較為順手",
  洩氣: "本氣外放較多，回饋宜看長線",
  耗力: "需多費心照看環境，留意餘力分配",
  受制: "受宮主牽制，先立界線與緩衝更穩",
};

/**
 * Star-specific dignity nuance phrases (7 luminaries × 6 dignity states) so
 * two planets sharing the same dignity never repeat the identical clause.
 */
export const DIGNITY_BY_BODY: Record<
  "sun" | "moon" | "mercury" | "venus" | "mars" | "jupiter" | "saturn",
  Record<DignityKind, string>
> = {
  sun: {
    入廟: "正居陽曜本位，外在擔當與存在感渾厚自然",
    同氣: "明朗氣度與宮勢相應，站上檯面頗具說服力",
    得生: "能借周遭助力托舉光芒，承接要務不顯吃力",
    洩氣: "照拂他人心力頗多，記得留住自己的光芒餘裕",
    耗力: "光熱常須主動維繫場面，適時減量反而更能長久",
    受制: "外在規則對自我展現有約束，借明確分工更能發揮",
  },
  moon: {
    入廟: "正居陰曜本位，情緒安頓與起居適應頗為自在",
    同氣: "細膩感受與環境節拍合拍，容易找到舒適節奏",
    得生: "日常支持到位，心緒起伏有足夠的緩衝空間",
    洩氣: "感應環境容易耗神，規律作息有助收回專注力",
    耗力: "貼心照看外界之餘，更要照顧好自身的恢復時段",
    受制: "心境易受外部框架牽動，留出安靜獨處最能穩神",
  },
  mercury: {
    入廟: "正居水曜本位，條理梳理與資訊調度靈活俐落",
    同氣: "表達節奏跟環境相契，協調溝通往往抓得到重點",
    得生: "思考有充分脈絡可循，查證與學習都能事半功倍",
    洩氣: "念頭輸出密集，定期歸檔整理可避免思緒發散",
    耗力: "文書與溝通細節繁瑣，分清先後順序最省心力",
    受制: "表達偶感綁手綁腳，先把條件與事實對齊再開口",
  },
  venus: {
    入廟: "正居金曜本位，審美分寸與關係協調從容優雅",
    同氣: "價值觀與場域氣質相合，合作默契容易自然累積",
    得生: "人際與資源往來常帶善意，適合細水長流地耕耘",
    洩氣: "為了維持和諧容易多讓一步，說出底線反而更長久",
    耗力: "協調雙方期待頗費心思，清楚分工可減輕人情債",
    受制: "偏好與現實標準之間偶有拉扯，先確認共識再投入",
  },
  mars: {
    入廟: "正居火曜本位，行動果斷有力且攻堅效率突出",
    同氣: "衝勁與周遭步調同頻，遇關鍵轉折敢於正面破題",
    得生: "啟動後較容易接上援手，把銳氣用在刀口最見成效",
    洩氣: "精力傾注速度快，先設好休息節點能避免後段疲乏",
    耗力: "推進過程阻力較多，把大目標拆小逐步攻克更順手",
    受制: "急迫感遇上環境約束，先校準時機再發力反而省事",
  },
  jupiter: {
    入廟: "正居木曜本位，眼界開闊而長線布局根基紮實",
    同氣: "拓展方向與情境呼應，容易在熟悉領域放大影響力",
    得生: "學習與合作機緣綿延，順勢累積即可穩步成長",
    洩氣: "同時兼顧太多方向會稀釋力道，精簡主題更見分量",
    耗力: "要親自搭起框架與後盾，一步步驗證比倉促擴張妥當",
    受制: "願景常需經過制度核對，耐心打磨細節能讓空間變大",
  },
  saturn: {
    入廟: "正居土曜本位，承擔與節制皆得法度且耐得住時間考驗",
    同氣: "務實紀律與環境相襯，適合負責長期維穩的關鍵工程",
    得生: "穩健作風能換得信任與支持，越到後段越顯厚重",
    洩氣: "常默默扛下多餘責任，適度交辦才能維持穩定續航",
    耗力: "需反覆補位與校核細節，留好彈性緩衝可減低緊繃感",
    受制: "外部變化打亂固有步調時，守住核心原則其餘順勢調整",
  },
};

export const PALACE_SCENE: Record<string, string> = {
  子: "沉潛規劃與內在底蘊",
  丑: "踏實築基與長期責任",
  寅: "開路啟動與視野伸展",
  卯: "直斷推進與鋒芒試煉",
  辰: "秩序審視與資源衡量",
  巳: "靈活應變與細節疏通",
  午: "公開展現與主軸承擔",
  未: "日常照護與情緒安頓",
  申: "資訊交流與機巧調度",
  酉: "分寸修飾與合作協調",
  戌: "耐力守成與界線確立",
  亥: "包容醞釀與遠景構思",
};

export const ELEMENT_TEMPERAMENT: Record<QizhengElement, string> = {
  木: "著重生長、條達與留出彈性空間",
  火: "著重明朗、熱忱與當下表態的溫度",
  土: "著重承載、邊界與把事落實的厚度",
  金: "著重標準、分寸與去蕪存菁的判斷",
  水: "著重體察、滲透與順勢轉圜的靈巧",
};

export const RELATION_MEANING: Record<RelationBucket, { label: string; hint: string }> = {
  生我: { label: "生我（恩）", hint: "帶有滋養與提攜之義，逢之較易借力" },
  剋我: { label: "剋我（難）", hint: "帶來規矩檢核與阻力感，宜穩住節奏應對" },
  我剋: { label: "我剋", hint: "代表需費神掌控或主動調理的領域" },
  我生: { label: "我生", hint: "象徵心力與才思的自然輸出方向" },
  同我: { label: "同我", hint: "氣質相近易共振，也容易放大相似慣性" },
};

export const MANSION_GROUP_TONE: Record<"東方青龍" | "北方玄武" | "西方白虎" | "南方朱雀", string> = {
  東方青龍: "帶生發舒展之象，重起步與開局秩序",
  北方玄武: "帶沉潛蓄藏之象，重內斂與長線底蘊",
  西方白虎: "帶收斂立界之象，重紀律與實務判斷",
  南方朱雀: "帶明朗顯發之象，重表達與外在照應",
};

/** 28 mansion imagery tags (modern descriptive Chinese star-destiny phrasing, zero fabricated quotes). */
export const MANSION_IMAGE: Record<string, string> = {
  角: "主開端定調，氣勢爽朗利於起局立矩",
  亢: "主挺立守格，行事注重體面與秩序分寸",
  氐: "主紮根安基，偏向穩妥承接與長期經營",
  房: "主聚斂守室，重歸屬感與內部協調",
  心: "主察微領眾，對核心信念與真誠度敏感",
  尾: "主續力延伸，遇到考驗仍具後勁與耐性",
  箕: "主篩揚流通，善於整理雜訊並帶動交換",
  斗: "主衡量承載，習慣先盤算資源再做決斷",
  牛: "主負重勤懇，重實績累積而不愛空談",
  女: "主細作巧思，重視流程細節與日常維護",
  虛: "主留白澄思，需要安靜獨處以重整方向",
  危: "主居高望遠，對變化與警訊反應靈敏",
  室: "主修繕築宅，看重架構完整與長遠安頓",
  壁: "主藏書文理，偏向條理歸納與知識積累",
  奎: "主脈絡規劃，善於把零散構想排成章法",
  婁: "主收束匯集，偏重凝聚資源與篩選同道",
  胃: "主儲養備用，重視穩定供給與後勤保障",
  昴: "主警醒察勢，對氣氛轉換與時機節奏敏感",
  畢: "主網羅承接，能兼顧多項細節而少遺漏",
  觜: "主斟酌言語，開口前常先衡量分寸與時宜",
  參: "主果敢權衡，面對轉折懂得取捨先後",
  井: "主規矩澄清，行事講求井然條理與界線",
  鬼: "主守望照看，重責任承擔與內在安定",
  柳: "主柔中帶韌，善於借圓融手腕調和阻力",
  星: "主明朗顯露，注重原則立場與清晰表達",
  張: "主鋪陳延展，擅長放大格局與組織協調",
  翼: "主羽翼開展，重跨界聯繫與表達感染力",
  軫: "主行遠載物，偏向穩步推進與收尾交代",
};

export const SURPLUS_CO_PALACE_TONE: Record<"ji" | "luo" | "bei" | "ziqi", { together: string; alone: string }> = {
  ji: {
    together: "將舊課題與細部核對的力道壓實到該宮",
    alone: "獨駐時偏向在背景裡靜靜收斂多餘枝節",
  },
  luo: {
    together: "易為同宮曜星添上推進張力與鮮明個性",
    alone: "獨駐時常提醒在該領域主動拉開新局",
  },
  bei: {
    together: "讓同宮事務更仰賴直覺體察與情緒安頓",
    alone: "獨駐時多在獨處思緒與細微反應中起作用",
  },
  ziqi: {
    together: "為同宮曜星多添一層緩衝、涵養與學習視野",
    alone: "獨駐時宜將此宮當作長期修習與積蓄之處",
  },
};
