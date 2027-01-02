/**
 * Rule-driven Tropical Western Astrology paid reading & real transit engine.
 *
 * Key guarantees:
 * - Single ephemeris source (Astronomy Engine 2.1.19) for ALL 10 natal planets
 *   and outer-planet transits (no mismatch between classical table and depth).
 * - Single house system across the paid reading: Placidus by default, automatic
 *   Whole Sign fallback at high latitudes (or user-selected Whole Sign), explicitly
 *   stated at the top of Chapter I in pure Traditional Chinese.
 * - Boundary planets near a cusp (e.g. Sample B Mars near H11/H12) are annotated
 *   explicitly instead of dropping the entire reading.
 * - Essential dignity follows the brief's exact Ptolemaic mapping:
 *     domicile -> 入廟, exaltation -> 曜升, detriment -> 落陷, fall -> 失勢, peregrine -> 平常.
 * - Real 18-month outer-planet transits (Jupiter, Saturn, Uranus, Neptune, Pluto)
 *   over natal Sun, Moon, Ascendant, and MC (or Sun only when timeUnknown=true):
 *     Fixed orb rule: Jupiter/Saturn ±2.5°, Uranus/Neptune/Pluto ±2.0°.
 *     Extended fallback orb: ±3.0° (explicitly labeled as 接近視窗) when < 2 exact windows.
 *     Daily scan + golden-section peak refinement captures retrograde multi-passes.
 */

import type { SharedBirthRecord } from "@/lib/shared-birth";
import { getSyncAstronomy, type QizhengAstronomyApi } from "@/lib/qizheng/astronomy";
import { localBirthToUtc } from "@/lib/qizheng/engine";
import { toSimplifiedCustomerText } from "@/lib/report/reading-locale";
import {
  calculateMajorAspects,
  computeAngles,
  computeHouses,
  decoratePosition,
  elementOfSign,
  houseOf,
  julianDay,
  modalityOfSign,
  traditionalDignity,
  traditionalRuler,
  type Aspect,
  type AspectName,
  type ChartAngles,
  type ClassicalPlanetKey,
  type Dignity,
  type HouseChart,
  type HouseSystem,
  type ModernPlanetKey,
} from "./engine";
import {
  ASPECT_EN,
  ASPECT_STYLE,
  ASPECT_ZH,
  CLASSICAL_ORDER,
  DIGNITY_EN,
  DIGNITY_ZH,
  ELEMENT_ZH,
  HOUSE_INFO,
  HOUSE_SYSTEM_EN,
  HOUSE_SYSTEM_ZH,
  MODALITY_ZH,
  MOON_PHASE_INFO,
  PLANET_EN,
  PLANET_ROLE,
  PLANET_ZH,
  RULER_DEST_LINK,
  RULER_SOURCE_FOCUS,
  SIGN_EN,
  SIGN_STYLE,
  SIGN_ZH,
  TRANSIT_ASPECT_ACTION,
  TRANSIT_PLANET_THEME,
  TRANSIT_TARGET_THEME,
} from "./paid-reading-rules";

export type WesternPaidLocale = "zh-Hant" | "zh-Hans" | "en";
export type TransitMovingPlanet = "Jupiter" | "Saturn" | "Uranus" | "Neptune" | "Pluto";
export type TransitNatalPoint = "Sun" | "Moon" | "Ascendant" | "MC";
export type TransitAspectType = "conjunction" | "square" | "opposition" | "trine";

export const TEN_MODERN_PLANETS: readonly ModernPlanetKey[] = [
  "Sun", "Moon", "Mercury", "Venus", "Mars",
  "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto",
];

export const TRANSIT_MOVING_PLANETS: readonly TransitMovingPlanet[] = [
  "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto",
];

export const TRANSIT_ASPECT_SPECS: readonly { type: TransitAspectType; angle: number }[] = [
  { type: "conjunction", angle: 0 },
  { type: "square", angle: 90 },
  { type: "trine", angle: 120 },
  { type: "opposition", angle: 180 },
];

export const TRANSIT_STANDARD_ORB: Record<TransitMovingPlanet, number> = {
  Jupiter: 2.5,
  Saturn: 2.5,
  Uranus: 2.0,
  Neptune: 2.0,
  Pluto: 2.0,
};

export const TRANSIT_EXTENDED_ORB = 3.0;
const DAY_MS = 86_400_000;

export type WesternPaidPlanet = {
  key: ModernPlanetKey;
  longitude: number;
  signIndex: number;
  degreeInSign: number;
  retrograde: boolean;
  house: number | null;
  cuspBoundary: [number, number] | null;
  signReliable: boolean;
  dignity: Dignity | null;
};

export type WesternHouseRulerFact = {
  sourceHouse: 2 | 6 | 7 | 10;
  cuspLongitude: number;
  cuspSignIndex: number;
  ruler: ClassicalPlanetKey;
  rulerSignIndex: number;
  rulerHouse: number | null;
  rulerCuspBoundary: [number, number] | null;
  rulerDignity: Dignity;
  rulerRetrograde: boolean;
  occupants: ModernPlanetKey[];
};

export type SunMoonFact = {
  elongation: number;
  phaseIndex: number;
  phaseName: string;
  sunSignIndex: number;
  moonSignIndex: number;
  moonSignStartOfDay: number;
  moonSignEndOfDay: number;
  moonCrossesSign: boolean;
  aspect: Aspect | null;
  sameElement: boolean;
  sameModality: boolean;
};

export type WesternTransitWindow = {
  movingPlanet: TransitMovingPlanet;
  natalPoint: TransitNatalPoint;
  natalLongitude: number;
  aspect: TransitAspectType;
  exactAngle: number;
  startDate: Date;
  peakDates: Date[];
  peakOrbs: number[];
  endDate: Date;
  minOrb: number;
  orbUsed: number;
  isExtendedOrb: boolean;
  retrogradeMultiPeak: boolean;
};

export type WesternPaidFacts = {
  timeUnknown: boolean;
  houseSystemRequested: HouseSystem;
  effectiveHouseSystem: HouseSystem;
  fellBackToWhole: boolean;
  referenceUtc: Date;
  scanStart: Date;
  scanEnd: Date;
  angles: ChartAngles | null;
  cusps: number[] | null;
  planets: WesternPaidPlanet[];
  ascRuler: {
    planet: ClassicalPlanetKey;
    signIndex: number;
    house: number | null;
    cuspBoundary: [number, number] | null;
    dignity: Dignity;
    retrograde: boolean;
    aspects: Aspect[];
  } | null;
  houseRulers: WesternHouseRulerFact[];
  sunMoon: SunMoonFact;
  allAspects: Aspect[];
  transitWindows: WesternTransitWindow[];
  usedExtendedOrb: boolean;
  currentOuterHouses: Array<{ planet: TransitMovingPlanet; house: number; signIndex: number }>;
};

export type WesternPaidChapter = {
  number: number;
  title: string;
  body: string;
  highlight: string;
  caution: string;
  action: string;
};

export type WesternPaidReading = {
  houseSystemLabel: string;
  facts: WesternPaidFacts;
  chapters: WesternPaidChapter[];
  hanCount: number;
  transitOrbSummary: string;
};

const norm = (x: number) => ((x % 360) + 360) % 360;
const signedDelta = (x: number) => ((x + 540) % 360) - 180;
const signOf = (lon: number) => Math.floor(norm(lon) / 30);

function gmstDegrees(date: Date): number {
  const jd = julianDay(date);
  const t = (jd - 2_451_545.0) / 36_525;
  return norm(280.46061837 + 360.98564736629 * (jd - 2_451_545.0) + 0.000387933 * t * t - (t ** 3) / 38_710_000);
}

function eclipticLon(api: QizhengAstronomyApi, body: ModernPlanetKey, date: Date): number {
  const lon = api.Ecliptic(api.GeoVector(body, date, true)).elon;
  if (!Number.isFinite(lon)) throw new Error(`Invalid longitude for ${body}`);
  return norm(lon);
}

