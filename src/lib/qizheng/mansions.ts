/**
 * Twenty-eight Lunar Mansions (二十八宿), determinative stars (距星),
 * Life/Body degrees (命度／身度), planetary dignity (廟旺), and Five-Element
 * relations (恩難仇用 / 生我・剋我・我剋・我生・同我) for Qizheng Siyu.
 *
 * Coordinate convention:
 * - Determinative star list follows Wikipedia 「距星」 / 「二十八宿」 (post-1752 Qianlong 17th-year
 *   《儀象考成》 revision: 觜 = λ Ori, 參 = ζ Ori Alnitak, restoring 觜前參後).
 * - J2000.0 ICRS RA/Dec coordinates come from SIMBAD / Hipparcos catalogs (via Wikipedia star pages).
 * - Proper motion is neglected (typically < 0.005°/century for bright determinative stars).
 * - Boundaries are converted to true ecliptic longitude of date using Astronomy Engine's
 *   `Ecliptic(...)` (includes precession + nutation).
 * - Traditional ring order (角→亢→…→畢→觜→參→井→…→軫) is verified strictly without silent
 *   reordering; `computeMansionBoundaries` throws if any adjacent pair inverts.
 *
 * Planetary domicile / dignity convention (通行七政宮主入廟口徑，不杜撰書名):
 * - 宮主：子丑土、寅亥木、卯戌火、辰酉金、巳申水、午日、未月。
 * - 入廟＝居本曜之宮；其餘按宮主五行與本曜五行之生剋區分（得生、洩氣、受制、耗力），
 *   僅供相對強弱之參考。
 *
 * Four Surplus Five-Element assignment (通行中式星命口徑):
 * - 計都（北交點 ji）＝土餘；羅睺（對點 luo）＝火餘；月孛（遠地點 bei）＝水餘；紫氣（傳統虛點 ziqi）＝木餘。
 */

import { computeAngles } from "@/lib/astrology/engine";
import { starTrueEclipticLongitude, type QizhengAstronomyApi } from "./astronomy";
import type { QizhengBodyKey } from "./engine";

export type QizhengElement = "木" | "火" | "土" | "金" | "水";

export type MansionDef = {
  name: string;
  group: "東方青龍" | "北方玄武" | "西方白虎" | "南方朱雀";
  starName: string;
  starId: string;
  raDeg: number;
  decDeg: number;
  lordKey: Exclude<QizhengBodyKey, "ji" | "luo" | "bei" | "ziqi">;
  lordShort: "木" | "金" | "土" | "日" | "月" | "火" | "水";
  element: QizhengElement;
};

export type MansionBoundary = MansionDef & {
  startLon: number;
  endLon: number;
  width: number;
};

export type MansionPlacement = {
  name: string;
  group: MansionDef["group"];
  starName: string;
  degree: number;
  width: number;
  lordKey: MansionDef["lordKey"];
  lordLabel: string;
  lordElement: QizhengElement;
};

export type DignityKind = "入廟" | "同氣" | "得生" | "洩氣" | "耗力" | "受制";

const ra = (h: number, m: number, s: number) => (h + m / 60 + s / 3600) * 15;
const dec = (sign: 1 | -1, d: number, m: number, s: number) => sign * (d + m / 60 + s / 3600);

