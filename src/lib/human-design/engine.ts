/**
 * Human Design (人類圖) astronomical calculation engine.
 *
 * Follows Ra Uru Hu's original 1987 BodyGraph mechanics:
 * - Personality activations at the exact birth UTC instant (13 bodies).
 * - Design activations at the exact UTC instant prior to birth when the Sun's
 *   true ecliptic longitude is 88° behind the birth Sun longitude (13 bodies).
 * - Rave Mandala 64-gate wheel anchored with Gate 41 at 302.000° (02°00'00" Aquarius),
 *   each gate spanning 5.625° (5°37'30"), each line spanning 0.9375° (56'15").
 * - Geocentric apparent positions computed via the repository's vendored
 *   Astronomy Engine 2.1.19 (`src/lib/qizheng/astronomy.ts`).
 * - True (osculating) lunar North Node computed from the Moon's instantaneous
 *   geocentric ecliptic position and velocity vectors (h = r × v).
 * - Strict missing-birth-time guard: never fabricates gates, centers, or Type
 *   when `timeUnknown` is true or hour/minute are absent.
 */

import { getSyncAstronomy, type QizhengAstronomyApi } from "@/lib/qizheng/astronomy";

export const HD_MODERN_NOTICE_ZH =
  "人類圖為 Ra Uru Hu 於 1987 年起發表的現代自我觀察體系，並非傳統古籍命理。";
export const HD_MODERN_NOTICE_HANS =
  "人类图为 Ra Uru Hu 于 1987 年起发表的现代自我观察体系，并非传统古籍命理。";
export const HD_MODERN_NOTICE_EN =
  "Human Design is a modern self-observation system introduced by Ra Uru Hu in 1987, not a classical ancient tradition.";

export const HD_MISSING_TIME_REASON_ZH =
  "未提供出生時間，無法繪製人類圖。太陽與月亮的移動足以改變關鍵閘門、爻線與內在權威，因此缺時不予排盤。";
export const HD_MISSING_TIME_REASON_HANS =
  "未提供出生时间，无法绘制人类图。太阳与月亮的移动足以改变关键闸门、爻线与内在权威，因此缺时不予排盘。";
export const HD_MISSING_TIME_REASON_EN =
  "Birth time is missing, so no Human Design chart is generated. Solar and lunar motion within a single day can change key gates, lines, and inner authority.";

export const WHEEL_GATES: readonly number[] = [
  41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3,
  27, 24, 2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53, 62, 56,
  31, 33, 7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50,
  28, 44, 1, 43, 14, 34, 9, 5, 26, 11, 10, 58, 38, 54, 61, 60,
];

export type CenterId =
  | "head"
  | "ajna"
  | "throat"
  | "g"
  | "heart"
  | "sacral"
  | "spleen"
  | "solar"
  | "root";

export type CenterMeta = {
  id: CenterId;
  zhHant: string;
  zhHans: string;
  en: string;
  isMotor: boolean;
  isPressure: boolean;
  isAwareness: boolean;
};

export const HD_CENTERS: readonly CenterMeta[] = [
  { id: "head", zhHant: "頭腦中心", zhHans: "头脑中心", en: "Head Center", isMotor: false, isPressure: true, isAwareness: false },
  { id: "ajna", zhHant: "邏輯中心", zhHans: "逻辑中心", en: "Ajna Center", isMotor: false, isPressure: false, isAwareness: true },
  { id: "throat", zhHant: "喉嚨中心", zhHans: "喉咙中心", en: "Throat Center", isMotor: false, isPressure: false, isAwareness: false },
  { id: "g", zhHant: "身份方向中心", zhHans: "身份方向中心", en: "G Center", isMotor: false, isPressure: false, isAwareness: false },
  { id: "heart", zhHant: "意志力中心", zhHans: "意志力中心", en: "Heart/Ego Center", isMotor: true, isPressure: false, isAwareness: false },
  { id: "sacral", zhHant: "薦骨中心", zhHans: "荐骨中心", en: "Sacral Center", isMotor: true, isPressure: false, isAwareness: false },
  { id: "spleen", zhHant: "直覺中心", zhHans: "直觉中心", en: "Spleen Center", isMotor: false, isPressure: false, isAwareness: true },
  { id: "solar", zhHant: "情緒中心", zhHans: "情绪中心", en: "Solar Plexus Center", isMotor: true, isPressure: false, isAwareness: true },
  { id: "root", zhHant: "根部中心", zhHans: "根部中心", en: "Root Center", isMotor: true, isPressure: true, isAwareness: false },
];