function aspectOrbAt(movingLon: number, targetLon: number, targetAngle: number): number {
  const sep = Math.abs(signedDelta(movingLon - targetLon));
  return Math.abs(sep - targetAngle);
}

/** Formats UTC date as YYYY年M月D日 without ASCII letters. */
export function formatDateZh(date: Date): string {
  return `${date.getUTCFullYear()}年${date.getUTCMonth() + 1}月${date.getUTCDate()}日`;
}

function formatDateEn(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatDegZh(deg: number): string {
  const d = Math.floor(deg);
  const m = Math.floor((deg - d) * 60);
  return `${d} 度 ${String(m).padStart(2, "0")} 分`;
}

function formatSignPosZh(signIndex: number, degInSign: number): string {
  return `${SIGN_ZH[signIndex]}座 ${formatDegZh(degInSign)}`;
}

/**
 * Pure wrapper over traditionalDignity returning the brief's Traditional Chinese label:
 * domicile->入廟, exaltation->曜升, detriment->落陷, fall->失勢, peregrine->平常.
 */
export function getWesternDignity(planet: ClassicalPlanetKey, signIndex: number): Dignity {
  return traditionalDignity(planet, ((signIndex % 12) + 12) % 12);
}

export function getWesternDignityZh(planet: ClassicalPlanetKey, signIndex: number): string {
  return DIGNITY_ZH[getWesternDignity(planet, signIndex)];
}

export function computeMoonPhase(sunLon: number, moonLon: number): {
  elongation: number;
  phaseIndex: number;
  phaseName: string;
} {
  const elongation = norm(moonLon - sunLon);
  const phaseIndex = Math.min(7, Math.floor(elongation / 45));
  return {
    elongation,
    phaseIndex,
    phaseName: MOON_PHASE_INFO[phaseIndex].name,
  };
}

/** Golden-section minimum search for orb(t) inside [loMs, hiMs] to ~1-hour resolution. */
function refineOrbMinimum(
  api: QizhengAstronomyApi,
  planet: TransitMovingPlanet,
  natalLon: number,
  exactAngle: number,
  loMs: number,
  hiMs: number,
): { date: Date; orb: number } {
  const phi = 0.6180339887498949;
  let a = loMs;
  let b = hiMs;
  let c = b - phi * (b - a);
  let d = a + phi * (b - a);
  let fc = aspectOrbAt(eclipticLon(api, planet, new Date(c)), natalLon, exactAngle);
  let fd = aspectOrbAt(eclipticLon(api, planet, new Date(d)), natalLon, exactAngle);
  for (let i = 0; i < 20 && b - a > 3_600_000; i += 1) {
    if (fc < fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - phi * (b - a);
      fc = aspectOrbAt(eclipticLon(api, planet, new Date(c)), natalLon, exactAngle);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + phi * (b - a);
      fd = aspectOrbAt(eclipticLon(api, planet, new Date(d)), natalLon, exactAngle);
    }
  }
  const mid = (a + b) / 2;
  const fMid = aspectOrbAt(eclipticLon(api, planet, new Date(mid)), natalLon, exactAngle);
  if (fc <= fd && fc <= fMid) return { date: new Date(c), orb: fc };
  if (fd <= fc && fd <= fMid) return { date: new Date(d), orb: fd };
  return { date: new Date(mid), orb: fMid };
}

function scanTransitsWithOrb(
  api: QizhengAstronomyApi,
  targets: Array<{ point: TransitNatalPoint; longitude: number }>,
  referenceDate: Date,
  months: number,
  orbFn: (planet: TransitMovingPlanet) => number,
  isExtendedOrb: boolean,
): WesternTransitWindow[] {
  const totalDays = Math.ceil(months * 30.4375);
  const startMs = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
    0, 0, 0,
  );
  // Precompute daily longitudes once per outer planet (5 * ~549 calls = very fast).
  const dailyLons: Record<TransitMovingPlanet, number[]> = {
    Jupiter: [], Saturn: [], Uranus: [], Neptune: [], Pluto: [],
  };
  for (let day = 0; day <= totalDays; day += 1) {
    const dt = new Date(startMs + day * DAY_MS);
    for (const planet of TRANSIT_MOVING_PLANETS) {
      dailyLons[planet].push(eclipticLon(api, planet, dt));
    }
  }

  const windows: WesternTransitWindow[] = [];
  for (const planet of TRANSIT_MOVING_PLANETS) {
    const orb = orbFn(planet);
    const lons = dailyLons[planet];
    for (const target of targets) {
      for (const spec of TRANSIT_ASPECT_SPECS) {
        let inWindow = false;
        let winStartIdx = 0;

        const flushWindow = (endIdx: number) => {
          const peakDates: Date[] = [];
          const peakOrbs: number[] = [];
          // Find every local minimum orb inside [winStartIdx, endIdx]
          for (let i = winStartIdx; i <= endIdx; i += 1) {
            const cur = aspectOrbAt(lons[i], target.longitude, spec.angle);
            const prev = i > winStartIdx ? aspectOrbAt(lons[i - 1], target.longitude, spec.angle) : Infinity;
            const next = i < endIdx ? aspectOrbAt(lons[i + 1], target.longitude, spec.angle) : Infinity;
            const isLocalMin = cur <= prev && cur <= next && (cur < prev || cur < next || winStartIdx === endIdx);
            if (!isLocalMin) continue;
            const loMs = startMs + Math.max(winStartIdx, i - 1) * DAY_MS;
            const hiMs = startMs + Math.min(endIdx, i + 1) * DAY_MS;
            const refined = refineOrbMinimum(api, planet, target.longitude, spec.angle, loMs, hiMs);
            if (refined.orb <= orb + 1e-6) {
              const last = peakDates.at(-1);
              if (!last || Math.abs(refined.date.getTime() - last.getTime()) > 5 * DAY_MS) {
                peakDates.push(refined.date);
                peakOrbs.push(refined.orb);
              } else if (refined.orb < peakOrbs[peakOrbs.length - 1]) {
                peakDates[peakDates.length - 1] = refined.date;
                peakOrbs[peakOrbs.length - 1] = refined.orb;
              }
            }
          }
          if (!peakDates.length) {
            // Fallback single minimum day if window was flat at boundary
            let bestIdx = winStartIdx;
            let bestVal = Infinity;
            for (let i = winStartIdx; i <= endIdx; i += 1) {
              const v = aspectOrbAt(lons[i], target.longitude, spec.angle);
              if (v < bestVal) { bestVal = v; bestIdx = i; }
            }
            const refined = refineOrbMinimum(
              api, planet, target.longitude, spec.angle,
              startMs + Math.max(winStartIdx, bestIdx - 1) * DAY_MS,
              startMs + Math.min(endIdx, bestIdx + 1) * DAY_MS,
            );
            peakDates.push(refined.date);
            peakOrbs.push(refined.orb);
          }

          const minOrb = Math.min(...peakOrbs);
          windows.push({
            movingPlanet: planet,
            natalPoint: target.point,
            natalLongitude: target.longitude,
            aspect: spec.type,
            exactAngle: spec.angle,
            startDate: new Date(startMs + winStartIdx * DAY_MS),
            peakDates,
            peakOrbs,
            endDate: new Date(startMs + endIdx * DAY_MS),
            minOrb,
            orbUsed: orb,
            isExtendedOrb,
            retrogradeMultiPeak: peakDates.length > 1,
          });
        };

        for (let day = 0; day <= totalDays; day += 1) {
          const curOrb = aspectOrbAt(lons[day], target.longitude, spec.angle);
          if (curOrb <= orb) {
            if (!inWindow) { inWindow = true; winStartIdx = day; }
          } else if (inWindow) {
            flushWindow(day - 1);
            inWindow = false;
          }
        }
        if (inWindow) flushWindow(totalDays);
      }
    }
  }

  return windows.sort((a, b) => a.startDate.getTime() - b.startDate.getTime() || a.minOrb - b.minOrb);
}