export const MANSION_DEFS: readonly MansionDef[] = [
  // 東方青龍七宿
  { name: "角", group: "東方青龍", starName: "室女座α（角宿一）", starId: "HIP 65474", raDeg: ra(13, 25, 11.58), decDeg: dec(-1, 11, 9, 40.8), lordKey: "jupiter", lordShort: "木", element: "木" },
  { name: "亢", group: "東方青龍", starName: "室女座κ", starId: "HIP 69427", raDeg: ra(14, 12, 53.75), decDeg: dec(-1, 10, 16, 25.3), lordKey: "venus", lordShort: "金", element: "金" },
  { name: "氐", group: "東方青龍", starName: "天秤座α²", starId: "HIP 72603", raDeg: ra(14, 50, 52.71), decDeg: dec(-1, 16, 2, 30.4), lordKey: "saturn", lordShort: "土", element: "土" },
  { name: "房", group: "東方青龍", starName: "天蠍座π", starId: "HIP 78265", raDeg: ra(15, 58, 51.11), decDeg: dec(-1, 26, 6, 50.8), lordKey: "sun", lordShort: "日", element: "火" },
  { name: "心", group: "東方青龍", starName: "天蠍座σ", starId: "HIP 80112", raDeg: ra(16, 21, 11.32), decDeg: dec(-1, 25, 35, 34.1), lordKey: "moon", lordShort: "月", element: "水" },
  { name: "尾", group: "東方青龍", starName: "天蠍座μ¹", starId: "HIP 82523", raDeg: ra(16, 51, 52.23), decDeg: dec(-1, 38, 2, 50.6), lordKey: "mars", lordShort: "火", element: "火" },
  { name: "箕", group: "東方青龍", starName: "人馬座γ²", starId: "HIP 88635", raDeg: ra(18, 5, 48.48), decDeg: dec(-1, 30, 25, 26.5), lordKey: "mercury", lordShort: "水", element: "水" },
  // 北方玄武七宿
  { name: "斗", group: "北方玄武", starName: "人馬座φ（斗宿三）", starId: "phi Sgr", raDeg: ra(18, 45, 39.38), decDeg: dec(-1, 26, 59, 26.8), lordKey: "jupiter", lordShort: "木", element: "木" },
  { name: "牛", group: "北方玄武", starName: "摩羯座β¹", starId: "beta Cap", raDeg: ra(20, 21, 0.67), decDeg: dec(-1, 14, 46, 53.1), lordKey: "venus", lordShort: "金", element: "金" },
  { name: "女", group: "北方玄武", starName: "寶瓶座ε", starId: "eps Aqr", raDeg: ra(20, 47, 40.55), decDeg: dec(-1, 9, 29, 44.8), lordKey: "saturn", lordShort: "土", element: "土" },
  { name: "虛", group: "北方玄武", starName: "寶瓶座β", starId: "beta Aqr", raDeg: ra(21, 31, 33.53), decDeg: dec(-1, 5, 34, 16.2), lordKey: "sun", lordShort: "日", element: "火" },
  { name: "危", group: "北方玄武", starName: "寶瓶座α", starId: "alp Aqr", raDeg: ra(22, 5, 47.04), decDeg: dec(-1, 0, 19, 11.5), lordKey: "moon", lordShort: "月", element: "水" },
  { name: "室", group: "北方玄武", starName: "飛馬座α", starId: "alp Peg", raDeg: ra(23, 4, 45.65), decDeg: dec(1, 15, 12, 19.0), lordKey: "mars", lordShort: "火", element: "火" },
  { name: "壁", group: "北方玄武", starName: "飛馬座γ", starId: "gam Peg", raDeg: ra(0, 13, 14.15), decDeg: dec(1, 15, 11, 0.9), lordKey: "mercury", lordShort: "水", element: "水" },
  // 西方白虎七宿
  { name: "奎", group: "西方白虎", starName: "仙女座ζ（奎宿二）", starId: "zeta And", raDeg: ra(0, 47, 20.33), decDeg: dec(1, 24, 16, 1.8), lordKey: "jupiter", lordShort: "木", element: "木" },
  { name: "婁", group: "西方白虎", starName: "白羊座β", starId: "beta Ari", raDeg: ra(1, 54, 38.41), decDeg: dec(1, 20, 48, 28.9), lordKey: "venus", lordShort: "金", element: "金" },
  { name: "胃", group: "西方白虎", starName: "白羊座35", starId: "35 Ari", raDeg: ra(2, 43, 27.11), decDeg: dec(1, 27, 42, 25.7), lordKey: "saturn", lordShort: "土", element: "土" },
  { name: "昴", group: "西方白虎", starName: "金牛座17", starId: "17 Tau", raDeg: ra(3, 44, 52.54), decDeg: dec(1, 24, 6, 48.0), lordKey: "sun", lordShort: "日", element: "火" },
  { name: "畢", group: "西方白虎", starName: "金牛座ε", starId: "eps Tau", raDeg: ra(4, 28, 37.0), decDeg: dec(1, 19, 10, 49.6), lordKey: "moon", lordShort: "月", element: "水" },
  { name: "觜", group: "西方白虎", starName: "獵戶座λ（觜宿一）", starId: "lam Ori", raDeg: ra(5, 35, 8.28), decDeg: dec(1, 9, 56, 3.0), lordKey: "mars", lordShort: "火", element: "火" },
  { name: "參", group: "西方白虎", starName: "獵戶座ζ（參宿一）", starId: "HIP 26727", raDeg: ra(5, 40, 45.53), decDeg: dec(-1, 1, 56, 34.3), lordKey: "mercury", lordShort: "水", element: "水" },
  // 南方朱雀七宿
  { name: "井", group: "南方朱雀", starName: "雙子座μ", starId: "mu Gem", raDeg: ra(6, 22, 57.63), decDeg: dec(1, 22, 30, 48.9), lordKey: "jupiter", lordShort: "木", element: "木" },
  { name: "鬼", group: "南方朱雀", starName: "巨蟹座θ", starId: "the Cnc", raDeg: ra(8, 31, 35.73), decDeg: dec(1, 18, 5, 39.9), lordKey: "venus", lordShort: "金", element: "金" },
  { name: "柳", group: "南方朱雀", starName: "長蛇座δ", starId: "del Hya", raDeg: ra(8, 37, 39.37), decDeg: dec(1, 5, 42, 13.6), lordKey: "saturn", lordShort: "土", element: "土" },
  { name: "星", group: "南方朱雀", starName: "長蛇座α", starId: "alp Hya", raDeg: ra(9, 27, 35.24), decDeg: dec(-1, 8, 39, 31.0), lordKey: "sun", lordShort: "日", element: "火" },
  { name: "張", group: "南方朱雀", starName: "長蛇座υ¹", starId: "ups1 Hya", raDeg: ra(9, 51, 28.69), decDeg: dec(-1, 14, 50, 47.8), lordKey: "moon", lordShort: "月", element: "水" },
  { name: "翼", group: "南方朱雀", starName: "巨爵座α", starId: "alp Crt", raDeg: ra(10, 59, 46.47), decDeg: dec(-1, 18, 17, 55.6), lordKey: "mars", lordShort: "火", element: "火" },
  { name: "軫", group: "南方朱雀", starName: "烏鴉座γ", starId: "gam Crv", raDeg: ra(12, 15, 48.37), decDeg: dec(-1, 17, 32, 30.9), lordKey: "mercury", lordShort: "水", element: "水" },
] as const;