export type ChannelDef = {
  key: string;
  gates: readonly [number, number];
  centers: readonly [CenterId, CenterId];
  circuit: "individual" | "collective" | "tribal" | "integration";
  zhHant: string;
  zhHans: string;
  en: string;
};

/** Exact 36 channels of the Ra Uru Hu Human Design BodyGraph. */
export const HD_CHANNELS: readonly ChannelDef[] = [
  // Head <-> Ajna (3)
  { key: "64-47", gates: [64, 47], centers: ["head", "ajna"], circuit: "collective", zhHant: "抽象通道", zhHans: "抽象通道", en: "Abstraction" },
  { key: "63-4", gates: [63, 4], centers: ["head", "ajna"], circuit: "collective", zhHant: "邏輯通道", zhHans: "逻辑通道", en: "Logic" },
  { key: "61-24", gates: [61, 24], centers: ["head", "ajna"], circuit: "individual", zhHant: "覺察通道", zhHans: "觉察通道", en: "Awareness" },
  // Ajna <-> Throat (3)
  { key: "17-62", gates: [17, 62], centers: ["ajna", "throat"], circuit: "collective", zhHant: "接受通道", zhHans: "接受通道", en: "Acceptance" },
  { key: "43-23", gates: [43, 23], centers: ["ajna", "throat"], circuit: "individual", zhHant: "架構通道", zhHans: "架构通道", en: "Structuring" },
  { key: "11-56", gates: [11, 56], centers: ["ajna", "throat"], circuit: "collective", zhHant: "好奇通道", zhHans: "好奇通道", en: "Curiosity" },
  // G <-> Throat (4)
  { key: "8-1", gates: [8, 1], centers: ["g", "throat"], circuit: "individual", zhHant: "靈感通道", zhHans: "灵感通道", en: "Inspiration" },
  { key: "31-7", gates: [31, 7], centers: ["g", "throat"], circuit: "collective", zhHant: "領袖通道", zhHans: "领袖通道", en: "The Alpha" },
  { key: "33-13", gates: [33, 13], centers: ["g", "throat"], circuit: "collective", zhHant: "浪子通道", zhHans: "浪子通道", en: "The Prodigal" },
  { key: "10-20", gates: [10, 20], centers: ["g", "throat"], circuit: "integration", zhHant: "覺醒通道", zhHans: "觉醒通道", en: "Awakening" },
  // Spleen <-> Throat (2)
  { key: "16-48", gates: [16, 48], centers: ["spleen", "throat"], circuit: "collective", zhHant: "波長通道", zhHans: "波长通道", en: "Wavelength" },
  { key: "20-57", gates: [20, 57], centers: ["spleen", "throat"], circuit: "integration", zhHant: "腦波通道", zhHans: "脑波通道", en: "Brainwave" },
  // Heart <-> Throat (1)
  { key: "21-45", gates: [21, 45], centers: ["heart", "throat"], circuit: "tribal", zhHant: "金錢通道", zhHans: "金钱通道", en: "Money" },
  // Solar Plexus <-> Throat (2)
  { key: "35-36", gates: [35, 36], centers: ["solar", "throat"], circuit: "collective", zhHant: "無常通道", zhHans: "无常通道", en: "Transitoriness" },
  { key: "12-22", gates: [12, 22], centers: ["solar", "throat"], circuit: "individual", zhHant: "開放通道", zhHans: "开放通道", en: "Openness" },
  // Sacral <-> Throat (1)
  { key: "20-34", gates: [20, 34], centers: ["sacral", "throat"], circuit: "integration", zhHant: "魅力通道", zhHans: "魅力通道", en: "Charisma" },
  // G <-> Sacral (4)
  { key: "10-34", gates: [10, 34], centers: ["g", "sacral"], circuit: "integration", zhHant: "探索通道", zhHans: "探索通道", en: "Exploration" },
  { key: "15-5", gates: [15, 5], centers: ["g", "sacral"], circuit: "collective", zhHant: "韻律通道", zhHans: "韵律通道", en: "Rhythm" },
  { key: "2-14", gates: [2, 14], centers: ["g", "sacral"], circuit: "individual", zhHant: "脈動通道", zhHans: "脉动通道", en: "The Beat" },
  { key: "46-29", gates: [46, 29], centers: ["g", "sacral"], circuit: "collective", zhHant: "發現通道", zhHans: "发现通道", en: "Discovery" },
  // G <-> Heart (1)
  { key: "25-51", gates: [25, 51], centers: ["g", "heart"], circuit: "individual", zhHant: "發起通道", zhHans: "发起通道", en: "Initiation" },
  // G <-> Spleen (1)
  { key: "10-57", gates: [10, 57], centers: ["g", "spleen"], circuit: "integration", zhHant: "完美形式通道", zhHans: "完美形式通道", en: "Perfected Form" },
  // Heart <-> Spleen (1)
  { key: "26-44", gates: [26, 44], centers: ["heart", "spleen"], circuit: "tribal", zhHant: "傳遞通道", zhHans: "传递通道", en: "Surrender" },
  // Heart <-> Solar Plexus (1)
  { key: "37-40", gates: [37, 40], centers: ["heart", "solar"], circuit: "tribal", zhHant: "社群通道", zhHans: "社群通道", en: "Community" },
  // Sacral <-> Spleen (2)
  { key: "34-57", gates: [34, 57], centers: ["sacral", "spleen"], circuit: "integration", zhHant: "力量通道", zhHans: "力量通道", en: "Power" },
  { key: "27-50", gates: [27, 50], centers: ["sacral", "spleen"], circuit: "tribal", zhHant: "保存通道", zhHans: "保存通道", en: "Preservation" },
  // Sacral <-> Solar Plexus (1)
  { key: "59-6", gates: [59, 6], centers: ["sacral", "solar"], circuit: "tribal", zhHant: "親密通道", zhHans: "亲密通道", en: "Intimacy" },
  // Sacral <-> Root (3)
  { key: "42-53", gates: [42, 53], centers: ["sacral", "root"], circuit: "collective", zhHant: "成熟通道", zhHans: "成熟通道", en: "Maturation" },
  { key: "3-60", gates: [3, 60], centers: ["sacral", "root"], circuit: "individual", zhHant: "突變通道", zhHans: "突变通道", en: "Mutation" },
  { key: "9-52", gates: [9, 52], centers: ["sacral", "root"], circuit: "collective", zhHant: "專注通道", zhHans: "专注通道", en: "Concentration" },
  // Spleen <-> Root (3)
  { key: "32-54", gates: [32, 54], centers: ["spleen", "root"], circuit: "tribal", zhHant: "蛻變通道", zhHans: "蜕变通道", en: "Transformation" },
  { key: "28-38", gates: [28, 38], centers: ["spleen", "root"], circuit: "individual", zhHant: "掙扎通道", zhHans: "挣扎通道", en: "Struggle" },
  { key: "18-58", gates: [18, 58], centers: ["spleen", "root"], circuit: "collective", zhHant: "批判通道", zhHans: "批判通道", en: "Judgment" },
  // Solar Plexus <-> Root (3)
  { key: "30-41", gates: [30, 41], centers: ["solar", "root"], circuit: "collective", zhHant: "夢想通道", zhHans: "梦想通道", en: "Recognition" },
  { key: "19-49", gates: [19, 49], centers: ["solar", "root"], circuit: "tribal", zhHant: "整合通道", zhHans: "整合通道", en: "Synthesis" },
  { key: "39-55", gates: [39, 55], centers: ["solar", "root"], circuit: "individual", zhHant: "情緒通道", zhHans: "情绪通道", en: "Emoting" },
];

