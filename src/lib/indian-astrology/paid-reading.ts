/**
 * Rule-driven Parashari Jyotish paid reading & Yoga detector.
 *
 * Yoga definitions (explicit, deterministic, directly testable):
 * - Yoga Karaka: a single classical planet owning BOTH a non-1 kendra (4, 7, 10)
 *   AND a non-1 trikona (5, 9) counted from Lagna.
 * - Raja Yoga: a kendra lord (1, 4, 7, 10) and a trikona lord (1, 5, 9) that are
 *   DISTINCT planets and are associated by conjunction (same sign) OR Parivartana
 *   (mutual sign exchange: lord A sits in a sign owned by lord B and vice versa).
 *   House-1 lord alone never counts because it owns both 1st kendra & 1st trikona.
 * - Dhana Yoga: a wealth lord (2 or 11) and a trikona lord (1, 5, 9) that are
 *   DISTINCT planets associated by conjunction OR Parivartana.
 * - Gajakesari Yoga: Jupiter occupies a kendra (1, 4, 7, 10) counted from Moon's sign.
 * - Neecha Bhanga (cancellation of debilitation): a classical planet sits in its
 *   debilitation sign AND meets at least one of:
 *     (1) the lord of the debilitation sign sits in a kendra from Lagna or Moon;
 *     (2) the planet exalted in that debilitation sign sits in a kendra from Lagna or Moon;
 *     (3) the debilitated planet's dispositor (lord of the debilitation sign) is
 *         conjunct with it OR in Parivartana with it.
 *
 * Guardrails:
 * - Pure Parashari terms (Sanskrit terms glossed in Traditional Chinese on first use).
 * - Zero Western pop-astrology (no 相位/Placidus/元素星座性格) or Chinese astrology terms.
 * - Zero internal/developer tone, zero fatalistic threats/guarantees (avoid 必/一定/注定/大凶/剋夫/短命).
 */

import type { Locale } from "@/lib/i18n";
import { toSimplifiedCustomerText } from "@/lib/report/reading-locale";
import type {
  ClassicalGraha,
  Graha,
  JyotishChartResult,
  ZodiacSign,
} from "./parashari-engine";
import { CLASSICAL_GRAHAS, GRAHAS } from "./parashari-engine";
import type { ReadingUnit } from "./parashari-report";
import {
  DEBILITATION_SIGN,
  DIGNITY_EN,
  DIGNITY_LABEL,
  getParashariDignity,
  GRAHA_THEME,
  GRAHA_ZH,
  HOUSE_SCENE,
  NAKSHATRA_ZH,
  SIGN_EN,
  SIGN_EXALTED_PLANET,
  SIGN_LORDS,
  SIGN_TRAIT,
  SIGN_ZH,
} from "./paid-reading-rules";

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const houseFrom = (sign: ZodiacSign, origin: ZodiacSign) => mod12(sign - origin) + 1;
const signOfHouse = (lagna: ZodiacSign, house: number) => mod12(lagna + house - 1) as ZodiacSign;
const isKendra = (h: number) => h === 1 || h === 4 || h === 7 || h === 10;

export type YogaAssociation = "合相（同座）" | "Parivartana（互換星座）";

export type RajaYogaMatch = {
  kendraHouse: number;
  trikonaHouse: number;
  planetA: ClassicalGraha;
  planetB: ClassicalGraha;
  via: YogaAssociation;
};

export type DhanaYogaMatch = {
  wealthHouse: 2 | 11;
  trikonaHouse: 1 | 5 | 9;
  planetA: ClassicalGraha;
  planetB: ClassicalGraha;
  via: YogaAssociation;
};

export type NeechaBhangaMatch = {
  planet: ClassicalGraha;
  sign: ZodiacSign;
  reasons: Array<1 | 2 | 3>;
  reasonDetails: string[];
};

export type YogaReport = {
  yogaKaraka: { planet: ClassicalGraha; houses: number[] }[];
  rajaYogas: RajaYogaMatch[];
  dhanaYogas: DhanaYogaMatch[];
  gajakesari: { present: boolean; houseFromMoon: number };
  neechaBhangas: NeechaBhangaMatch[];
  hasAny: boolean;
};

function ownedHouses(planet: ClassicalGraha, lagna: ZodiacSign): number[] {
  const out: number[] = [];
  for (let h = 1; h <= 12; h += 1) {
    if (SIGN_LORDS[signOfHouse(lagna, h)] === planet) out.push(h);
  }
  return out;
}

function isAssociated(
  a: ClassicalGraha,
  b: ClassicalGraha,
  positions: Record<Graha, ZodiacSign>,
): YogaAssociation | null {
  if (a === b) return null;
  const sa = positions[a];
  const sb = positions[b];
  if (sa === sb) return "合相（同座）";
  if (SIGN_LORDS[sa] === b && SIGN_LORDS[sb] === a) return "Parivartana（互換星座）";
  return null;
}

const fmtVia = (v: YogaAssociation) => (v.startsWith("P") ? ` ${v}` : v);