export function computeWesternPaidTransits(
  api: QizhengAstronomyApi,
  targets: Array<{ point: TransitNatalPoint; longitude: number }>,
  referenceDate: Date,
  months = 18,
): { windows: WesternTransitWindow[]; usedExtendedOrb: boolean } {
  const stdWindows = scanTransitsWithOrb(
    api,
    targets,
    referenceDate,
    months,
    (p) => TRANSIT_STANDARD_ORB[p],
    false,
  );
  if (stdWindows.length >= 2) {
    return { windows: stdWindows, usedExtendedOrb: false };
  }
  const extWindows = scanTransitsWithOrb(
    api,
    targets,
    referenceDate,
    months,
    () => TRANSIT_EXTENDED_ORB,
    true,
  );
  // Keep all standard windows, add non-overlapping extended windows clearly marked
  const merged = [...stdWindows];
  for (const ew of extWindows) {
    const overlaps = merged.some(
      (mw) => mw.movingPlanet === ew.movingPlanet
        && mw.natalPoint === ew.natalPoint
        && mw.aspect === ew.aspect
        && mw.startDate.getTime() <= ew.endDate.getTime()
        && ew.startDate.getTime() <= mw.endDate.getTime(),
    );
    if (!overlaps) merged.push(ew);
  }
  merged.sort((a, b) => a.startDate.getTime() - b.startDate.getTime() || a.minOrb - b.minOrb);
  return { windows: merged, usedExtendedOrb: merged.some((w) => w.isExtendedOrb) };
}

const EXTRA_HANS: Array<[string, string]> = [
  ["宮", "宫"], ["軸", "轴"], ["點", "点"], ["頂", "顶"], ["廟", "庙"],
  ["勢", "势"], ["曜", "曜"], ["衛", "卫"], ["盤", "盘"], ["製", "制"],
  ["普拉西德制", "普拉西德制"], ["熱", "热"], ["帶", "带"], ["黃", "黄"], ["道", "道"],
  ["風", "风"], ["開", "开"], ["創", "创"], ["變", "变"], ["動", "动"],
  ["進", "进"], ["退", "退"], ["逆", "逆"], ["順", "顺"], ["處", "处"],
  ["蠍", "蝎"], ["獅", "狮"], ["魚", "鱼"], ["雙", "双"], ["牡羊", "白羊"],
  ["運", "运"], ["過", "过"], ["轉", "转"], ["變", "变"], ["週", "周"],
  ["壓", "压"], ["穩", "稳"], ["紮", "扎"], ["紮實", "扎实"], ["實", "实"],
  ["際", "际"], ["細", "细"], ["膩", "腻"], ["靈", "灵"], ["感", "感"],
  ["覺", "觉"], ["情緒", "情绪"], ["緒", "绪"], ["專", "专"], ["學", "学"],
  ["習", "习"], ["積", "积"], ["層", "层"], ["獨", "独"], ["難", "难"],
  ["擇", "择"], ["檢", "检"], ["確", "确"], ["認", "认"], ["頭", "头"],
  ["緣", "缘"], ["質", "质"], ["邊", "边"], ["界", "界"], ["歸", "归"],
  ["護", "护"], ["顧", "顾"], ["財", "财"], ["業", "业"], ["親", "亲"],
  ["侶", "侣"], ["價", "价"], ["觀", "观"], ["傳", "传"], ["統", "统"],
  ["範", "范"], ["圍", "围"], ["餘", "余"], ["據", "据"], ["標", "标"],
  ["簽", "签"], ["與", "与"], ["為", "为"], ["個", "个"], ["這", "这"],
  ["會", "会"], ["對", "对"], ["來", "来"], ["見", "见"], ["說", "说"],
  ["長", "长"], ["經", "经"], ["機", "机"], ["關", "关"], ["準", "准"],
  ["斷", "断"], ["顯", "显"], ["應", "应"], ["協", "协"], ["達", "达"],
  ["離", "离"], ["斂", "敛"], ["節", "节"], ["體", "体"], ["調", "调"],
  ["養", "养"], ["讓", "让"], ["歲", "岁"], ["時", "时"], ["組", "组"],
  ["顆", "颗"], ["貫", "贯"], ["脈", "脉"], ["絡", "络"], ["軸", "轴"],
  ["軌", "轨"], ["釐", "厘"], ["夥", "伙"], ["揮", "挥"], ["團", "团"],
  ["頓", "顿"], ["幹", "干"], ["勁", "劲"], ["頻", "频"], ["檯", "台"],
  ["寬", "宽"], ["闊", "阔"], ["鍊", "炼"], ["謹", "谨"], ["碼", "码"],
  ["嘗", "尝"], ["歷", "历"], ["銳", "锐"], ["尋", "寻"], ["盪", "荡"],
  ["佈", "布"], ["鎖", "锁"], ["虛", "虚"], ["負", "负"], ["擔", "担"],
  ["綱", "纲"], ["繫", "系"], ["張", "张"], ["虧", "亏"], ["殘", "残"],
  ["飛", "飞"], ["帳", "账"], ["務", "务"], ["職", "职"],
  ["銜", "衔"], ["擴", "扩"], ["緩", "缓"], ["鬆", "松"], ["緊", "紧"],
  ["顯著", "显著"], ["显着", "显著"], ["透过", "通过"], ["透過", "通过"],
  ["樞紐", "枢纽"], ["牽扯", "牵扯"], ["繞", "绕"], ["彎", "弯"],
  ["圓", "圆"], ["融", "融"], ["傾", "倾"], ["聽", "听"], ["諮", "咨"],
  ["議", "议"], ["條", "条"], ["約", "约"], ["籌", "筹"], ["備", "备"],
  ["醞", "酝"], ["釀", "酿"], ["隱", "隐"], ["畫", "画"], ["劃", "划"],
  ["計", "计"], ["訊", "讯"], ["彈", "弹"], ["築", "筑"], ["堅", "坚"],
  ["執", "执"], ["專", "专"], ["競", "竞"], ["維", "维"], ["續", "续"],
  ["舊", "旧"], ["捨", "舍"], ["優", "优"], ["顯", "显"], ["屬", "属"],
  ["類", "类"], ["際", "际"], ["跨", "跨"], ["區", "区"], ["權", "权"],
  ["衡", "衡"], ["攝", "摄"], ["導", "导"], ["輪", "轮"], ["換", "换"],
  ["註", "注"], ["載", "载"], ["釋", "释"], ["觸", "触"], ["擊", "击"],
  ["沖", "冲"], ["衝", "冲"], ["態", "态"], ["構", "构"], ["總", "总"],
  ["簡", "简"], ["寫", "写"], ["讀", "读"], ["書", "书"], ["號", "号"],
  ["獨", "独"], ["雙", "双"], ["線", "线"], ["慣", "惯"], ["留", "留"],
  ["責", "责"], ["輩", "辈"], ["創", "创"], ["虧", "亏"], ["盈", "盈"],
  ["補", "补"], ["充", "充"], ["缺", "缺"], ["漏", "漏"], ["掃", "扫"],
  ["描", "描"], ["貼", "贴"], ["額", "额"], ["預", "预"], ["期", "期"],
  ["險", "险"], ["驚", "惊"], ["亂", "乱"], ["煩", "烦"], ["雜", "杂"],
  ["錯", "错"], ["誤", "误"], ["覆", "复"], ["重覆", "重复"], ["複", "复"],
  ["豐", "丰"], ["韻", "韵"], ["賢", "贤"], ["獻", "献"], ["樹", "树"],
  ["憑", "凭"], ["馬", "马"], ["烏", "乌"], ["無", "无"], ["幾", "几"],
  ["單", "单"], ["僅", "仅"], ["從", "从"], ["裡", "里"], ["後", "后"],
  ["於", "于"], ["將", "将"], ["當", "当"], ["著", "着"], ["並", "并"],
  ["頸", "颈"], ["專", "专"], ["案", "案"], ["檯", "台"], ["淨", "净"],
  ["衝", "冲"], ["撞", "撞"], ["穩", "稳"], ["執", "执"], ["念", "念"],
  ["協", "协"], ["補", "补"], ["歷", "历"], ["練", "练"], ["捨", "舍"],
  ["養", "养"], ["卻", "却"], ["還", "还"], ["給", "给"], ["讓", "让"],
  ["開", "开"], ["關", "关"], ["動", "动"], ["靜", "静"], ["進", "进"],
  ["退", "退"], ["強", "强"], ["弱", "弱"], ["軟", "软"], ["硬", "硬"],
  ["寬", "宽"], ["窄", "窄"], ["輕", "轻"], ["重", "重"], ["遲", "迟"],
  ["速", "速"], ["轉", "转"], ["折", "折"], ["態", "态"], ["勢", "势"],
];