export type BodyKey =
  | "Sun"
  | "Earth"
  | "Moon"
  | "NorthNode"
  | "SouthNode"
  | "Mercury"
  | "Venus"
  | "Mars"
  | "Jupiter"
  | "Saturn"
  | "Uranus"
  | "Neptune"
  | "Pluto";

export const BODY_ORDER: readonly BodyKey[] = [
  "Sun",
  "Earth",
  "Moon",
  "NorthNode",
  "SouthNode",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
];

export type Activation = {
  body: BodyKey;
  longitude: number;
  gate: number;
  line: number;
};

export type HumanDesignTypeId =
  | "generator"
  | "manifesting_generator"
  | "projector"
  | "manifestor"
  | "reflector";

export type HumanDesignAuthorityId =
  | "emotional"
  | "sacral"
  | "splenic"
  | "ego_manifested"
  | "ego_projected"
  | "self_projected"
  | "environmental"
  | "lunar";

export type HumanDesignDefinitionId =
  | "none"
  | "single"
  | "split"
  | "triple_split"
  | "quadruple_split";

export type HumanDesignInput = {
  year: number;
  month: number;
  day: number;
  hour?: number;
  minute?: number;
  timeUnknown?: boolean;
  timezone?: string;
  /** Optional pre-resolved UTC instant (useful for deterministic astronomical tests). */
  birthUtc?: Date | string;
};