export function detectParashariYogas(
  positions: Record<Graha, ZodiacSign>,
  lagna: ZodiacSign,
): YogaReport {
  const lordOf = (h: number) => SIGN_LORDS[signOfHouse(lagna, h)];

  // 1) Yoga Karaka: single planet owning both a non-1 kendra (4,7,10) and non-1 trikona (5,9)
  const yogaKaraka: YogaReport["yogaKaraka"] = [];
  for (const p of CLASSICAL_GRAHAS) {
    const hs = ownedHouses(p, lagna);
    const hasK = hs.some((h) => h === 4 || h === 7 || h === 10);
    const hasT = hs.some((h) => h === 5 || h === 9);
    if (hasK && hasT) yogaKaraka.push({ planet: p, houses: hs });
  }

  // 2) Raja Yoga: distinct kendra lord (1,4,7,10) + trikona lord (1,5,9) linked by conjunction or Parivartana
  const rajaSeen = new Set<string>();
  const rajaYogas: RajaYogaMatch[] = [];
  for (const kh of [1, 4, 7, 10]) {
    for (const th of [1, 5, 9]) {
      const a = lordOf(kh);
      const b = lordOf(th);
      const via = isAssociated(a, b, positions);
      if (!via) continue;
      const key = [a, b].sort().join("+");
      if (rajaSeen.has(key)) continue;
      rajaSeen.add(key);
      rajaYogas.push({ kendraHouse: kh, trikonaHouse: th, planetA: a, planetB: b, via });
    }
  }

  // 3) Dhana Yoga: distinct wealth lord (2,11) + trikona lord (1,5,9) linked by conjunction or Parivartana
  const dhanaSeen = new Set<string>();
  const dhanaYogas: DhanaYogaMatch[] = [];
  for (const wh of [2, 11] as const) {
    for (const th of [1, 5, 9] as const) {
      const a = lordOf(wh);
      const b = lordOf(th);
      const via = isAssociated(a, b, positions);
      if (!via) continue;
      const key = [a, b].sort().join("+");
      if (dhanaSeen.has(key)) continue;
      dhanaSeen.add(key);
      dhanaYogas.push({ wealthHouse: wh, trikonaHouse: th, planetA: a, planetB: b, via });
    }
  }

  // 4) Gajakesari Yoga: Jupiter in a kendra (1,4,7,10) counted from Moon
  const houseFromMoon = houseFrom(positions.Jupiter, positions.Moon);
  const gajakesari = { present: isKendra(houseFromMoon), houseFromMoon };

  // 5) Neecha Bhanga (conditions 1, 2, 3)
  const moonSign = positions.Moon;
  const neechaBhangas: NeechaBhangaMatch[] = [];
  for (const p of CLASSICAL_GRAHAS) {
    const sign = positions[p];
    if (DEBILITATION_SIGN[p] !== sign) continue;
    const reasons: Array<1 | 2 | 3> = [];
    const reasonDetails: string[] = [];

    const debLord = SIGN_LORDS[sign];
    const debLordFromLagna = houseFrom(positions[debLord], lagna);
    const debLordFromMoon = houseFrom(positions[debLord], moonSign);
    if (isKendra(debLordFromLagna) || isKendra(debLordFromMoon)) {
      reasons.push(1);
      reasonDetails.push(
        `條件 (1) 落陷座主${GRAHA_ZH[debLord]}落${isKendra(debLordFromLagna) ? `上升第 ${debLordFromLagna} 宮` : `月亮起第 ${debLordFromMoon} 宮`}（Kendra）`,
      );
    }

    const exaltedInSign = SIGN_EXALTED_PLANET[sign];
    if (exaltedInSign) {
      const exFromLagna = houseFrom(positions[exaltedInSign], lagna);
      const exFromMoon = houseFrom(positions[exaltedInSign], moonSign);
      if (isKendra(exFromLagna) || isKendra(exFromMoon)) {
        reasons.push(2);
        reasonDetails.push(
          `條件 (2) 該座入廟星${GRAHA_ZH[exaltedInSign]}落${isKendra(exFromLagna) ? `上升第 ${exFromLagna} 宮` : `月亮起第 ${exFromMoon} 宮`}（Kendra）`,
        );
      }
    }

    const assoc = isAssociated(p, debLord, positions);
    if (assoc) {
      reasons.push(3);
      reasonDetails.push(`條件 (3) 與定位星${GRAHA_ZH[debLord]}呈${fmtVia(assoc)}`);
    }

    if (reasons.length) {
      neechaBhangas.push({ planet: p, sign, reasons, reasonDetails });
    }
  }

  const hasAny = yogaKaraka.length > 0 || rajaYogas.length > 0 || dhanaYogas.length > 0 || gajakesari.present || neechaBhangas.length > 0;
  return { yogaKaraka, rajaYogas, dhanaYogas, gajakesari, neechaBhangas, hasAny };
}

const EXTRA_HANS: Array<[string, string]> = [
  ["宮", "宫"], ["盤", "盘"], ["座", "座"], ["陽", "阳"], ["陰", "阴"],
  ["廟", "庙"], ["羅", "罗"], ["計", "计"], ["氣", "气"], ["運", "运"],
  ["歲", "岁"], ["時", "时"], ["動", "动"], ["轉", "转"], ["變", "变"],
  ["節", "节"], ["點", "点"], ["組", "组"], ["體", "体"], ["調", "调"],
  ["穩", "稳"], ["養", "养"], ["壓", "压"], ["實", "实"], ["處", "处"],
  ["際", "际"], ["覺", "觉"], ["讓", "让"], ["與", "与"], ["為", "为"],
  ["個", "个"], ["這", "这"], ["會", "会"], ["對", "对"], ["來", "来"],
  ["見", "见"], ["說", "说"], ["長", "长"], ["經", "经"], ["機", "机"],
  ["開", "开"], ["關", "关"], ["準", "准"], ["斷", "断"], ["顯", "显"],
  ["應", "应"], ["帶", "带"], ["進", "进"], ["協", "协"], ["過", "过"],
  ["達", "达"], ["離", "离"], ["斂", "敛"], ["細", "细"], ["靈", "灵"],
  ["專", "专"], ["學", "学"], ["習", "习"], ["積", "积"], ["層", "层"],
  ["獨", "独"], ["難", "难"], ["雙", "双"], ["書", "书"], ["號", "号"],
  ["擇", "择"], ["檢", "检"], ["確", "确"], ["認", "认"], ["頭", "头"],
  ["緒", "绪"], ["緣", "缘"], ["勢", "势"], ["質", "质"], ["邊", "边"],
  ["歸", "归"], ["護", "护"], ["顧", "顾"], ["曆", "历"], ["牡羊", "白羊"],
  ["蠍", "蝎"], ["獅", "狮"], ["處女", "处女"], ["魚", "鱼"], ["華", "华"],
  ["財", "财"], ["業", "业"], ["親", "亲"], ["侶", "侣"], ["價", "价"],
  ["擇", "择"], ["觀", "观"], ["傳", "传"], ["統", "统"], ["範", "范"],
  ["圍", "围"], ["餘", "余"], ["據", "据"], ["標", "标"], ["籤", "签"],
  ["繞", "绕"], ["紮", "扎"], ["豐", "丰"], ["韻", "韵"], ["團", "团"],
  ["頓", "顿"], ["揮", "挥"], ["週", "周"], ["軌", "轨"], ["幹", "干"],
  ["釐", "厘"], ["顆", "颗"], ["夥", "伙"], ["軸", "轴"], ["樹", "树"],
  ["脈", "脉"], ["絡", "络"], ["憑", "凭"], ["輩", "辈"], ["馬", "马"],
  ["賢", "贤"], ["獻", "献"], ["膩", "腻"], ["闊", "阔"], ["驟", "骤"],
  ["勁", "劲"], ["頻", "频"], ["檯", "台"], ["寬", "宽"], ["鍊", "炼"],
  ["謹", "谨"], ["碼", "码"], ["嘗", "尝"], ["蕪", "芜"], ["歷", "历"],
  ["銳", "锐"], ["尋", "寻"], ["盪", "荡"], ["佈", "布"], ["鎖", "锁"],
  ["擔綱", "担纲"], ["顯著", "显著"], ["显着", "显著"], ["透過", "通过"],
  ["樞紐", "枢纽"], ["牽扯", "牵扯"], ["細膩", "细腻"], ["釐清", "厘清"],
  ["貫", "贯"], ["虛", "虚"], ["透过", "通过"],
  ["安頓", "安顿"], ["雙軌", "双轨"], ["長輩", "长辈"], ["才幹", "才干"],
  ["合夥", "合伙"], ["主軸", "主轴"], ["建樹", "建树"], ["脈絡", "脉络"],
];

function toHans(text: string): string {
  let out = toSimplifiedCustomerText(text);
  for (const [s, d] of EXTRA_HANS) out = out.replaceAll(s, d);
  return out;
}

function fmtSign(s: ZodiacSign): string {
  return `${SIGN_ZH[s]}座`;
}

function fmtDignityParen(g: Graha, s: ZodiacSign): string {
  const d = getParashariDignity(g, s);
  if (!d || d === "中性") return "";
  return `（${DIGNITY_LABEL[d]}）`;
}