function toHans(text: string): string {
  let out = toSimplifiedCustomerText(text);
  for (const [s, d] of EXTRA_HANS) out = out.replaceAll(s, d);
  return out;
}

function buildTargetZh(point: TransitNatalPoint): string {
  if (point === "Sun") return "本命太陽";
  if (point === "Moon") return "本命月亮";
  if (point === "Ascendant") return "本命上升點";
  return "本命天頂";
}

function buildGroupedTransitSentencesZh(windows: WesternTransitWindow[], maxGroups = 6): {
  text: string;
  firstWindow: WesternTransitWindow | null;
  omittedGroups: number;
} {
  if (!windows.length) return { text: "", firstWindow: null, omittedGroups: 0 };
  const groups = new Map<string, WesternTransitWindow[]>();
  for (const w of windows) {
    const key = `${w.movingPlanet}|${w.natalPoint}|${w.aspect}`;
    groups.set(key, [...(groups.get(key) ?? []), w]);
  }
  const ordered = [...groups.values()].sort(
    (a, b) => a[0].startDate.getTime() - b[0].startDate.getTime()
      || Math.min(...a.map((x) => x.minOrb)) - Math.min(...b.map((x) => x.minOrb)),
  );
  const shown = ordered.slice(0, maxGroups);
  const omittedGroups = Math.max(0, ordered.length - shown.length);

  const lines = shown.map((list) => {
    const head = list[0];
    const mp = PLANET_ZH[head.movingPlanet];
    const asp = ASPECT_ZH[head.aspect];
    const tgt = buildTargetZh(head.natalPoint);
    const minOrb = Math.min(...list.map((x) => x.minOrb));
    const hasExt = list.some((x) => x.isExtendedOrb);
    const multiPeak = list.length > 1 || list.some((x) => x.retrogradeMultiPeak);
    const spanText = list.map((w) => {
      const peaks = w.peakDates.map(formatDateZh).join("、");
      return `${formatDateZh(w.startDate)}至${formatDateZh(w.endDate)}，高峰 ${peaks}`;
    }).join("；");
    const extraNotes = [
      `最近誤差 ${minOrb.toFixed(1)} 度`,
      multiPeak ? "受逆行影響將重複過境" : "",
      hasExt ? "屬容許度放寬至三度的接近視窗" : "",
    ].filter(Boolean).join("，");
    const theme = TRANSIT_PLANET_THEME[head.movingPlanet];
    const act = TRANSIT_ASPECT_ACTION[head.aspect];
    return `「${mp}${asp}${tgt}」：${spanText}（${extraNotes}）。此段讓${mp}的${theme.keyword}能量作用在${tgt}所掌的「${TRANSIT_TARGET_THEME[head.natalPoint]}」，重點在${theme.theme}，適合${act}，${theme.caution}。`;
  });

  return {
    text: lines.join(""),
    firstWindow: shown[0][0],
    omittedGroups,
  };
}

function countHan(text: string): number {
  return (text.match(/\p{Script=Han}/gu) ?? []).length;
}