export type HumanDesignChart = {
  ready: true;
  birthUtcIso: string;
  designUtcIso: string;
  personality: Record<BodyKey, Activation>;
  design: Record<BodyKey, Activation>;
  activeGates: number[];
  channels: ChannelDef[];
  definedCenters: CenterId[];
  undefinedCenters: CenterId[];
  type: HumanDesignTypeId;
  authority: HumanDesignAuthorityId;
  definition: HumanDesignDefinitionId;
  definitionComponents: CenterId[][];
  profile: string;
  personalitySunLine: number;
  designSunLine: number;
  angle: "right" | "juxtaposition" | "left";
  provenance: string;
};

export type HumanDesignMissingChart = {
  ready: false;
  reasonCode: "MISSING_BIRTH_TIME" | "AMBIGUOUS_OR_MISSING_DST" | "EPHEMERIS_UNAVAILABLE";
  messageZh: string;
  messageHans: string;
  messageEn: string;
};

export type HumanDesignResult = HumanDesignChart | HumanDesignMissingChart;

const MOTOR_CENTERS: ReadonlySet<CenterId> = new Set(["heart", "sacral", "solar", "root"]);
const PLANET_BODIES = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"] as const;
const DAY_MS = 86_400_000;

const norm360 = (d: number) => ((d % 360) + 360) % 360;
const wrapDelta = (a: number, b: number) => ((a - b + 540) % 360) - 180;

export function longitudeToGateLine(longitude: number): { gate: number; line: number } {
  const offset = norm360(longitude - 302.0);
  const gateIdx = Math.floor(offset / 5.625) % 64;
  const line = Math.min(6, Math.max(1, Math.floor((offset - gateIdx * 5.625) / 0.9375) + 1));
  return { gate: WHEEL_GATES[gateIdx], line };
}

function eclipticLon(api: QizhengAstronomyApi, body: (typeof PLANET_BODIES)[number], date: Date): number {
  const lon = api.Ecliptic(api.GeoVector(body, date, true)).elon;
  if (!Number.isFinite(lon)) {
    throw new Error(`Invalid longitude for ${body}`);
  }
  return norm360(lon);
}

/**
 * Osculating (true) lunar ascending node from instantaneous Moon geocentric
 * ecliptic position and velocity vectors: h = r × v, n = k × h = (-hy, hx, 0).
 */
function lunarTrueNorthNodeLon(api: QizhengAstronomyApi, date: Date): number {
  const dtSec = 60;
  const v0 = api.GeoVector("Moon", date, false);
  const v1 = api.GeoVector("Moon", new Date(date.getTime() + dtSec * 1000), false);
  const toEclipticCartesian = (v: { x: number; y: number; z: number; t: unknown }) => {
    const e = api.Ecliptic(v);
    const r = Math.hypot(v.x, v.y, v.z);
    const lam = (e.elon * Math.PI) / 180;
    const bet = (e.elat * Math.PI) / 180;
    return {
      x: r * Math.cos(bet) * Math.cos(lam),
      y: r * Math.cos(bet) * Math.sin(lam),
      z: r * Math.sin(bet),
    };
  };
  const r0 = toEclipticCartesian(v0);
  const r1 = toEclipticCartesian(v1);
  const vr = {
    x: (r1.x - r0.x) / dtSec,
    y: (r1.y - r0.y) / dtSec,
    z: (r1.z - r0.z) / dtSec,
  };
  const hx = r0.y * vr.z - r0.z * vr.y;
  const hy = r0.z * vr.x - r0.x * vr.z;
  return norm360((Math.atan2(hx, -hy) * 180) / Math.PI);
}

/**
 * Finds the exact Design UTC instant (~88–90 days before birth) where the
 * apparent geocentric Sun longitude equals `birthSun - 88°` (within 1 second).
 */