function fmtLagneshDignityClause(g: Graha, s: ZodiacSign): string {
  const d = getParashariDignity(g, s);
  if (!d || d === "中性") return "力量平穩，無明顯廟陷偏向";
  return `狀態為${DIGNITY_LABEL[d]}`;
}

function dignityHint(g: Graha, s: ZodiacSign): string {
  const d = getParashariDignity(g, s);
  if (!d) return GRAHA_THEME[g].steady;
  if (d === "入廟" || d === "本垣") return GRAHA_THEME[g].strong;
  if (d === "落陷") return GRAHA_THEME[g].weak;
  return GRAHA_THEME[g].steady;
}

function lordPairRelation(
  a: Graha,
  b: Graha,
  positions: Record<Graha, ZodiacSign>,
  lagna: ZodiacSign,
  pairLabel = "兩者",
): string {
  if (a === b) return `${pairLabel}同由${GRAHA_ZH[a]}主導，主題高度集中`;
  const sa = positions[a];
  const sb = positions[b];
  if (sa === sb) return `${GRAHA_ZH[a]}與${GRAHA_ZH[b]}同座合相，兩股議題會同步放大`;
  const isClassA = a !== "Rahu" && a !== "Ketu";
  const isClassB = b !== "Rahu" && b !== "Ketu";
  if (isClassA && isClassB && SIGN_LORDS[sa] === b && SIGN_LORDS[sb] === a) {
    return `${GRAHA_ZH[a]}與${GRAHA_ZH[b]}互居對方本垣（Parivartana 互換星座），資源與課題彼此流通`;
  }
  if (isClassB && SIGN_LORDS[sa] === b) {
    return `${GRAHA_ZH[b]}是${GRAHA_ZH[a]}所在星座的定位星，對其發揮具關鍵承接力`;
  }
  if (isClassA && SIGN_LORDS[sb] === a) {
    return `${GRAHA_ZH[a]}掌管${GRAHA_ZH[b]}所落星座，大方向能直接引導其表現`;
  }
  const rel = houseFrom(sb, sa);
  const ha = houseFrom(sa, lagna);
  const hb = houseFrom(sb, lagna);
  if (rel === 1 || rel === 4 || rel === 7 || rel === 10) {
    return `${pairLabel}分處第 ${ha} 與第 ${hb} 宮，彼此成四角（${rel} 位）呼應，互動直接而明顯`;
  }
  if (rel === 5 || rel === 9) {
    return `${pairLabel}分處第 ${ha} 與第 ${hb} 宮，彼此成三方（${rel} 位）順應，推進較容易協調`;
  }
  if (rel === 6 || rel === 8) {
    return `${pairLabel}分處第 ${ha} 與第 ${hb} 宮，彼此為 6／8 位置轉換，切換節奏時宜多留緩衝`;
  }
  return `${pairLabel}分處第 ${ha} 與第 ${hb} 宮，彼此相隔 ${rel} 位，需兼顧不同生活場域`;
}

function buildLowPrecisionUnits(result: JyotishChartResult): ReadingUnit[] {
  const missing: string[] = [];
  if (!result.moduleStatus.D1.available) missing.push("Lagna（上升）與十二宮位");
  if (!result.moduleStatus.D9.available) missing.push("D-9 Navamsa（九分盤）");
  if (!result.moduleStatus.D12.available) missing.push("D-12 Dvadasamsa（十二分盤）");
  if (!result.moduleStatus.Dasha.available) missing.push("Vimshottari Mahadasha／Antardasha（主運與子運）");

  const reasonLabel = result.input.precision === "unknown"
    ? "目前出生時間為未知，跨越一整日的取樣範圍過寬"
    : result.input.precision === "two_hours"
      ? "目前選擇兩小時區間精度，Lagna（上升）與分盤邊界會隨時間移動"
      : "在所選出生時間誤差範圍內，部分邊界跨座或跨宿而呈現不穩定";

  const stablePlanets = GRAHAS.filter((g) => result.planetsBySign[g] !== null);
  const unstablePlanets = GRAHAS.filter((g) => result.planetsBySign[g] === null);
  const stableList = stablePlanets.map((g) => `${GRAHA_ZH[g]}落${fmtSign(result.planetsBySign[g]!)}`).join("、");
  const moonNak = result.d1?.planets.Moon.nakshatra;
  const moonNakText = moonNak
    ? `月亮穩定落於 ${moonNak.name}（${NAKSHATRA_ZH[moonNak.name]?.zh ?? moonNak.name}）Pada ${moonNak.pada}，可作為情緒節奏的輔助參考。`
    : "月亮宿位在誤差範圍內尚未穩定，故暫不列出生宿與大運推論。";

  return [
    {
      title: "一｜出生時間精度說明與可參考重點",
      evidence: `已省略段落：${missing.join("、") || "部分分盤細節"}；穩定行星：${stableList || "無"}`,
      meaning: `${reasonLabel}，為避免硬排失真，本報告已明確省略 ${missing.join("、")}${missing.length && missing[missing.length - 1].endsWith("）") ? "" : " "}相關章節。仍可安心參考的是在誤差範圍內完全穩定的行星星座：${stableList || "目前無全段穩定星位"}。${moonNakText}${unstablePlanets.length ? `（${unstablePlanets.map((g) => GRAHA_ZH[g]).join("、")}在取樣區間內跨越星座界線，亦暫保留不判。）` : ""}`,
      benefit: "先掌握確定不變的行星星座氣質，再補齊準確出生分鐘，能把後續判讀建立在可靠基礎上。",
      imbalance: "不可在缺少穩定上升與分盤時強套星象組合或伴侶宮推論。",
      action: "查核醫院出生證明、戶政資料或長輩紀錄取得準確分鐘後，回到本頁調整精度即可解鎖完整章節。",
    },
  ];
}