export function computeWesternPaidFacts(
  birth: SharedBirthRecord,
  options?: {
    houseSystem?: HouseSystem;
    referenceDate?: Date;
    astronomy?: QizhengAstronomyApi | null;
  },
): WesternPaidFacts {
  const api = options?.astronomy ?? getSyncAstronomy();
  if (!api) throw new Error("Astronomy Engine is unavailable");
  const requestedSystem: HouseSystem = options?.houseSystem ?? "placidus";
  const referenceDate = options?.referenceDate ?? new Date();
  const timeUnknown = Boolean(birth.timeUnknown);

  const utc = localBirthToUtc({
    year: birth.year,
    month: birth.month,
    day: birth.day,
    hour: timeUnknown ? 12 : birth.hour,
    minute: timeUnknown ? 0 : birth.minute,
    timezone: birth.city.timezone,
  });

  let angles: ChartAngles | null = null;
  let houseChart: HouseChart | null = null;
  let earlyHouse: HouseChart | null = null;
  let lateHouse: HouseChart | null = null;
  let fellBackToWhole = false;
  let effectiveHouseSystem: HouseSystem = requestedSystem;

  const earlyDate = timeUnknown
    ? localBirthToUtc({ year: birth.year, month: birth.month, day: birth.day, hour: 0, minute: 0, timezone: birth.city.timezone })
    : new Date(utc.getTime() - 120_000);
  const lateDate = timeUnknown
    ? localBirthToUtc({ year: birth.year, month: birth.month, day: birth.day, hour: 23, minute: 59, timezone: birth.city.timezone })
    : new Date(utc.getTime() + 120_000);

  if (!timeUnknown) {
    angles = computeAngles({
      date: utc,
      gmstDegrees: gmstDegrees(utc),
      latitude: birth.city.latitude,
      longitude: birth.city.longitude,
    });
    const rawHouses = computeHouses(angles, birth.city.latitude, requestedSystem);
    if (rawHouses.fallback) {
      fellBackToWhole = true;
      effectiveHouseSystem = "whole";
      houseChart = computeHouses(angles, birth.city.latitude, "whole");
    } else {
      houseChart = rawHouses;
      effectiveHouseSystem = rawHouses.system;
    }
    const earlyAngles = computeAngles({
      date: earlyDate,
      gmstDegrees: gmstDegrees(earlyDate),
      latitude: birth.city.latitude,
      longitude: birth.city.longitude,
    });
    const lateAngles = computeAngles({
      date: lateDate,
      gmstDegrees: gmstDegrees(lateDate),
      latitude: birth.city.latitude,
      longitude: birth.city.longitude,
    });
    earlyHouse = computeHouses(earlyAngles, birth.city.latitude, effectiveHouseSystem);
    lateHouse = computeHouses(lateAngles, birth.city.latitude, effectiveHouseSystem);
  }

  const planets: WesternPaidPlanet[] = TEN_MODERN_PLANETS.map((key) => {
    const lon = eclipticLon(api, key, utc);
    const earlyLon = eclipticLon(api, key, earlyDate);
    const lateLon = eclipticLon(api, key, lateDate);
    const retroPrev = eclipticLon(api, key, new Date(utc.getTime() - DAY_MS));
    const retroNext = eclipticLon(api, key, new Date(utc.getTime() + DAY_MS));
    const s = signOf(lon);
    const signReliable = s === signOf(earlyLon) && s === signOf(lateLon);
    let house: number | null = null;
    let cuspBoundary: [number, number] | null = null;
    if (houseChart && earlyHouse && lateHouse) {
      house = houseOf(lon, houseChart);
      const bH = houseOf(earlyLon, earlyHouse);
      const aH = houseOf(lateLon, lateHouse);
      if (bH !== house || aH !== house) {
        const pair = [bH, house, aH].filter((v, i, arr) => arr.indexOf(v) === i).sort((x, y) => x - y);
        cuspBoundary = [pair[0], pair[pair.length - 1]];
      }
    }
    const isClassical = (CLASSICAL_ORDER as readonly string[]).includes(key);
    return {
      key,
      longitude: lon,
      signIndex: s,
      degreeInSign: lon - s * 30,
      retrograde: signedDelta(retroNext - retroPrev) < 0,
      house,
      cuspBoundary,
      signReliable,
      dignity: isClassical ? getWesternDignity(key as ClassicalPlanetKey, s) : null,
    };
  });

  const planetMap = new Map(planets.map((p) => [p.key, p]));
  const sun = planetMap.get("Sun")!;
  const moon = planetMap.get("Moon")!;
  const moonStartLon = eclipticLon(api, "Moon", earlyDate);
  const moonEndLon = eclipticLon(api, "Moon", lateDate);
  const phase = computeMoonPhase(sun.longitude, moon.longitude);

  const aspectPoints = planets
    .filter((p) => p.signReliable && (!timeUnknown || p.key !== "Moon"))
    .map((p) => decoratePosition(p.key, p.longitude, p.retrograde));
  const allAspects = calculateMajorAspects(aspectPoints);

  const sunMoonAspect = allAspects.find(
    (a) => (a.a === "Sun" && a.b === "Moon") || (a.a === "Moon" && a.b === "Sun"),
  ) ?? null;

  const sunMoon: SunMoonFact = {
    elongation: phase.elongation,
    phaseIndex: phase.phaseIndex,
    phaseName: phase.phaseName,
    sunSignIndex: sun.signIndex,
    moonSignIndex: moon.signIndex,
    moonSignStartOfDay: signOf(moonStartLon),
    moonSignEndOfDay: signOf(moonEndLon),
    moonCrossesSign: signOf(moonStartLon) !== signOf(moonEndLon),
    aspect: sunMoonAspect,
    sameElement: elementOfSign(sun.signIndex) === elementOfSign(moon.signIndex),
    sameModality: modalityOfSign(sun.signIndex) === modalityOfSign(moon.signIndex),
  };

  let ascRuler: WesternPaidFacts["ascRuler"] = null;
  const houseRulers: WesternHouseRulerFact[] = [];
  if (!timeUnknown && angles && houseChart) {
    const ascSign = signOf(angles.ascendant);
    const rulerKey = traditionalRuler(ascSign);
    const rulerPos = planetMap.get(rulerKey)!;
    ascRuler = {
      planet: rulerKey,
      signIndex: rulerPos.signIndex,
      house: rulerPos.house,
      cuspBoundary: rulerPos.cuspBoundary,
      dignity: getWesternDignity(rulerKey, rulerPos.signIndex),
      retrograde: rulerPos.retrograde,
      aspects: allAspects.filter((a) => a.a === rulerKey || a.b === rulerKey),
    };

    for (const h of [2, 6, 7, 10] as const) {
      const cuspLon = houseChart.cusps[h - 1];
      const cuspSign = signOf(cuspLon);
      const hrKey = traditionalRuler(cuspSign);
      const hrPos = planetMap.get(hrKey)!;
      const occupants = planets.filter((p) => p.house === h).map((p) => p.key);
      houseRulers.push({
        sourceHouse: h,
        cuspLongitude: cuspLon,
        cuspSignIndex: cuspSign,
        ruler: hrKey,
        rulerSignIndex: hrPos.signIndex,
        rulerHouse: hrPos.house,
        rulerCuspBoundary: hrPos.cuspBoundary,
        rulerDignity: getWesternDignity(hrKey, hrPos.signIndex),
        rulerRetrograde: hrPos.retrograde,
        occupants,
      });
    }
  }

  const scanStart = new Date(Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
  ));
  const scanEnd = new Date(scanStart.getTime() + Math.ceil(18 * 30.4375) * DAY_MS);

  const transitTargets: Array<{ point: TransitNatalPoint; longitude: number }> = [
    { point: "Sun", longitude: sun.longitude },
  ];
  if (!timeUnknown && angles) {
    transitTargets.push({ point: "Moon", longitude: moon.longitude });
    transitTargets.push({ point: "Ascendant", longitude: angles.ascendant });
    transitTargets.push({ point: "MC", longitude: angles.mc });
  }

  const { windows: transitWindows, usedExtendedOrb } = computeWesternPaidTransits(
    api,
    transitTargets,
    scanStart,
    18,
  );

  const currentOuterHouses: WesternPaidFacts["currentOuterHouses"] = houseChart
    ? TRANSIT_MOVING_PLANETS.map((planet) => {
      const curLon = eclipticLon(api, planet, scanStart);
      return { planet, house: houseOf(curLon, houseChart!), signIndex: signOf(curLon) };
    })
    : [];

  return {
    timeUnknown,
    houseSystemRequested: requestedSystem,
    effectiveHouseSystem,
    fellBackToWhole,
    referenceUtc: utc,
    scanStart,
    scanEnd,
    angles,
    cusps: houseChart ? houseChart.cusps : null,
    planets,
    ascRuler,
    houseRulers,
    sunMoon,
    allAspects,
    transitWindows,
    usedExtendedOrb,
    currentOuterHouses,
  };
}

