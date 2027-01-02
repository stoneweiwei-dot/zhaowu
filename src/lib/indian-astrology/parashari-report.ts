import type { Locale } from "@/lib/i18n";
import {
  type JyotishChartResult, type Graha, type ZodiacSign,
  SIGNS, GRAHAS,
} from "./parashari-engine";
import { buildIndianPaidReading } from "./paid-reading";

const enGraha: Record<Graha, string> = {
  Sun: "Sun", Moon: "Moon", Mars: "Mars", Mercury: "Mercury",
  Jupiter: "Jupiter", Venus: "Venus", Saturn: "Saturn",
  Rahu: "Rahu", Ketu: "Ketu",
};
const zhGraha: Record<Graha, string> = {
  Sun: "太陽", Moon: "月亮", Mars: "火星", Mercury: "水星",
  Jupiter: "木星", Venus: "金星", Saturn: "土星",
  Rahu: "羅睺", Ketu: "計都",
};
const zhSigns = ["牡羊", "金牛", "雙子", "巨蟹", "獅子", "處女", "天秤", "天蠍", "射手", "摩羯", "水瓶", "雙魚"];
const cnSigns = ["白羊", "金牛", "双子", "巨蟹", "狮子", "处女", "天秤", "天蝎", "射手", "摩羯", "水瓶", "双鱼"];

export const indianGraha = (g: Graha, locale: Locale) => locale === "en" ? enGraha[g] : zhGraha[g];
export const indianSign = (s: ZodiacSign | null | undefined, locale: Locale) => s == null
  ? "—" : locale === "en" ? SIGNS[s] : locale === "zh-Hans" ? cnSigns[s] : zhSigns[s];

const text = (locale: Locale, hant: string, hans: string, en: string) =>
  locale === "en" ? en : locale === "zh-Hans" ? hans : hant;

export type ReadingUnit = {
  title: string;
  evidence: string;
  meaning: string;
  benefit: string;
  imbalance: string;
  action: string;
};

export function createParashariReading(result: JyotishChartResult, locale: Locale): {
  directAnswer: string;
  nextStep: string;
  scriptTone: string;
  units: ReadingUnit[];
  childhoodWindows: string[];
} {
  const chart = result.d1;
  const lagna = chart?.lagna.sign ?? null;
  const moon = chart?.planets.Moon;
  const sun = chart?.planets.Sun;
  const YEAR_MS = 365.25 * 86_400_000;
  const ym = (ms: number) => new Date(ms).toISOString().slice(0, 7);
  const periods = result.dasha?.periods ?? [];
  const childhoodWindows = periods.filter(p => p.endsAtAgeYears > 0 && p.startsAtAgeYears < 18)
    .slice(0, 3).map(p => {
      const a = Math.max(0, p.startsAtAgeYears).toFixed(1);
      const b = Math.min(18, p.endsAtAgeYears).toFixed(1);
      const birthMs = result.input.birthUtc
        ? Date.parse(result.input.birthUtc)
        : Date.parse(p.startsAtUtc) - p.startsAtAgeYears * YEAR_MS;
      const age18Ms = birthMs + 18 * YEAR_MS;
      const startMin = Math.max(Date.parse(p.startRangeUtc[0]), birthMs);
      const startMax = Math.max(Date.parse(p.startRangeUtc[1]), birthMs);
      const endMin = Math.min(Date.parse(p.endRangeUtc[0]), age18Ms);
      const endMax = Math.min(Date.parse(p.endRangeUtc[1]), age18Ms);
      const startLabel = ym(startMin) === ym(startMax) ? ym(startMin) : "?";
      const endLabel = ym(endMin) === ym(endMax) ? ym(endMin) : "?";
      return `${indianGraha(p.lord, locale)} · ${a}–${b} ${text(locale,"歲","岁","years")} · ${startLabel} → ${endLabel}`;
    });
  const paidUnits = buildIndianPaidReading(result, locale).units;
  const directAnswer = lagna === null
    ? text(locale, "出生時間不足以確定上升與原生家庭宮位，目前只展示可保持穩定的行星星座；沒有足夠依據判定家族模式。", "出生时间不足以确定上升和原生家庭宫位，只展示稳定的行星星座；不判断家族模式。", "Birth time does not resolve the ascendant or family houses. Stable planetary signs only; no family verdict.")
    : text(locale,
      `你的 D-1 上升為${indianSign(lagna, locale)}，月亮位於第 ${moon?.house ?? "?"} 宮，太陽位於第 ${sun?.house ?? "?"} 宮。原生家庭分析須同時檢查二、四、九宮與 D-12，不能僅憑一個落宮就判定父母。`,
      `你的 D-1 上升为${indianSign(lagna, locale)}，月亮在第 ${moon?.house ?? "?"} 宫，太阳在第 ${sun?.house ?? "?"} 宫。家庭分析需要二、四、九宫和 D-12 共同核对。`,
      `D1 rises in ${indianSign(lagna, locale)}; Moon is in H${moon?.house ?? "?"} and Sun in H${sun?.house ?? "?"}. Family analysis requires H2/H4/H9 and D12 together.`);
  return {
    directAnswer,
    nextStep: text(locale, "請先核對出生時間來源，再用真實家庭經驗驗證盤面。", "请先核对出生时间来源，再用真实家庭经历验证盘面。", "Confirm the birth-time source, then test chart themes against actual family history."),
    scriptTone: text(locale, "本命盤描繪個人如何體會家庭資源、情緒照顧與傳承期望。它是可反證的文化解讀，不是未經訪談的家庭紀錄。", "本命盘描绘个人如何感受家庭资源、情绪照顾和传承期待。它是可检验的文化解读，不是家庭事实记录。", "The natal chart offers a symbolic framework for resources, care and inherited expectations, not a record of events."),
    units: paidUnits,
    childhoodWindows,
  };
}

export function findActivePeriods(result: JyotishChartResult, nowMs = Date.now()) {
  const periods = result.dasha?.periods ?? [];
  const top = periods.find(p => Date.parse(p.startsAtUtc) <= nowMs && Date.parse(p.endsAtUtc) > nowMs);
  const antar = top?.children?.find(p => Date.parse(p.startsAtUtc) <= nowMs && Date.parse(p.endsAtUtc) > nowMs);
  const pratyantar = antar?.children?.find(p => Date.parse(p.startsAtUtc) <= nowMs && Date.parse(p.endsAtUtc) > nowMs);
  return [top, antar, pratyantar].filter((x): x is NonNullable<typeof x> => !!x);
}

export const indianPlanets = GRAHAS;