export const BODY_NAME_ZH: Record<QizhengBodyKey, string> = {
  sun: "太陽",
  moon: "太陰",
  mercury: "水星",
  venus: "金星",
  mars: "火星",
  jupiter: "木星",
  saturn: "土星",
  ji: "計都",
  luo: "羅睺",
  bei: "月孛",
  ziqi: "紫氣",
};

export const BODY_ELEMENT: Record<QizhengBodyKey, QizhengElement> = {
  sun: "火",
  moon: "水",
  mercury: "水",
  venus: "金",
  mars: "火",
  jupiter: "木",
  saturn: "土",
  ji: "土",
  luo: "火",
  bei: "水",
  ziqi: "木",
};

export const PALACE_DOMICILE_LORD: Record<string, QizhengBodyKey> = {
  子: "saturn",
  丑: "saturn",
  寅: "jupiter",
  卯: "mars",
  辰: "venus",
  巳: "mercury",
  午: "sun",
  未: "moon",
  申: "mercury",
  酉: "venus",
  戌: "mars",
  亥: "jupiter",
};

export const QIZHENG_BRANCHES = ["戌", "酉", "申", "未", "午", "巳", "辰", "卯", "寅", "丑", "子", "亥"] as const;

const GENERATES: Record<QizhengElement, QizhengElement> = {
  木: "火",
  火: "土",
  土: "金",
  金: "水",
  水: "木",
};

const CONTROLS: Record<QizhengElement, QizhengElement> = {
  木: "土",
  土: "水",
  水: "火",
  火: "金",
  金: "木",
};

function norm360(v: number): number {
  return ((v % 360) + 360) % 360;
}

export function palaceOfLongitude(longitude: number): { palace: string; degree: number } {
  const lon = norm360(longitude);
  const idx = Math.floor(lon / 30) % 12;
  return { palace: QIZHENG_BRANCHES[idx], degree: lon - idx * 30 };
}