function buildTraditionalChapters(facts: WesternPaidFacts): WesternPaidChapter[] {
  const houseSysZh = HOUSE_SYSTEM_ZH[facts.effectiveHouseSystem];
  const systemFallbackNote = facts.fellBackToWhole
    ? "因出生地緯度偏高，普拉西德制無法求解，故本次統一採用整宮制。"
    : `本次解讀全篇統一採用熱帶黃道與${houseSysZh}，並以單一天文星曆計算十大行星與行運。`;
  const dignityRuleNote = "古典七曜守護與基本尊貴度體系採太陽至土星（入廟、曜升、落陷、失勢與平常），並納入天王星、海王星、冥王星的本命相位與行運。";
  const planetByKey = new Map(facts.planets.map((p) => [p.key, p]));

  if (facts.timeUnknown) {
    const ch1: WesternPaidChapter = {
      number: 1,
      title: "一、命盤定調與資料範圍說明",
      body: `因未提供精確出生時間，無法定出上升點、天頂與十二宮位，故本報告省略上升點、天頂、命主星、第二／六／七／十宮宮主飛宮，以及對上升點與天頂的行運段落。${dignityRuleNote}以下保留在出生當日穩定可查的行星星座尊貴度、日月關係，以及外行星對本命太陽的十八個月實算行運。`,
      highlight: "先掌握確定無誤的太陽與七曜星座結構，已足以建立清楚的性格與階段方向。",
      caution: "缺少出生時分時不宜套用宮位、命主星或上升點相關論述，以免偏離真實盤面。",
      action: "取得確實出生鐘點後重新排盤，即可補齊上升點、命主星、宮主飛宮與四軸行運。",
    };

    const dignityLines = CLASSICAL_ORDER.map((k) => {
      const p = planetByKey.get(k)!;
      if (k === "Moon" && facts.sunMoon.moonCrossesSign) {
        return `月亮當日由${SIGN_ZH[facts.sunMoon.moonSignStartOfDay]}座跨入${SIGN_ZH[facts.sunMoon.moonSignEndOfDay]}座（星座隨時間變動，不單判廟陷）`;
      }
      const label = DIGNITY_ZH[p.dignity!];
      return `${PLANET_ZH[k]}落${SIGN_ZH[p.signIndex]}座${label === "平常" ? "" : `（${label}）`}`;
    });
    const phaseInfo = MOON_PHASE_INFO[facts.sunMoon.phaseIndex];
    const moonSpanText = facts.sunMoon.moonCrossesSign
      ? `出生當日零時至深夜，月亮自${SIGN_ZH[facts.sunMoon.moonSignStartOfDay]}座移往${SIGN_ZH[facts.sunMoon.moonSignEndOfDay]}座，橫跨星座交界；情緒節奏可能兼帶兩座色彩，實際取決於出生時分。`
      : `出生當日月亮穩定落在${SIGN_ZH[facts.sunMoon.moonSignIndex]}座，以正午基準與太陽形成「${phaseInfo.name}」格局，展現「${SIGN_STYLE[facts.sunMoon.moonSignIndex]}」的內在底色。`;

    const ch2: WesternPaidChapter = {
      number: 2,
      title: "二、七曜基本尊貴度與日月關係",
      body: `古典七曜依當日星座位置分布如下：${dignityLines.join("、")}。太陽落${SIGN_ZH[facts.sunMoon.sunSignIndex]}座，核心氣質偏向「${SIGN_STYLE[facts.sunMoon.sunSignIndex]}」。${moonSpanText}此月相${phaseInfo.trait}。`,
      highlight: "太陽與已定座的古典七曜能勾勒出穩定的行事風格與價值重心。",
      caution: "若當日月亮跨越兩座交界，請保留雙向彈性，待確認出生時分再細分情緒側重。",
      action: `${phaseInfo.advice}。`,
    };

    const groupedSun = buildGroupedTransitSentencesZh(facts.transitWindows, 6);
    const transitBody = groupedSun.text
      ? groupedSun.text
      : `自${formatDateZh(facts.scanStart)}至${formatDateZh(facts.scanEnd)}，外行星在容許度三度內未與本命太陽形成合相、刑相、沖相或拱相；這段時期偏向依既有規劃穩健推進。`;
    const ch3: WesternPaidChapter = {
      number: 3,
      title: "三、未來十二至十八個月實算行運（對本命太陽）",
      body: `行運掃描區間為${formatDateZh(facts.scanStart)}至${formatDateZh(facts.scanEnd)}；採固定容許度：木星與土星正負二點五度，天王星、海王星與冥王星正負二度${facts.usedExtendedOrb ? "（命中較少時另補容許度正負三度之接近視窗並逐項標註）" : ""}。因未提供出生時間，僅針對本命太陽計算外行星行運。${transitBody}`,
      highlight: "集中留意高峰日期前後幾週，把重要決定安排在節奏最清晰的區段。",
      caution: "行運描繪的是階段焦點與考驗，而非註定發生的單一事件。",
      action: "在高峰日期前後保留回顧時間，依據現實工作與財務狀態調整投入比例。",
    };

    return [ch1, ch2, ch3];
  }

  // ── Full-precision 4 chapters ──
  const angles = facts.angles!;
  const ascSign = signOf(angles.ascendant);
  const mcSign = signOf(angles.mc);
  const ascRuler = facts.ascRuler!;
  const rulerZh = PLANET_ZH[ascRuler.planet];
  const rulerPos = planetByKey.get(ascRuler.planet)!;
  const rulerBoundaryText = ascRuler.cuspBoundary
    ? `，靠近第 ${ascRuler.cuspBoundary[0]} 與第 ${ascRuler.cuspBoundary[1]} 宮交界（目前採計第 ${ascRuler.house} 宮，受出生分鐘微差影響）`
    : "";
  const rulerDignityClause = ascRuler.dignity === "peregrine"
    ? "基本尊貴度屬平常，主要靠後天歷練與相位引導發揮"
    : `基本尊貴度屬「${DIGNITY_ZH[ascRuler.dignity]}」，${ascRuler.dignity === "domicile" || ascRuler.dignity === "exaltation" ? PLANET_ROLE[ascRuler.planet].strong : PLANET_ROLE[ascRuler.planet].weak}`;
  const rulerRetro = ascRuler.retrograde ? "，本命逆行意味著能量偏重反覆內化與修正" : "";

  const rulerAspectLines = (() => {
    const byType = new Map<AspectName, Array<{ other: ModernPlanetKey; orb: number }>>();
    for (const a of ascRuler.aspects.slice(0, 5)) {
      const other = (a.a === ascRuler.planet ? a.b : a.a) as ModernPlanetKey;
      byType.set(a.type, [...(byType.get(a.type) ?? []), { other, orb: a.orb }]);
    }
    return [...byType.entries()].map(([type, items]) => {
      const targets = items.map((x) => `${PLANET_ZH[x.other]}（容許度 ${x.orb.toFixed(1)} 度）`).join("、");
      return `與${targets}${items.length > 1 ? "皆" : ""}形成${ASPECT_ZH[type]}，${ASPECT_STYLE[type]}`;
    });
  })();
  const rulerAspectText = rulerAspectLines.length
    ? `命主星的主要相位顯示：${rulerAspectLines.join("；")}。`
    : "命主星在目前容許度內未與其他星體形成主要相位，運作相對獨立純粹，較少受到外來牽制。";

  const ch1: WesternPaidChapter = {
    number: 1,
    title: "一、命盤定調與命主星",
    body: `${systemFallbackNote}${dignityRuleNote}上升點落於${formatSignPosZh(ascSign, angles.ascendant - ascSign * 30)}，對外的起手姿態偏向「${SIGN_STYLE[ascSign]}」；天頂落於${formatSignPosZh(mcSign, angles.mc - mcSign * 30)}，公開舞台重視「${SIGN_STYLE[mcSign]}」。上升點的古典守護星即為本盤命主星，由${rulerZh}擔綱，現落${formatSignPosZh(ascRuler.signIndex, rulerPos.degreeInSign)}、第 ${ascRuler.house} 宮${rulerBoundaryText}；${rulerDignityClause}${rulerRetro}。這表示人生主軸會優先圍繞「${HOUSE_INFO[ascRuler.house! - 1].scene}」展開，並帶著「${SIGN_STYLE[ascRuler.signIndex]}」的行事節奏。${rulerAspectText}`,
    highlight: `命主星${rulerZh}落第 ${ascRuler.house} 宮，主動投入「${HOUSE_INFO[ascRuler.house! - 1].scene}」最容易凝聚個人方向感。`,
    caution: ascRuler.dignity === "detriment" || ascRuler.dignity === "fall"
      ? `${rulerZh}處於「${DIGNITY_ZH[ascRuler.dignity]}」，在推動自身議題時容易先感阻力，不宜急於一步到位。`
      : ascRuler.retrograde
        ? `命主星${rulerZh}逆行，外顯速度未必最快，切勿拿他人的步調催促自己。`
        : `當上升點與天頂的風格不同調時，外在應酬與真正追求的志業容易拉開距離。`,
    action: `定期檢視自己在「${HOUSE_INFO[ascRuler.house! - 1].scene}」的投入成果，讓命主星的強項落到可追蹤的行動上。`,
  };

  // Chapter 2: Classical 7-planet dignities & Sun-Moon relationship
  const strongList = CLASSICAL_ORDER.filter((k) => {
    const d = planetByKey.get(k)!.dignity!;
    return d === "domicile" || d === "exaltation";
  }).map((k) => {
    const p = planetByKey.get(k)!;
    return `${PLANET_ZH[k]}落${SIGN_ZH[p.signIndex]}座（${DIGNITY_ZH[p.dignity!]}）`;
  });
  const weakList = CLASSICAL_ORDER.filter((k) => {
    const d = planetByKey.get(k)!.dignity!;
    return d === "detriment" || d === "fall";
  }).map((k) => {
    const p = planetByKey.get(k)!;
    return `${PLANET_ZH[k]}落${SIGN_ZH[p.signIndex]}座（${DIGNITY_ZH[p.dignity!]}）`;
  });
  const neutralCount = 7 - strongList.length - weakList.length;
  const dignitySummary = [
    strongList.length ? `具優勢的星體有${strongList.join("、")}` : "七曜中未見入廟或曜升星體",
    weakList.length ? `需留心調適的有${weakList.join("、")}` : "未見落陷或失勢星體",
    neutralCount > 0 ? `其餘 ${neutralCount} 顆古典行星屬平常，發揮空間取決於落宮與相位` : "",
  ].filter(Boolean).join("；") + "。";

  const elements: Record<"fire" | "earth" | "air" | "water", number> = { fire: 0, earth: 0, air: 0, water: 0 };
  const modalities: Record<"cardinal" | "fixed" | "mutable", number> = { cardinal: 0, fixed: 0, mutable: 0 };
  const retroPlanets: string[] = [];
  for (const p of facts.planets) {
    elements[elementOfSign(p.signIndex)] += 1;
    modalities[modalityOfSign(p.signIndex)] += 1;
    if (p.retrograde) retroPlanets.push(PLANET_ZH[p.key]);
  }
  const topEl = (Object.entries(elements) as Array<["fire" | "earth" | "air" | "water", number]>).sort((a, b) => b[1] - a[1]);
  const topMod = (Object.entries(modalities) as Array<["cardinal" | "fixed" | "mutable", number]>).sort((a, b) => b[1] - a[1]);
  const balanceText = `十大行星元素分布以${ELEMENT_ZH[topEl[0][0]]}最多（${topEl[0][1]} 顆），模式以${MODALITY_ZH[topMod[0][0]]}為主（${topMod[0][1]} 顆）${retroPlanets.length ? `；逆行星體包括${retroPlanets.join("、")}，相關課題較適合反覆打磨而非倉促拍板` : "；十大行星皆呈順行，外部推進節奏相對明快"}。`;

  const sun = planetByKey.get("Sun")!;
  const moon = planetByKey.get("Moon")!;
  const phaseInfo = MOON_PHASE_INFO[facts.sunMoon.phaseIndex];
  const sunEl = ELEMENT_ZH[elementOfSign(facts.sunMoon.sunSignIndex)];
  const moonEl = ELEMENT_ZH[elementOfSign(facts.sunMoon.moonSignIndex)];
  const sunMod = MODALITY_ZH[modalityOfSign(facts.sunMoon.sunSignIndex)];
  const moonMod = MODALITY_ZH[modalityOfSign(facts.sunMoon.moonSignIndex)];
  const smAspectText = facts.sunMoon.aspect
    ? `日月之間形成${ASPECT_ZH[facts.sunMoon.aspect.type]}（容許度 ${facts.sunMoon.aspect.orb.toFixed(1)} 度），${ASPECT_STYLE[facts.sunMoon.aspect.type]}。`
    : "日月未形成容許度內的主要相位，外在目標與情緒需求較常各自分開運作，需要刻意安排交會點。";
  const smCompat = facts.sunMoon.sameElement
    ? `兩者同屬${sunEl}，內外氣質呼應度高，決定方向時較容易上下一致。`
    : facts.sunMoon.sameModality
      ? `雖分屬${sunEl}與${moonEl}，但同為${sunMod}模式，面對改變時會展現相近的推進步調。`
      : `太陽屬${sunEl}${sunMod}、月亮屬${moonEl}${moonMod}，外在追求與內心需求風格不同，並不等於衝突，而是需要分別給予舞台。`;

  const ch2: WesternPaidChapter = {
    number: 2,
    title: "二、七曜基本尊貴度與日月關係",
    body: `古典七曜尊貴度結構：${dignitySummary}${balanceText}日月關係方面，本命太陽落${SIGN_ZH[sun.signIndex]}座第 ${sun.house} 宮，月亮落${SIGN_ZH[moon.signIndex]}座第 ${moon.house} 宮，黃經相距 ${facts.sunMoon.elongation.toFixed(1)} 度，屬「${phaseInfo.name}」階段；此月相${phaseInfo.trait}。${smAspectText}${smCompat}`,
    highlight: strongList.length
      ? `優先善用${strongList[0]}這股穩定資源，作為面對壓力時的支撐點。`
      : `以「${phaseInfo.name}」特有的節奏推進目標，不急著模仿他人步調。`,
    caution: weakList.length
      ? `本命${weakList.join("、")}在對應領域較耗心力，調整預期與方法比硬撐更有效。`
      : `當太陽與月亮各自落入不同生活場域時，若長期偏重一邊，另一端容易累積疲憊。`,
    action: `${phaseInfo.advice}。`,
  };

  // Chapter 3: House rulers flying for Houses 2, 6, 7, 10
  const flyParts = facts.houseRulers.map((hr) => {
    const srcInfo = HOUSE_INFO[hr.sourceHouse - 1];
    const destH = hr.rulerHouse!;
    const rulerName = PLANET_ZH[hr.ruler];
    const digNote = hr.rulerDignity === "peregrine" ? "" : `（${DIGNITY_ZH[hr.rulerDignity]}）`;
    const boundaryNote = hr.rulerCuspBoundary
      ? `，靠近第 ${hr.rulerCuspBoundary[0]} 與第 ${hr.rulerCuspBoundary[1]} 宮交界`
      : "";
    const retroNote = hr.rulerRetrograde ? "、逆行" : "";
    const occText = hr.occupants.length
      ? `宮內有${hr.occupants.map((o) => PLANET_ZH[o]).join("、")}進駐`
      : `空宮，相關事務轉由宮主星帶往第 ${destH} 宮顯現`;
    const linkText = RULER_DEST_LINK[hr.sourceHouse][destH - 1];
    return `【${srcInfo.name}・${RULER_SOURCE_FOCUS[hr.sourceHouse]}】宮頭落${SIGN_ZH[hr.cuspSignIndex]}座，古典宮主星為${rulerName}，飛入第 ${destH} 宮${SIGN_ZH[hr.rulerSignIndex]}座${digNote}${retroNote}${boundaryNote}；${occText}。${linkText}。`;
  });

  const boundaryPlanets = facts.planets.filter((p) => p.cuspBoundary !== null);
  const boundarySummary = boundaryPlanets.length
    ? `另行註記：${boundaryPlanets.map((p) => `${PLANET_ZH[p.key]}靠近第 ${p.cuspBoundary![0]} 與第 ${p.cuspBoundary![1]} 宮交界（當前採計第 ${p.house} 宮）`).join("、")}，解讀時已保留邊界彈性，其餘已定盤面照常完整分析。`
    : "本盤十大行星在出生前後兩分鐘內落宮皆穩定，未跨越宮頭邊界。";

  const ch3: WesternPaidChapter = {
    number: 3,
    title: "三、四大領域宮主飛宮",
    body: `依${houseSysZh}取第二、六、七、十宮宮頭及其古典宮主星飛宮如下：${flyParts.join("")}${boundarySummary}`,
    highlight: `第 10 宮主${PLANET_ZH[facts.houseRulers[3].ruler]}飛入第 ${facts.houseRulers[3].rulerHouse} 宮、第 2 宮主${PLANET_ZH[facts.houseRulers[0].ruler]}飛入第 ${facts.houseRulers[0].rulerHouse} 宮，將事業與資源放在這條主軸經營最能見效。`,
    caution: `第 6 宮主${PLANET_ZH[facts.houseRulers[1].ruler]}飛入第 ${facts.houseRulers[1].rulerHouse} 宮，留意日常負荷是否暗中牽動「${HOUSE_INFO[facts.houseRulers[1].rulerHouse! - 1].scene}」。`,
    action: `合作開始前，先對照第 7 宮主${PLANET_ZH[facts.houseRulers[2].ruler]}所落的第 ${facts.houseRulers[2].rulerHouse} 宮（「${HOUSE_INFO[facts.houseRulers[2].rulerHouse! - 1].scene}」），把期待與分工談清楚。`,
  };

  // Chapter 4: Real 12-18 month outer-planet transits
  const jupHouse = facts.currentOuterHouses.find((x) => x.planet === "Jupiter");
  const satHouse = facts.currentOuterHouses.find((x) => x.planet === "Saturn");
  const outerHouseNote = jupHouse && satHouse
    ? `基準日當期行運位置：木星正經過本命第 ${jupHouse.house} 宮（${SIGN_ZH[jupHouse.signIndex]}座），帶來「${HOUSE_INFO[jupHouse.house - 1].scene}」的成長題材；土星正經過本命第 ${satHouse.house} 宮（${SIGN_ZH[satHouse.signIndex]}座），提醒在「${HOUSE_INFO[satHouse.house - 1].scene}」建立務實邊界。`
    : "";

  const grouped = buildGroupedTransitSentencesZh(facts.transitWindows, 6);
  const transitText = grouped.text
    ? grouped.text
    : "在掃描區間與放寬至三度的接近容許度內，暫未出現精確觸動四大本命點的視窗，這段時期較適合沿用當前木星與土星所經宮位的步調穩健累積。";
  const moreNote = grouped.omittedGroups > 0
    ? `（另有 ${grouped.omittedGroups} 組較次要的行運組合，以上優先列出六組具代表性的重點視窗。）`
    : "";

  const ch4: WesternPaidChapter = {
    number: 4,
    title: "四、未來十二至十八個月實算行運",
    body: `掃描區間為${formatDateZh(facts.scanStart)}至${formatDateZh(facts.scanEnd)}，逐日比對行運木星、土星、天王星、海王星與冥王星對本命太陽、月亮、上升點與天頂形成的合相、刑相、沖相與拱相。容許度固定為：木星與土星正負二點五度，天王星、海王星與冥王星正負二度${facts.usedExtendedOrb ? "；因精確命中較少，已補充容許度放寬至三度的接近視窗並明確標註" : ""}。${outerHouseNote}${transitText}${moreNote}`,
    highlight: grouped.firstWindow
      ? `近期最先展開的是${PLANET_ZH[grouped.firstWindow.movingPlanet]}${ASPECT_ZH[grouped.firstWindow.aspect]}${buildTargetZh(grouped.firstWindow.natalPoint)}（${formatDateZh(grouped.firstWindow.startDate)}起），可提前一個月備妥相應計畫。`
      : "這段時期少了劇烈的外部催促，正適合踏實深化手上已有基礎。",
    caution: "行運高峰代表議題最容易浮上檯面的時期，若多個視窗重疊，記得替自己留出決策緩衝。",
    action: "把各段高峰日期標入行事曆，在前後兩週避免過度塞滿承諾，以實際回饋逐步微調。",
  };

  return [ch1, ch2, ch3, ch4];
}