function buildTraditionalPaidUnits(
  result: JyotishChartResult,
  nowMs: number,
): ReadingUnit[] {
  const d1 = result.d1;
  const lagna = d1?.lagna.sign ?? null;
  if (!d1 || lagna === null || !GRAHAS.every((g) => result.planetsBySign[g] !== null)) {
    return buildLowPrecisionUnits(result);
  }

  const positions = {} as Record<Graha, ZodiacSign>;
  for (const g of GRAHAS) positions[g] = result.planetsBySign[g]!;
  const units: ReadingUnit[] = [];

  // ── 一｜Lagna（上升）、上升主星與月亮宿位 ──
  const lagnesh = SIGN_LORDS[lagna];
  const lagneshSign = positions[lagnesh];
  const lagneshHouse = houseFrom(lagneshSign, lagna);
  const lagneshDignity = fmtLagneshDignityClause(lagnesh, lagneshSign);
  const moonSign = positions.Moon;
  const moonHouse = houseFrom(moonSign, lagna);
  const moonNak = d1.planets.Moon.nakshatra;
  const moonNakInfo = moonNak ? NAKSHATRA_ZH[moonNak.name] : null;
  const sunSign = positions.Sun;
  const sunHouse = houseFrom(sunSign, lagna);

  const d1Highlights = (() => {
    const strong = CLASSICAL_GRAHAS.filter((g) => {
      const d = getParashariDignity(g, positions[g]);
      return d === "入廟" || d === "本垣";
    }).map((g) => `${GRAHA_ZH[g]}${getParashariDignity(g, positions[g])}於${fmtSign(positions[g])}`);
    const weak = CLASSICAL_GRAHAS.filter((g) => getParashariDignity(g, positions[g]) === "落陷")
      .map((g) => `${GRAHA_ZH[g]}落陷於${fmtSign(positions[g])}`);
    if (!strong.length && !weak.length) return "七曜在本命盤皆力量平穩，無極端廟陷傾斜，整體氣勢偏向靠後天節奏與歲運累積。";
    return `本命七曜強弱亮點：${[strong.length ? strong.join("、") : "", weak.length ? weak.join("、") : ""].filter(Boolean).join("；")}，在對應宮位裡尤需分清發揮與保留。`;
  })();
  const lagneshMoonRel = lordPairRelation(lagnesh, "Moon", positions, lagna, `上升主${GRAHA_ZH[lagnesh]}與月亮`);

  const lagnaText = [
    `本盤 Lagna（上升）落${fmtSign(lagna)}，氣質底色偏向「${SIGN_TRAIT[lagna]}」；第一宮主即 Lagnesh（上升主星）為${GRAHA_ZH[lagnesh]}，現落第 ${lagneshHouse} 宮、${fmtSign(lagneshSign)}，${lagneshDignity}。`,
    `這代表人生的起手式與自我定位，常圍繞第 ${lagneshHouse} 宮「${HOUSE_SCENE[lagneshHouse - 1]}」展開；${dignityHint(lagnesh, lagneshSign)}。`,
    `Janma Rashi（月亮星座）落${fmtSign(moonSign)}第 ${moonHouse} 宮${fmtDignityParen("Moon", moonSign)}，兼具「${SIGN_TRAIT[moonSign]}」，情緒安全感聚焦於「${HOUSE_SCENE[moonHouse - 1]}」。`,
    moonNak
      ? `Janma Nakshatra（出生月宿）為 ${moonNak.name}（${moonNakInfo?.zh ?? moonNak.name}）Pada ${moonNak.pada}（宿足），${moonNakInfo?.tone ?? ""}，由${GRAHA_ZH[moonNak.lord]}掌管；太陽同時落第 ${sunHouse} 宮${fmtSign(sunSign)}${fmtDignityParen("Sun", sunSign)}，展現「${SIGN_TRAIT[sunSign]}」的公開角色面貌。`
      : "月亮宿位在目前時間誤差內接近交界，暫以月亮星座與宮位為主參考。",
    `${lagneshMoonRel}。${d1Highlights}`,
  ].join("");

  units.push({
    title: "一｜Lagna（上升）、上升主星與月亮宿位",
    evidence: `Lagna ${fmtSign(lagna)}｜Lagnesh ${GRAHA_ZH[lagnesh]} H${lagneshHouse} ${fmtSign(lagneshSign)}｜Moon ${fmtSign(moonSign)} H${moonHouse}${moonNak ? ` · ${moonNak.name} P${moonNak.pada}` : ""}`,
    meaning: lagnaText,
    benefit: `上升主${GRAHA_ZH[lagnesh]}落第 ${lagneshHouse} 宮，把行動重心放在「${HOUSE_SCENE[lagneshHouse - 1]}」最能帶出穩定進展。`,
    imbalance: lagnesh === "Moon"
      ? `月亮身兼上升主星與心緒指標，同落${fmtSign(moonSign)}第 ${moonHouse} 宮；當外在承擔與個人休息重疊於同一場域時，更要明確劃出投入與恢復的界線。`
      : `上升主${GRAHA_ZH[lagnesh]}落第 ${lagneshHouse} 宮、月亮落第 ${moonHouse} 宮；當外在投入「${HOUSE_SCENE[lagneshHouse - 1]}」的步調與內心在「${HOUSE_SCENE[moonHouse - 1]}」的需要拉開距離時，疲勞感容易悄悄累積。`,
    action: `每週回顧「${HOUSE_SCENE[moonHouse - 1]}」的恢復情形，讓日常節奏配合月亮與上升主星的雙軌需要。`,
  });

  // ── 二｜宮主布局與 Yogas（星象組合） ──
  const yogas = detectParashariYogas(positions, lagna);
  const kendraLords = [1, 4, 7, 10].map((h) => `H${h}${GRAHA_ZH[SIGN_LORDS[signOfHouse(lagna, h)]]}→H${houseFrom(positions[SIGN_LORDS[signOfHouse(lagna, h)]], lagna)}`);
  const trikonaLords = [1, 5, 9].map((h) => `H${h}${GRAHA_ZH[SIGN_LORDS[signOfHouse(lagna, h)]]}→H${houseFrom(positions[SIGN_LORDS[signOfHouse(lagna, h)]], lagna)}`);
  const dusthanaLords = [6, 8, 12].map((h) => `H${h}${GRAHA_ZH[SIGN_LORDS[signOfHouse(lagna, h)]]}→H${houseFrom(positions[SIGN_LORDS[signOfHouse(lagna, h)]], lagna)}`);

  const yogaLines: string[] = [];
  if (yogas.yogaKaraka.length) {
    for (const yk of yogas.yogaKaraka) {
      yogaLines.push(`Yoga Karaka（主導吉星）由${GRAHA_ZH[yk.planet]}擔綱，同時主管第 ${yk.houses.join("、")} 宮（兼跨四角與三方吉宮），落第 ${houseFrom(positions[yk.planet], lagna)} 宮${fmtSign(positions[yk.planet])}，是貫通實務與機緣的樞紐。`);
    }
  }
  if (yogas.rajaYogas.length) {
    const desc = yogas.rajaYogas.map((r) => `第 ${r.kendraHouse} 宮主${GRAHA_ZH[r.planetA]}與第 ${r.trikonaHouse} 宮主${GRAHA_ZH[r.planetB]}呈${fmtVia(r.via)}`).join("；");
    yogaLines.push(`Raja Yoga（王格組合）成立：${desc}。四角實務與三方吉氣接通，在關鍵階段較容易凝聚角色影響力。`);
  }
  if (yogas.dhanaYogas.length) {
    const desc = yogas.dhanaYogas.map((d) => `第 ${d.wealthHouse} 宮主${GRAHA_ZH[d.planetA]}與第 ${d.trikonaHouse} 宮主${GRAHA_ZH[d.planetB]}呈${fmtVia(d.via)}`).join("；");
    yogaLines.push(`Dhana Yoga（財富組合）成立：${desc}。資源累積與才幹運用相連，透過長期專業經營較易沉澱實質成果。`);
  }
  if (yogas.gajakesari.present) {
    yogaLines.push(`Gajakesari Yoga（象獅組合）成立：木星落於月亮起算第 ${yogas.gajakesari.houseFromMoon} 宮（Kendra），學習力、判斷厚度與人望多能互相托舉。`);
  }
  if (yogas.neechaBhangas.length) {
    for (const nb of yogas.neechaBhangas) {
      yogaLines.push(`Neecha Bhanga（落陷解除）見於${GRAHA_ZH[nb.planet]}（原落陷於${fmtSign(nb.sign)}）：符合${nb.reasonDetails.join("、")}。前期常需先經歷摸索與調整，熟悉規則後反而更能沉穩發揮。`);
    }
  }
  if (!yogaLines.length) {
    yogaLines.push(`本盤在 Raja、Dhana、Gajakesari 與 Neecha Bhanga 等核心規則下未出現典型連動組合，力量主要依上升主${GRAHA_ZH[lagnesh]}（落第 ${lagneshHouse} 宮）與月亮（${fmtSign(moonSign)}第 ${moonHouse} 宮）的獨立配置逐步累積，反而少見大起大落的牽扯。`);
  }

  const lordParagraph = `Kendra（四角宮：第 1、4、7、10 宮）宮主流向：${kendraLords.join("、")}；Trikona（三方吉宮：第 1、5、9 宮）宮主流向：${trikonaLords.join("、")}；Dusthana（耗磨宮：第 6、8、12 宮）宮主流向：${dusthanaLords.join("、")}。`;

  const h9Lord = SIGN_LORDS[signOfHouse(lagna, 9)];
  const h10Lord = SIGN_LORDS[signOfHouse(lagna, 10)];
  const h9Pos = houseFrom(positions[h9Lord], lagna);
  const h10Pos = houseFrom(positions[h10Lord], lagna);
  const careerFortuneNote = `原則與遠景指標第 9 宮主${GRAHA_ZH[h9Lord]}落第 ${h9Pos} 宮（${HOUSE_SCENE[h9Pos - 1]}），事業責任指標第 10 宮主${GRAHA_ZH[h10Lord]}落第 ${h10Pos} 宮（${HOUSE_SCENE[h10Pos - 1]}），呈現實務舞台與信念支撐的具體走向。`;

  const h6Lord = SIGN_LORDS[signOfHouse(lagna, 6)];
  const h8Lord = SIGN_LORDS[signOfHouse(lagna, 8)];
  const h12Lord = SIGN_LORDS[signOfHouse(lagna, 12)];
  const h6Pos = houseFrom(positions[h6Lord], lagna);
  const h8Pos = houseFrom(positions[h8Lord], lagna);
  const h12Pos = houseFrom(positions[h12Lord], lagna);
  const dusthanaDetail = `耗磨宮動向方面，第 6 宮主${GRAHA_ZH[h6Lord]}入第 ${h6Pos} 宮、第 8 宮主${GRAHA_ZH[h8Lord]}入第 ${h8Pos} 宮、第 12 宮主${GRAHA_ZH[h12Lord]}入第 ${h12Pos} 宮，分別提示責任壓力、深層變數與投入消耗的著力處。`;
  const keyLords = [...new Set([1, 4, 5, 7, 9, 10].map((h) => SIGN_LORDS[signOfHouse(lagna, h)]))];
  const strongKeyLords = keyLords.filter((p) => {
    const d = getParashariDignity(p, positions[p]);
    return d === "入廟" || d === "本垣";
  });
  const weakKeyLords = keyLords.filter((p) => getParashariDignity(p, positions[p]) === "落陷");
  const keyDignityNote = strongKeyLords.length || weakKeyLords.length
    ? `四角與三方關鍵宮主中，${strongKeyLords.length ? `${strongKeyLords.map((p) => GRAHA_ZH[p]).join("、")}居廟垣有力` : "暫無廟垣宮主"}${weakKeyLords.length ? `，${weakKeyLords.map((p) => GRAHA_ZH[p]).join("、")}落陷需靠經驗慢慢補位` : ""}。`
    : "四角與三方關鍵宮主多力量平穩，顯示影響力較仰賴後天持續累積與歲運點亮。";

  const topHouseNote = (() => {
    const counts = new Map<number, Graha[]>();
    for (const g of CLASSICAL_GRAHAS) {
      const h = houseFrom(positions[g], lagna);
      counts.set(h, [...(counts.get(h) ?? []), g]);
    }
    const sorted = [...counts.entries()].sort((a, b) => b[1].length - a[1].length);
    return sorted[0][1].length >= 2
      ? `七曜最集中於第 ${sorted[0][0]} 宮（${sorted[0][1].map((x) => GRAHA_ZH[x]).join("、")}），對應「${HOUSE_SCENE[sorted[0][0] - 1]}」主題容易成為反覆投入的重點。`
      : `七曜分散於不同宮位，各生活面向較為均衡。`;
  })();

  units.push({
    title: "二｜宮主布局與 Yogas（星象組合）",
    evidence: `四角／三方／耗磨宮主已全列；成立組合 ${yogas.yogaKaraka.length + yogas.rajaYogas.length + yogas.dhanaYogas.length + (yogas.gajakesari.present ? 1 : 0) + yogas.neechaBhangas.length} 項`,
    meaning: `${lordParagraph}${careerFortuneNote}${dusthanaDetail}${keyDignityNote}${yogaLines.join("")}${topHouseNote}`,
    benefit: yogas.hasAny
      ? `將已成立的星象組合配合第 10 宮主${GRAHA_ZH[h10Lord]}落入的第 ${h10Pos} 宮（${HOUSE_SCENE[h10Pos - 1]}）穩步經營，比追逐短期機會更能累積結構優勢。`
      : `以第 ${lagneshHouse} 宮「${HOUSE_SCENE[lagneshHouse - 1]}」為主線穩健耕耘，能發揮單純俐落的優勢。`,
    imbalance: `耗磨宮第 6、8、12 宮主所落處指向第 ${[...new Set([h6Pos, h8Pos, h12Pos])].join("、")} 宮，這些領域較易同時承接責任壓力與變數。`,
    action: h6Pos === h12Pos
      ? `第 6 宮主${GRAHA_ZH[h6Lord]}與第 12 宮主${GRAHA_ZH[h12Lord]}同入第 ${h6Pos} 宮，宜先替「${HOUSE_SCENE[h6Pos - 1]}」訂出工時與心力上限。`
      : `第 6 宮主${GRAHA_ZH[h6Lord]}入第 ${h6Pos} 宮、第 12 宮主${GRAHA_ZH[h12Lord]}入第 ${h12Pos} 宮，宜先釐清「${HOUSE_SCENE[h6Pos - 1]}」與「${HOUSE_SCENE[h12Pos - 1]}」的投入比例，減少無謂消耗。`,
  });

  // ── 三｜D-9 Navamsa（九分盤）與關係後半程 ──
  if (result.d9) {
    const d9 = result.d9;
    const d9Lagna = d9.lagna;
    const d9Lagnesh = SIGN_LORDS[d9Lagna];
    const d9SeventhLord = SIGN_LORDS[signOfHouse(d9Lagna, 7)];
    const d9SeventhLordSign = d9.planets[d9SeventhLord];
    const d9SeventhLordHouse = houseFrom(d9SeventhLordSign, d9Lagna);
    const d9VenusSign = d9.planets.Venus;
    const d9VenusHouse = houseFrom(d9VenusSign, d9Lagna);
    const vargottama = GRAHAS.filter((g) => d9.planets[g] === positions[g]);
    const vargLagna = d9Lagna === lagna;
    const vargTail = vargLagna && vargottama.length
      ? "代表上升點與上述星曜在 D-1 與 D-9 皆表裡一致、根基穩定。"
      : vargLagna
        ? "代表上升點在 D-1 與 D-9 保持同座，處事底色較為表裡一致。"
        : vargottama.length > 1
          ? "代表這些星曜較為表裡一致、根基穩定。"
          : "代表這顆星曜較為表裡一致、根基穩定。";
    const vargText = vargottama.length || vargLagna
      ? `Vargottama（本命與九分盤同座）見於${[...(vargLagna ? ["Lagna（上升）"] : []), ...vargottama.map((g) => GRAHA_ZH[g])].join("、")}，${vargTail}`
      : `本盤九曜與上升在 D-1 與 D-9 皆未重疊同座，顯示人生後半程的表現方式與早期相比，容易出現明確的質感轉換。`;

    const d9LagneshShift = d9.planets[lagnesh] === lagneshSign
      ? `本命上升主${GRAHA_ZH[lagnesh]}在 D-9 續落${fmtSign(lagneshSign)}第 ${houseFrom(d9.planets[lagnesh], d9Lagna)} 宮${fmtDignityParen(lagnesh, lagneshSign)}，前後階段的核心姿態相當連貫。`
      : `本命上升主${GRAHA_ZH[lagnesh]}在 D-9 改落${fmtSign(d9.planets[lagnesh])}第 ${houseFrom(d9.planets[lagnesh], d9Lagna)} 宮${fmtDignityParen(lagnesh, d9.planets[lagnesh])}，對照本命${fmtSign(lagneshSign)}${fmtDignityParen(lagnesh, lagneshSign)}，呈現後段內化調整的軌跡。`;
    const d9Strong = CLASSICAL_GRAHAS.filter((g) => {
      const d = getParashariDignity(g, d9.planets[g]);
      return d === "入廟" || d === "本垣";
    }).map((g) => `${GRAHA_ZH[g]}${getParashariDignity(g, d9.planets[g])}於${fmtSign(d9.planets[g])}`);
    const d9Weak = CLASSICAL_GRAHAS.filter((g) => getParashariDignity(g, d9.planets[g]) === "落陷")
      .map((g) => `${GRAHA_ZH[g]}落陷於${fmtSign(d9.planets[g])}`);
    const d9DignitySummary = d9Strong.length || d9Weak.length
      ? `九分盤強弱重點：${[d9Strong.length ? d9Strong.join("、") : "", d9Weak.length ? d9Weak.join("、") : ""].filter(Boolean).join("；")}。`
      : "九分盤七曜力量皆平穩，顯示成熟期的成長主要來自穩紮穩打的磨合。";
    const venusCompare = positions.Venus === d9VenusSign
      ? `金星在 D-1 與 D-9 皆落${fmtSign(d9VenusSign)}，關係觀始終重視「${SIGN_TRAIT[d9VenusSign]}」。`
      : `金星由本命${fmtSign(positions.Venus)}轉入 D-9 ${fmtSign(d9VenusSign)}，代表關係觀從「${SIGN_TRAIT[positions.Venus]}」逐步沉澱為「${SIGN_TRAIT[d9VenusSign]}」。`;

    const lagneshSame = d9.planets[lagnesh] === positions[lagnesh];
    const venusSame = d9VenusSign === positions.Venus;
    const d9Imbalance = lagnesh === "Venus"
      ? venusSame
        ? `上升主兼金星在 D-1 與 D-9 同落${fmtSign(d9VenusSign)}，表裡一致，但仍須留意過於堅持既有習慣而少了彈性調整。`
        : `上升主兼金星由 D-1 ${fmtSign(positions.Venus)}轉入 D-9 ${fmtSign(d9VenusSign)}，早期吸引模式與後半程真實需求容易出現落差。`
      : lagneshSame && venusSame
        ? `上升主${GRAHA_ZH[lagnesh]}（${fmtSign(positions[lagnesh])}）與金星（${fmtSign(positions.Venus)}）在 D-1 與 D-9 皆同座一致，需留意慣性太強、不輕易調整相處方式。`
        : lagneshSame && !venusSame
          ? `上升主${GRAHA_ZH[lagnesh]}在 D-1 與 D-9 同落${fmtSign(positions[lagnesh])}、處事步調一致；金星則由${fmtSign(positions.Venus)}轉入${fmtSign(d9VenusSign)}，關係期待在後半程容易出現轉換。`
          : !lagneshSame && venusSame
            ? `金星在 D-1 與 D-9 同落${fmtSign(positions.Venus)}、關係偏好相對一致；上升主${GRAHA_ZH[lagnesh]}則由${fmtSign(positions[lagnesh])}轉入${fmtSign(d9.planets[lagnesh])}，個人姿態會隨閱歷拉開差異。`
            : `上升主${GRAHA_ZH[lagnesh]}由 D-1 ${fmtSign(positions[lagnesh])}轉入 D-9 ${fmtSign(d9.planets[lagnesh])}，金星亦由${fmtSign(positions.Venus)}轉入${fmtSign(d9VenusSign)}，早期處事與吸引模式和後半程真實需求容易出現落差。`;

    units.push({
      title: "三｜D-9 Navamsa（九分盤）與關係後半程",
      evidence: `D-9 Lagna ${fmtSign(d9Lagna)}（主${GRAHA_ZH[d9Lagnesh]}→H${houseFrom(d9.planets[d9Lagnesh], d9Lagna)}）｜7 宮主${GRAHA_ZH[d9SeventhLord]} H${d9SeventhLordHouse} ${fmtSign(d9SeventhLordSign)}｜Venus H${d9VenusHouse} ${fmtSign(d9VenusSign)}`,
      meaning: `Navamsa（九分盤）用來核對內在成熟度、伴侶合作與人生後半程方向。本盤 D-9 上升落${fmtSign(d9Lagna)}（${SIGN_TRAIT[d9Lagna]}），九分盤上升主${GRAHA_ZH[d9Lagnesh]}居 D-9 第 ${houseFrom(d9.planets[d9Lagnesh], d9Lagna)} 宮${fmtSign(d9.planets[d9Lagnesh])}${fmtDignityParen(d9Lagnesh, d9.planets[d9Lagnesh])}。${vargText}${d9LagneshShift}D-9 第 7 宮主${GRAHA_ZH[d9SeventhLord]}落 D-9 第 ${d9SeventhLordHouse} 宮${fmtSign(d9SeventhLordSign)}${fmtDignityParen(d9SeventhLord, d9SeventhLordSign)}，金星落 D-9 第 ${d9VenusHouse} 宮${fmtSign(d9VenusSign)}${fmtDignityParen("Venus", d9VenusSign)}；這說明長久關係裡重視「${HOUSE_SCENE[d9VenusHouse - 1]}」與「${HOUSE_SCENE[d9SeventhLordHouse - 1]}」的相互承接。${venusCompare}${d9DignitySummary}`,
      benefit: `對照 D-9 金星落${fmtSign(d9VenusSign)}的表現方式，把合作默契建立在清楚節奏上，關係較能細水長流。`,
      imbalance: d9Imbalance,
      action: `面對長期關係或合夥時，先核對彼此在「${HOUSE_SCENE[d9SeventhLordHouse - 1]}」上的實際承諾，而非只看初步好感。`,
    });
  } else {
    units.push({
      title: "三｜D-9 Navamsa（九分盤）暫緩說明",
      evidence: `D-9 狀態：${result.moduleStatus.D9.reason ?? "精度不足"}`,
      meaning: "由於在目前出生時間誤差範圍內，Navamsa（九分盤）上升或行星跨座變動，為避免誤導伴侶與後半程判讀，暫省略九分盤細論。仍可先參考 D-1 穩定的第七宮與金星星座。",
      benefit: "只採穩定可靠的資料，避免建立在邊界誤差上的臆測。",
      imbalance: "缺乏九分盤時，不宜單憑單一宮位斷定長期關係質地。",
      action: "確認更精準的出生分鐘後再補讀九分盤與同座資訊。",
    });
  }

  // ── 四｜當前 Mahadasha（主運）與 Antardasha（子運） ──
  const periods = result.dasha?.periods ?? [];
  const activeMaha = periods.find((p) => Date.parse(p.startsAtUtc) <= nowMs && Date.parse(p.endsAtUtc) > nowMs);
  const activeAntar = activeMaha?.children?.find((p) => Date.parse(p.startsAtUtc) <= nowMs && Date.parse(p.endsAtUtc) > nowMs);

  if (activeMaha && activeAntar) {
    const mLord = activeMaha.lord;
    const aLord = activeAntar.lord;
    const mSign = positions[mLord];
    const mHouse = houseFrom(mSign, lagna);
    const aSign = positions[aLord];
    const aHouse = houseFrom(aSign, lagna);
    const mOwns = mLord !== "Rahu" && mLord !== "Ketu" ? `主管第 ${ownedHouses(mLord, lagna).join("、")} 宮，` : "屬交點虛體，依所落宮位顯現，";
    const aOwns = aLord !== "Rahu" && aLord !== "Ketu" ? `主管第 ${ownedHouses(aLord, lagna).join("、")} 宮，` : "屬交點虛體，依所落宮位顯現，";
    const pairRel = lordPairRelation(mLord, aLord, positions, lagna, `主運主${GRAHA_ZH[mLord]}與子運主${GRAHA_ZH[aLord]}`);
    const mSpan = `${activeMaha.startMonth ?? "?"} → ${activeMaha.endMonth ?? "?"}`;
    const aSpan = `${activeAntar.startMonth ?? "?"} → ${activeAntar.endMonth ?? "?"}`;

    const activePrat = activeAntar.children?.find((p) => Date.parse(p.startsAtUtc) <= nowMs && Date.parse(p.endsAtUtc) > nowMs);
    const pratLine = activePrat
      ? `更細一層的 Pratyantar（細運）現為${GRAHA_ZH[activePrat.lord]}（${activePrat.startMonth ?? "?"} → ${activePrat.endMonth ?? "?"}），落第 ${houseFrom(positions[activePrat.lord], lagna)} 宮${fmtSign(positions[activePrat.lord])}，把眼前數週到數月的重心微調到「${HOUSE_SCENE[houseFrom(positions[activePrat.lord], lagna) - 1]}」。`
      : "";
    const d9DashaLine = result.d9
      ? `輔看 D-9 九分盤，主運主${GRAHA_ZH[mLord]}居 D-9 ${fmtSign(result.d9.planets[mLord])}${fmtDignityParen(mLord, result.d9.planets[mLord])}，子運主${GRAHA_ZH[aLord]}居 D-9 ${fmtSign(result.d9.planets[aLord])}${fmtDignityParen(aLord, result.d9.planets[aLord])}，可作為衡量這段時期內在沉澱深度與合作默契的輔助尺標。`
      : "";

    units.push({
      title: "四｜當前 Mahadasha（主運）與 Antardasha（子運）",
      evidence: `主運 ${GRAHA_ZH[mLord]}（${mSpan}）｜子運 ${GRAHA_ZH[aLord]}（${aSpan}）${activePrat ? `｜細運 ${GRAHA_ZH[activePrat.lord]}` : ""}`,
      meaning: `目前正行 ${GRAHA_ZH[mLord]} Mahadasha（主運），期間為 ${mSpan}；${GRAHA_ZH[mLord]}${mOwns}落第 ${mHouse} 宮${fmtSign(mSign)}${fmtDignityParen(mLord, mSign)}，此大段主軸在於「${HOUSE_SCENE[mHouse - 1]}」，${GRAHA_THEME[mLord].dashaFocus}。細分目前為 ${GRAHA_ZH[aLord]} Antardasha（子運），期間為 ${aSpan}；${GRAHA_ZH[aLord]}${aOwns}落第 ${aHouse} 宮${fmtSign(aSign)}${fmtDignityParen(aLord, aSign)}，引動「${HOUSE_SCENE[aHouse - 1]}」一類課題。${pairRel}。${pratLine}${d9DashaLine}`,
      benefit: `${GRAHA_THEME[mLord].dashaAction}。`,
      imbalance: `主運與子運交會時，容易把「${HOUSE_SCENE[mHouse - 1]}」與「${HOUSE_SCENE[aHouse - 1]}」同時拉高，節奏過急會覺得難以兼顧。`,
      action: `${GRAHA_THEME[aLord].dashaAction}。`,
    });
  } else {
    units.push({
      title: "四｜當前歲運暫緩說明",
      evidence: `Dasha 狀態：${result.moduleStatus.Dasha.reason ?? "精度不足或不在區間"}`,
      meaning: "因出生月亮宿位在時間誤差範圍內尚未穩定，或目標時間不在已展開大運範圍內，本段暫不判定當前 Mahadasha（主運）與 Antardasha（子運）。",
      benefit: "避免將錯誤的運主套用到眼前的年度決策。",
      imbalance: "缺少穩定運主時，只能先以本命盤結構作為長期座標。",
      action: "補齊準確出生分鐘並核對月亮宿位邊界後再啟用歲運檢視。",
    });
  }

  // ── 五｜原生家庭與 D-12（精簡） ──
  const h4Lord = SIGN_LORDS[signOfHouse(lagna, 4)];
  const h4Pos = houseFrom(positions[h4Lord], lagna);
  const h9PosFamily = houseFrom(positions[h9Lord], lagna);
  if (result.d12) {
    const d12 = result.d12;
    units.push({
      title: "五｜原生家庭與 D-12 十二分盤（精簡）",
      evidence: `H4 主${GRAHA_ZH[h4Lord]}→H${h4Pos}｜H9 主${GRAHA_ZH[h9Lord]}→H${h9PosFamily}｜D-12 Lagna ${fmtSign(d12.lagna)}`,
      meaning: `本命第 4 宮主${GRAHA_ZH[h4Lord]}落第 ${h4Pos} 宮、第 9 宮主${GRAHA_ZH[h9Lord]}落第 ${h9PosFamily} 宮，分別對應家庭安全感與傳承觀念。輔看 Dvadasamsa（十二分盤）上升${fmtSign(d12.lagna)}、月亮${fmtSign(d12.planets.Moon)}、太陽${fmtSign(d12.planets.Sun)}、木星${fmtSign(d12.planets.Jupiter)}，僅作與成長記憶互證的參考，不覆蓋 D-1 主軸。`,
      benefit: `第 4 宮主${GRAHA_ZH[h4Lord]}落第 ${h4Pos} 宮，家庭安全感多與「${HOUSE_SCENE[h4Pos - 1]}」相連，可從這條脈絡溫和梳理承接到的生活習慣。`,
      imbalance: `D-12 僅作輔證，不單憑上升${fmtSign(d12.lagna)}或第 9 宮主落點對長輩下定論。`,
      action: `分辨第 ${h4Pos} 宮裡哪些家庭經驗值得留住，其餘課題以清楚界線各自安頓。`,
    });
  } else {
    units.push({
      title: "五｜原生家庭與 D-12 暫緩說明",
      evidence: `D-12 狀態：${result.moduleStatus.D12.reason ?? "精度不足"}`,
      meaning: `本命第 4 宮主${GRAHA_ZH[h4Lord]}落第 ${h4Pos} 宮、第 9 宮主${GRAHA_ZH[h9Lord]}落第 ${h9PosFamily} 宮；因時間誤差內 Dvadasamsa（十二分盤）邊界尚未穩定，暫省略十二分盤細項。`,
      benefit: "專注於穩定可核對的 D-1 宮位。",
      imbalance: "邊界不穩時不宜過度推論細節。",
      action: "待取得準確分鐘後再補看十二分盤。",
    });
  }

  return units;
}