export function computeMansionBoundaries(api: QizhengAstronomyApi, date: Date): MansionBoundary[] {
  const computed = MANSION_DEFS.map((def) => ({
    ...def,
    startLon: starTrueEclipticLongitude(api, def.raDeg, def.decDeg, date),
  }));

  const boundaries: MansionBoundary[] = computed.map((item, i) => {
    const next = computed[(i + 1) % computed.length];
    const width = norm360(next.startLon - item.startLon);
    // Strict traditional-order guard: never silently reorder inverted determinative stars.
    if (!(width > 0 && width < 180)) {
      throw new Error(`Mansion boundary order inverted between ${item.name} (${item.startLon.toFixed(4)}°) and ${next.name} (${next.startLon.toFixed(4)}°)`);
    }
    return { ...item, endLon: next.startLon, width };
  });

  const totalWidth = boundaries.reduce((sum, b) => sum + b.width, 0);
  if (Math.abs(totalWidth - 360) > 1e-4) {
    throw new Error(`Mansion boundaries do not span 360° cleanly (got ${totalWidth.toFixed(6)}°)`);
  }
  return boundaries;
}

export function locateMansion(longitude: number, boundaries: MansionBoundary[]): MansionPlacement {
  const lon = norm360(longitude);
  let chosen = boundaries[boundaries.length - 1];
  for (let i = 0; i < boundaries.length; i += 1) {
    const cur = boundaries[i];
    const next = boundaries[(i + 1) % boundaries.length];
    const inArc = cur.startLon < next.startLon
      ? lon >= cur.startLon && lon < next.startLon
      : lon >= cur.startLon || lon < next.startLon;
    if (inArc) {
      chosen = cur;
      break;
    }
  }
  const degree = norm360(lon - chosen.startLon);
  return {
    name: chosen.name,
    group: chosen.group,
    starName: chosen.starName,
    degree,
    width: chosen.width,
    lordKey: chosen.lordKey,
    lordLabel: BODY_NAME_ZH[chosen.lordKey],
    lordElement: chosen.element,
  };
}

export function getBodyDignity(bodyKey: QizhengBodyKey, palace: string): DignityKind {
  const domicileLord = PALACE_DOMICILE_LORD[palace];
  if (domicileLord === bodyKey) return "入廟";
  const selfEl = BODY_ELEMENT[bodyKey];
  const hostEl = domicileLord ? BODY_ELEMENT[domicileLord] : "土";
  if (selfEl === hostEl) return "同氣";
  if (GENERATES[hostEl] === selfEl) return "得生";
  if (GENERATES[selfEl] === hostEl) return "洩氣";
  if (CONTROLS[selfEl] === hostEl) return "耗力";
  return "受制";
}

export type RelationBucket = "生我" | "剋我" | "我剋" | "我生" | "同我";

export function elementRelationToSelf(selfElement: QizhengElement, otherElement: QizhengElement): RelationBucket {
  if (selfElement === otherElement) return "同我";
  if (GENERATES[otherElement] === selfElement) return "生我";
  if (CONTROLS[otherElement] === selfElement) return "剋我";
  if (CONTROLS[selfElement] === otherElement) return "我剋";
  return "我生";
}

function gmstDegrees(date: Date): number {
  const jd = date.getTime() / 86_400_000 + 2_440_587.5;
  const t = (jd - 2_451_545.0) / 36_525;
  return norm360(280.46061837 + 360.98564736629 * (jd - 2_451_545.0) + 0.000387933 * t * t - (t ** 3) / 38_710_000);
}

/**
 * Reuses the western volume's `computeAngles` + `gmstDegrees` routine so the
 * Ascendant (命度) shares the exact same UTC conversion and spherical trigonometry.
 */
export function computeQizhengAscendant(utc: Date, latitude: number, longitude: number): number {
  const angles = computeAngles({
    date: utc,
    gmstDegrees: gmstDegrees(utc),
    latitude,
    longitude,
  });
  return norm360(angles.ascendant);
}

export function palaceRelationKind(a: string, b: string): "同宮" | "對宮" | "三合" | "相鄰" | "他宮" {
  const ia = QIZHENG_BRANCHES.indexOf(a as (typeof QIZHENG_BRANCHES)[number]);
  const ib = QIZHENG_BRANCHES.indexOf(b as (typeof QIZHENG_BRANCHES)[number]);
  if (ia < 0 || ib < 0) return "他宮";
  const d = Math.abs(ia - ib);
  const minD = Math.min(d, 12 - d);
  if (minD === 0) return "同宮";
  if (minD === 6) return "對宮";
  if (minD === 4) return "三合";
  if (minD === 1) return "相鄰";
  return "他宮";
}