function buildEnglishChapters(facts: WesternPaidFacts): WesternPaidChapter[] {
  const sys = HOUSE_SYSTEM_EN[facts.effectiveHouseSystem];
  const winList = facts.transitWindows.slice(0, 6).map((w) => {
    const peaks = w.peakDates.map(formatDateEn).join(", ");
    return `${PLANET_EN[w.movingPlanet]} ${ASPECT_EN[w.aspect]} natal ${w.natalPoint} (${formatDateEn(w.startDate)} – ${formatDateEn(w.endDate)}, peak ${peaks}, min orb ${w.minOrb.toFixed(1)}°)`;
  }).join("; ");

  if (facts.timeUnknown) {
    return [
      {
        number: 1,
        title: "I. Scope & omitted houses",
        body: "Exact birth time is unknown, so Ascendant, MC, chart ruler, houses 2/6/7/10 rulerships, and angle transits are intentionally omitted. Essential dignities use the classical seven planets (Sun through Saturn).",
        highlight: "Sign-based planetary structure remains reliable.",
        caution: "Avoid applying house-based conclusions without a recorded time.",
        action: "Add a documented birth minute to unlock angles and house rulerships.",
      },
      {
        number: 2,
        title: "II. Classical dignities & Sun–Moon",
        body: `Sun in ${SIGN_EN[facts.sunMoon.sunSignIndex]}; Moon spans ${SIGN_EN[facts.sunMoon.moonSignStartOfDay]} to ${SIGN_EN[facts.sunMoon.moonSignEndOfDay]} (${facts.sunMoon.moonCrossesSign ? "crosses sign boundary" : "stable sign"}). Phase: ${facts.sunMoon.phaseIndex + 1}/8.`,
        highlight: "Classical dignities describe baseline strength by sign.",
        caution: "Check lunar sign variation when born near a sign ingress.",
        action: "Review how your goals align with emotional rest.",
      },
      {
        number: 3,
        title: "III. Real 18-month Sun transits",
        body: `Window: ${formatDateEn(facts.scanStart)} to ${formatDateEn(facts.scanEnd)} (orbs: Jupiter/Saturn ±2.5°, outer planets ±2.0°). ${winList || "No exact transit inside orb."}`,
        highlight: "Track peak dates for focused reflection.",
        caution: "Transits describe timing themes, not guaranteed events.",
        action: "Plan key reviews around peak dates.",
      },
    ];
  }

  const ar = facts.ascRuler!;
  const fly = facts.houseRulers.map((hr) =>
    `H${hr.sourceHouse} (${SIGN_EN[hr.cuspSignIndex]}) ruler ${PLANET_EN[hr.ruler]} (${DIGNITY_EN[hr.rulerDignity]}) -> H${hr.rulerHouse}`,
  ).join("; ");

  return [
    {
      number: 1,
      title: "I. Frame & Chart Ruler",
      body: `Tropical zodiac, ${sys}${facts.fellBackToWhole ? " (high-latitude fallback)" : ""}. Ascendant in ${SIGN_EN[signOf(facts.angles!.ascendant)]}; chart ruler ${PLANET_EN[ar.planet]} in ${SIGN_EN[ar.signIndex]} H${ar.house} (${DIGNITY_EN[ar.dignity]}).`,
      highlight: `Focus initiative around H${ar.house}.`,
      caution: "Distinguish essential dignity from lived habit.",
      action: "Align visible role with long-term values.",
    },
    {
      number: 2,
      title: "II. Dignities & Sun–Moon",
      body: `Sun in ${SIGN_EN[facts.sunMoon.sunSignIndex]}, Moon in ${SIGN_EN[facts.sunMoon.moonSignIndex]}, elongation ${facts.sunMoon.elongation.toFixed(1)}°.`,
      highlight: "Balance solar direction with lunar pacing.",
      caution: "Review retrograde and debilitated placements patiently.",
      action: "Check daily energy rhythms.",
    },
    {
      number: 3,
      title: "III. House Rulers (2, 6, 7, 10)",
      body: fly,
      highlight: "Follow the ruler to trace where each life topic manifests.",
      caution: "Note cusp-adjacent planets carefully.",
      action: "Clarify expectations in partnerships and workload.",
    },
    {
      number: 4,
      title: "IV. Real 18-month Transits",
      body: `Window: ${formatDateEn(facts.scanStart)} to ${formatDateEn(facts.scanEnd)}. ${winList || "No exact transit inside orb."}`,
      highlight: "Prioritize the tightest peaks.",
      caution: "Not a prediction of fixed outcomes.",
      action: "Buffer commitments near peak dates.",
    },
  ];
}