function buildEnglishPaidUnits(result: JyotishChartResult, nowMs: number): ReadingUnit[] {
  const fmtEnDig = (g: Graha, s: ZodiacSign) => {
    const d = getParashariDignity(g, s);
    return d && d !== "中性" ? ` (${DIGNITY_EN[d]})` : "";
  };
  const d1 = result.d1;
  const lagna = d1?.lagna.sign ?? null;
  if (!d1 || lagna === null || !GRAHAS.every((g) => result.planetsBySign[g] !== null)) {
    const stable = GRAHAS.filter((g) => result.planetsBySign[g] !== null).map((g) => `${g} in ${SIGN_EN[result.planetsBySign[g]!]}`);
    return [{
      title: "I · Precision notice & stable placements",
      evidence: `Stable signs: ${stable.join(", ") || "none"}`,
      meaning: "Birth-time precision does not stabilize Lagna, divisional charts or Vimshottari timing. Omitted modules are withheld until a confirmed birth minute is provided.",
      benefit: "Relies only on stable planetary signs.",
      imbalance: "Avoids speculative house or yoga claims.",
      action: "Confirm the birth minute to unlock full chapters.",
    }];
  }

  const positions = {} as Record<Graha, ZodiacSign>;
  for (const g of GRAHAS) positions[g] = result.planetsBySign[g]!;
  const yogas = detectParashariYogas(positions, lagna);
  const lagnesh = SIGN_LORDS[lagna];
  const moonNak = d1.planets.Moon.nakshatra;
  const periods = result.dasha?.periods ?? [];
  const activeMaha = periods.find((p) => Date.parse(p.startsAtUtc) <= nowMs && Date.parse(p.endsAtUtc) > nowMs);
  const activeAntar = activeMaha?.children?.find((p) => Date.parse(p.startsAtUtc) <= nowMs && Date.parse(p.endsAtUtc) > nowMs);

  return [
    {
      title: "I · Lagna, Lagnesh & Janma Nakshatra",
      evidence: `Lagna ${SIGN_EN[lagna]} | Lagnesh ${lagnesh} in ${SIGN_EN[positions[lagnesh]]} H${houseFrom(positions[lagnesh], lagna)}${fmtEnDig(lagnesh, positions[lagnesh])} | Moon ${SIGN_EN[positions.Moon]}${moonNak ? ` · ${moonNak.name} P${moonNak.pada}` : " (unstable)"}`,
      meaning: `Lagna in ${SIGN_EN[lagna]} sets the frame; Lagnesh ${lagnesh} sits in ${SIGN_EN[positions[lagnesh]]} H${houseFrom(positions[lagnesh], lagna)}${fmtEnDig(lagnesh, positions[lagnesh])}.`,
      benefit: "Integrates rising sign, lord placement and lunar nakshatra.",
      imbalance: "Balances public initiative with emotional pace.",
      action: "Check daily energy around the Moon house.",
    },
    {
      title: "II · House Lords & Yogas",
      evidence: `YogaKaraka ${yogas.yogaKaraka.length} | Raja ${yogas.rajaYogas.length} | Dhana ${yogas.dhanaYogas.length} | Gajakesari ${yogas.gajakesari.present} | NeechaBhanga ${yogas.neechaBhangas.length}`,
      meaning: yogas.hasAny ? "Verified Parashari associations are present." : "No listed core yoga forms; individual lord placements lead.",
      benefit: "Uses explicit, testable definitions.",
      imbalance: "No fatalistic promises.",
      action: "Track active house-lord periods.",
    },
    {
      title: "III · D-9 Navamsa & Partnership",
      evidence: result.d9 ? `D9 Lagna ${SIGN_EN[result.d9.lagna]} | Venus ${SIGN_EN[result.d9.planets.Venus]} H${houseFrom(result.d9.planets.Venus, result.d9.lagna)}${fmtEnDig("Venus", result.d9.planets.Venus)}` : "D9 withheld",
      meaning: result.d9 ? "Navamsa evaluates partnership maturity and later-life direction." : "D9 is withheld due to unstable time samples.",
      benefit: "Pairs D1 with D9 only when stable.",
      imbalance: "Does not over-interpret uncertain boundaries.",
      action: "Align partnership expectations deliberately.",
    },
    {
      title: "IV · Current Mahadasha & Antardasha",
      evidence: activeMaha && activeAntar ? `${activeMaha.lord} (${activeMaha.startMonth ?? "?"} → ${activeMaha.endMonth ?? "?"}) / ${activeAntar.lord}` : "Withheld",
      meaning: activeMaha && activeAntar ? "Current Vimshottari layers highlight the houses owned and occupied by both lords." : "Dasha is withheld.",
      benefit: "Provides structured timing focus.",
      imbalance: "Avoids overcommitting during transitions.",
      action: "Review priorities for the active sub-period.",
    },
    {
      title: "V · Family & D-12 (concise)",
      evidence: result.d12 ? `D12 Lagna ${SIGN_EN[result.d12.lagna]}` : "D12 withheld",
      meaning: "D12 remains a concise secondary lens subordinate to D1.",
      benefit: "Encourages balanced reflection on family roots.",
      imbalance: "Not a factual record of parents' actions.",
      action: "Honor lived experience and clear boundaries.",
    },
  ];
}

export function buildIndianPaidReading(
  result: JyotishChartResult,
  locale: Locale,
  nowMs = Date.now(),
): { units: ReadingUnit[] } {
  if (locale === "en") return { units: buildEnglishPaidUnits(result, nowMs) };
  const units = buildTraditionalPaidUnits(result, nowMs);
  if (locale === "zh-Hans") {
    return {
      units: units.map((u) => ({
        title: toHans(u.title),
        evidence: toHans(u.evidence),
        meaning: toHans(u.meaning),
        benefit: toHans(u.benefit),
        imbalance: toHans(u.imbalance),
        action: toHans(u.action),
      })),
    };
  }
  return { units };
}