export function findDesignUtc(birthUtc: Date, api: QizhengAstronomyApi): Date {
  const birthSun = eclipticLon(api, "Sun", birthUtc);
  const target = norm360(birthSun - 88.0);
  let lo = birthUtc.getTime() - 95 * DAY_MS;
  let hi = birthUtc.getTime() - 80 * DAY_MS;
  for (let i = 0; i < 60 && hi - lo > 500; i += 1) {
    const mid = (lo + hi) / 2;
    const delta = wrapDelta(eclipticLon(api, "Sun", new Date(mid)), target);
    if (delta < 0) lo = mid;
    else hi = mid;
  }
  return new Date(Math.round((lo + hi) / 2));
}

function localWallParts(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const hour = get("hour") === 24 ? 0 : get("hour");
  return { year: get("year"), month: get("month"), day: get("day"), hour, minute: get("minute") };
}

/** Strict local civil time -> UTC resolution rejecting DST gaps or ambiguous repeats. */
export function resolveStrictLocalBirthUtc(input: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  timezone: string;
}): Date | null {
  const wallAsUtc = Date.UTC(input.year, input.month - 1, input.day, input.hour, input.minute, 0);
  const matches: number[] = [];
  for (let offsetMin = -18 * 60; offsetMin <= 18 * 60; offsetMin += 15) {
    const candidate = new Date(wallAsUtc + offsetMin * 60_000);
    const p = localWallParts(candidate, input.timezone);
    if (
      p.year === input.year &&
      p.month === input.month &&
      p.day === input.day &&
      p.hour === input.hour &&
      p.minute === input.minute
    ) {
      matches.push(candidate.getTime());
    }
  }
  if (matches.length !== 1) return null;
  return new Date(matches[0]);
}

function buildActivationSet(api: QizhengAstronomyApi, instant: Date): Record<BodyKey, Activation> {
  const lons = {} as Record<BodyKey, number>;
  for (const body of PLANET_BODIES) {
    lons[body] = eclipticLon(api, body, instant);
  }
  lons.Earth = norm360(lons.Sun + 180);
  lons.NorthNode = lunarTrueNorthNodeLon(api, instant);
  lons.SouthNode = norm360(lons.NorthNode + 180);

  const out = {} as Record<BodyKey, Activation>;
  for (const body of BODY_ORDER) {
    const { gate, line } = longitudeToGateLine(lons[body]);
    out[body] = { body, longitude: lons[body], gate, line };
  }
  return out;
}

function profileAngle(profile: string): "right" | "juxtaposition" | "left" {
  if (profile === "4/1") return "juxtaposition";
  if (profile === "5/1" || profile === "5/2" || profile === "6/2" || profile === "6/3") return "left";
  return "right";
}