export function buildWesternPaidReading(
  birth: SharedBirthRecord,
  options?: {
    houseSystem?: HouseSystem;
    referenceDate?: Date;
    locale?: WesternPaidLocale;
    astronomy?: QizhengAstronomyApi | null;
  },
): WesternPaidReading {
  const locale: WesternPaidLocale = options?.locale ?? "zh-Hant";
  const facts = computeWesternPaidFacts(birth, options);
  const transitOrbSummary = facts.usedExtendedOrb
    ? "木星／土星 ±2.5°、三王星 ±2.0°（命中較少時補入 ±3.0° 接近視窗）"
    : "木星／土星 ±2.5°、三王星 ±2.0°";

  if (locale === "en") {
    const chapters = buildEnglishChapters(facts);
    return {
      houseSystemLabel: HOUSE_SYSTEM_EN[facts.effectiveHouseSystem],
      facts,
      chapters,
      hanCount: 0,
      transitOrbSummary: "Jupiter/Saturn ±2.5°, outer planets ±2.0°",
    };
  }

  let chapters = buildTraditionalChapters(facts);
  if (locale === "zh-Hans") {
    chapters = chapters.map((c) => ({
      number: c.number,
      title: toHans(c.title),
      body: toHans(c.body),
      highlight: toHans(c.highlight),
      caution: toHans(c.caution),
      action: toHans(c.action),
    }));
  }

  const allText = chapters.map((c) => `${c.body}${c.highlight}${c.caution}${c.action}`).join("");
  const rawHouseLabel = HOUSE_SYSTEM_ZH[facts.effectiveHouseSystem];
  return {
    houseSystemLabel: locale === "zh-Hans" ? toHans(rawHouseLabel) : rawHouseLabel,
    facts,
    chapters,
    hanCount: countHan(allText),
    transitOrbSummary: locale === "zh-Hans" ? toHans(transitOrbSummary) : transitOrbSummary,
  };
}