function connectedComponents(centers: Set<CenterId>, adj: Map<CenterId, Set<CenterId>>): CenterId[][] {
  const visited = new Set<CenterId>();
  const comps: CenterId[][] = [];
  for (const c of HD_CENTERS.map((x) => x.id)) {
    if (!centers.has(c) || visited.has(c)) continue;
    const comp: CenterId[] = [];
    const queue: CenterId[] = [c];
    visited.add(c);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      comp.push(cur);
      for (const next of adj.get(cur) ?? []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    comps.push(comp);
  }
  return comps;
}

function canReach(start: CenterId, targets: ReadonlySet<CenterId>, adj: Map<CenterId, Set<CenterId>>): boolean {
  const visited = new Set<CenterId>([start]);
  const queue: CenterId[] = [start];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of adj.get(cur) ?? []) {
      if (targets.has(next)) return true;
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

export function computeHumanDesignChart(
  input: HumanDesignInput,
  options?: { astronomy?: QizhengAstronomyApi | null },
): HumanDesignResult {
  if (
    !input.birthUtc &&
    (input.timeUnknown ||
      typeof input.hour !== "number" ||
      !Number.isFinite(input.hour) ||
      typeof input.minute !== "number" ||
      !Number.isFinite(input.minute))
  ) {
    return {
      ready: false,
      reasonCode: "MISSING_BIRTH_TIME",
      messageZh: HD_MISSING_TIME_REASON_ZH,
      messageHans: HD_MISSING_TIME_REASON_HANS,
      messageEn: HD_MISSING_TIME_REASON_EN,
    };
  }

  let birthUtc: Date | null = null;
  if (input.birthUtc) {
    const d = input.birthUtc instanceof Date ? input.birthUtc : new Date(input.birthUtc);
    birthUtc = Number.isNaN(d.getTime()) ? null : d;
  } else {
    birthUtc = resolveStrictLocalBirthUtc({
      year: input.year,
      month: input.month,
      day: input.day,
      hour: input.hour!,
      minute: input.minute!,
      timezone: input.timezone || "Asia/Taipei",
    });
  }

  if (!birthUtc) {
    return {
      ready: false,
      reasonCode: "AMBIGUOUS_OR_MISSING_DST",
      messageZh: "此出生時刻位於夏令時間切換重疊或缺漏區間，請先確認標準偏移時間後再重新計算。",
      messageHans: "此出生时刻位于夏令时间切换重叠或缺漏区间，请先确认标准偏移时间后再重新计算。",
      messageEn: "This local birth time falls inside a daylight-saving gap or overlap; confirm the UTC offset first.",
    };
  }

  const api = options?.astronomy ?? getSyncAstronomy();
  if (!api) {
    return {
      ready: false,
      reasonCode: "EPHEMERIS_UNAVAILABLE",
      messageZh: "天文計算模組尚未載入，請稍後重新整理頁面。",
      messageHans: "天文计算模块尚未加载，请稍后刷新页面。",
      messageEn: "The ephemeris module is still loading. Please refresh the page.",
    };
  }

  const designUtc = findDesignUtc(birthUtc, api);
  const personality = buildActivationSet(api, birthUtc);
  const design = buildActivationSet(api, designUtc);

  const gateSet = new Set<number>();
  for (const body of BODY_ORDER) {
    gateSet.add(personality[body].gate);
    gateSet.add(design[body].gate);
  }
  const activeGates = [...gateSet].sort((a, b) => a - b);
  const channels = HD_CHANNELS.filter((ch) => gateSet.has(ch.gates[0]) && gateSet.has(ch.gates[1]));

  const definedSet = new Set<CenterId>();
  const adj = new Map<CenterId, Set<CenterId>>();
  for (const ch of channels) {
    const [a, b] = ch.centers;
    definedSet.add(a);
    definedSet.add(b);
    if (!adj.has(a)) adj.set(a, new Set());
    if (!adj.has(b)) adj.set(b, new Set());
    adj.get(a)!.add(b);
    adj.get(b)!.add(a);
  }

  const definedCenters = HD_CENTERS.map((c) => c.id).filter((id) => definedSet.has(id));
  const undefinedCenters = HD_CENTERS.map((c) => c.id).filter((id) => !definedSet.has(id));
  const components = connectedComponents(definedSet, adj);

  const definition: HumanDesignDefinitionId =
    components.length === 0
      ? "none"
      : components.length === 1
        ? "single"
        : components.length === 2
          ? "split"
          : components.length === 3
            ? "triple_split"
            : "quadruple_split";

  const hasSacral = definedSet.has("sacral");
  const motorToThroat = definedSet.has("throat") && canReach("throat", MOTOR_CENTERS, adj);

  let type: HumanDesignTypeId = "reflector";
  if (definedSet.size > 0) {
    if (hasSacral && motorToThroat) type = "manifesting_generator";
    else if (hasSacral) type = "generator";
    else if (motorToThroat) type = "manifestor";
    else type = "projector";
  }

  let authority: HumanDesignAuthorityId = "lunar";
  if (definedSet.has("solar")) {
    authority = "emotional";
  } else if (hasSacral) {
    authority = "sacral";
  } else if (definedSet.has("spleen")) {
    authority = "splenic";
  } else if (definedSet.has("heart")) {
    authority = canReach("heart", new Set<CenterId>(["throat"]), adj)
      ? "ego_manifested"
      : "ego_projected";
  } else if (definedSet.has("g")) {
    authority = "self_projected";
  } else if (definedSet.size > 0) {
    authority = "environmental";
  }

  const personalitySunLine = personality.Sun.line;
  const designSunLine = design.Sun.line;
  const profile = `${personalitySunLine}/${designSunLine}`;

  return {
    ready: true,
    birthUtcIso: birthUtc.toISOString(),
    designUtcIso: designUtc.toISOString(),
    personality,
    design,
    activeGates,
    channels,
    definedCenters,
    undefinedCenters,
    type,
    authority,
    definition,
    definitionComponents: components,
    profile,
    personalitySunLine,
    designSunLine,
    angle: profileAngle(profile),
    provenance: "Astronomy Engine 2.1.19 · 太陽減 88° 設計時刻 · 真交點（r×v）· Rave Mandala 41 閘門起點 302°",
  };
}
