import { dayGanzhi } from "@/lib/bazi/calendar";
import type { Element } from "@/lib/bazi/types";
import { stemElement } from "@/lib/element-colors";
import type { Locale } from "@/lib/i18n";

export const LOCAL_DAILY_WATCH_KEY = "zhaowu.daily-watch-optin.v1";
export const LOCAL_DAILY_WATCH_EVENT = "zhaowu-daily-watch-change";

export type LocalDailyWatchProfile = {
  version: 1;
  dayMaster: string;
  dayMasterElement: Element;
  birthLabel: string;
  savedAt: string;
};

const VALID_ELEMENTS = new Set<Element>(["木", "火", "土", "金", "水"]);

function asWatchLocale(locale: Locale): "zh-Hant" | "zh-Hans" | "en" {
  if (locale === "zh-Hans") return "zh-Hans";
  if (locale === "en") return "en";
  return "zh-Hant";
}

function parseWatchProfile(raw: unknown): LocalDailyWatchProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Partial<LocalDailyWatchProfile>;
  if (
    obj.version !== 1 ||
    typeof obj.dayMaster !== "string" ||
    !obj.dayMaster.trim() ||
    !VALID_ELEMENTS.has(obj.dayMasterElement as Element) ||
    typeof obj.birthLabel !== "string"
  ) {
    return null;
  }
  return {
    version: 1,
    dayMaster: obj.dayMaster.trim(),
    dayMasterElement: obj.dayMasterElement as Element,
    birthLabel: obj.birthLabel.trim(),
    savedAt: typeof obj.savedAt === "string" ? obj.savedAt : "",
  };
}

export function readLocalDailyWatch(storage?: Storage | null): LocalDailyWatchProfile | null {
  const target = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!target) return null;
  try {
    const raw = target.getItem(LOCAL_DAILY_WATCH_KEY);
    if (!raw) return null;
    return parseWatchProfile(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeLocalDailyWatch(
  input: { dayMaster: string; dayMasterElement: Element; birthLabel: string },
  storage?: Storage | null,
): LocalDailyWatchProfile | null {
  const record = parseWatchProfile({
    version: 1,
    dayMaster: input.dayMaster,
    dayMasterElement: input.dayMasterElement,
    birthLabel: input.birthLabel,
    savedAt: new Date().toISOString(),
  });
  if (!record) return null;
  const target = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (target) {
    try {
      target.setItem(LOCAL_DAILY_WATCH_KEY, JSON.stringify(record));
    } catch {
      /* Private storage unavailable; caller state still reflects opt-in on current view. */
    }
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<LocalDailyWatchProfile | null>(LOCAL_DAILY_WATCH_EVENT, { detail: record }));
  }
  return record;
}

export function clearLocalDailyWatch(storage?: Storage | null): void {
  const target = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (target) {
    try {
      target.removeItem(LOCAL_DAILY_WATCH_KEY);
    } catch {
      /* Ignore restricted storage failure cleanly. */
    }
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<LocalDailyWatchProfile | null>(LOCAL_DAILY_WATCH_EVENT, { detail: null }));
  }
}

type RelationCopy = {
  "zh-Hant": string;
  "zh-Hans": string;
  en: string;
};

// Keyed by [dayMasterElement][todayDayElement]
const DAILY_GUIDANCE_BY_PAIR: Record<Element, Record<Element, RelationCopy>> = {
  木: {
    木: {
      "zh-Hant": "今日木氣相和，先定一件主事再推進更順。",
      "zh-Hans": "今日木气相和，先定一件主事再推进更顺。",
      en: "Today's wood meets your wood chart — settle one priority cleanly first.",
    },
    火: {
      "zh-Hant": "木火通明，適合把想法寫下來或開口溝通。",
      "zh-Hans": "木火通明，适合把想法写下来或开口沟通。",
      en: "Your wood feeds today's fire — write down sharp ideas or speak plainly.",
    },
    土: {
      "zh-Hant": "木疏厚土，繁雜瑣事逐件拆解就不費神。",
      "zh-Hans": "木疏厚土，繁杂琐事逐件拆解就不费神。",
      en: "Step through steady errands piece by piece rather than rushing.",
    },
    金: {
      "zh-Hant": "金來修枝之日，刪減多餘承諾最見清朗。",
      "zh-Hans": "金来修枝之日，删减多余承诺最见清朗。",
      en: "Trim one excess commitment today; clean boundaries keep focus clear.",
    },
    水: {
      "zh-Hant": "水生木旺，上午先靜讀片刻更能長出新意。",
      "zh-Hans": "水生木旺，上午先静读片刻更能长出新意。",
      en: "Water nourishes your wood chart — quiet reading early sparks clarity.",
    },
  },
  火: {
    木: {
      "zh-Hant": "木生本命火氣，念頭清晰，宜早動筆收斂。",
      "zh-Hans": "木生本命火气，念头清晰，宜早动笔收敛。",
      en: "Wood feeds your fire chart today — capture your best insight early.",
    },
    火: {
      "zh-Hant": "雙火疊旺之日，放慢語速反而能看清重點。",
      "zh-Hans": "双火叠旺之日，放慢语速反而能看清重点。",
      en: "Bright fire meets fire — pacing your words keeps clarity ahead of haste.",
    },
    土: {
      "zh-Hant": "火暖生土，適合把懸著的小事妥善收尾。",
      "zh-Hans": "火暖生土，适合把悬着的小事妥善收尾。",
      en: "Your warmth grounds today's earth — wrap up one lingering task cleanly.",
    },
    金: {
      "zh-Hant": "火煉真金，難題宜直抓核心，不必繞遠路。",
      "zh-Hans": "火炼真金，难题宜直抓核心，不必绕远路。",
      en: "Strike straight at the core issue today rather than circling details.",
    },
    水: {
      "zh-Hant": "水火既濟之象，午后留十分鐘靜心最平衡。",
      "zh-Hans": "水火既济之象，午后留十分钟静心最平衡。",
      en: "Water tempers your fire today — pause ten minutes mid-afternoon to reset.",
    },
  },
  土: {
    木: {
      "zh-Hant": "木來動土，適度換個走路路線能解悶氣。",
      "zh-Hans": "木来动土，适度换个走路路线能解闷气。",
      en: "Wood stirs settled earth — a brief change of pace refreshes perspective.",
    },
    火: {
      "zh-Hant": "火來暖土，照既定節奏踏實推進就有底氣。",
      "zh-Hans": "火来暖土，照既定节奏踏实推进就有底气。",
      en: "Today's fire warms your earth chart — steady progress brings quiet ease.",
    },
    土: {
      "zh-Hant": "厚土相疊，整理桌面與日常作息特別聚氣。",
      "zh-Hans": "厚土相叠，整理桌面与日常作息特别聚气。",
      en: "Double earth favors clearing clutter and keeping rhythms simple today.",
    },
    金: {
      "zh-Hant": "土能生金，果斷做完延宕的小決定最爽快。",
      "zh-Hans": "土能生金，果断做完延宕的小决定最爽快。",
      en: "Earth yields crisp metal — finish one small overdue decision cleanly.",
    },
    水: {
      "zh-Hant": "土水相衡之日，財務與約定核對一次更安心。",
      "zh-Hans": "土水相衡之日，财务与约定核对一次更安心。",
      en: "Double-check plans or numbers once today to rest easy.",
    },
  },
  金: {
    木: {
      "zh-Hant": "金克柔木，言辭多留一分餘地更得人心。",
      "zh-Hans": "金克柔木，言辞多留一分余地更得人心。",
      en: "Keep remarks gentle today; crisp judgment shines best with tact.",
    },
    火: {
      "zh-Hant": "火來鍛金，遇到微壓反而磨出清晰判斷。",
      "zh-Hans": "火来锻金，遇到微压反而磨出清晰判断。",
      en: "Light pressure refines your metal chart — stay steady on standards.",
    },
    土: {
      "zh-Hant": "土印相生，先穩住日常飲食與作息更有餘裕。",
      "zh-Hans": "土印相生，先稳住日常饮食与作息更有余裕。",
      en: "Earth supports your metal chart — ground yourself in simple routines.",
    },
    金: {
      "zh-Hant": "金氣清肅，今日宜斷捨離冗事，專注一件事。",
      "zh-Hans": "金气清肃，今日宜断舍离冗事，专注一件事。",
      en: "Metal meets metal — cut distractions and focus cleanly on one aim.",
    },
    水: {
      "zh-Hant": "金水相清，傍晚散步聽風最能理順思緒。",
      "zh-Hans": "金水相清，傍晚散步听风最能理顺思绪。",
      en: "Metal flows into clear water — an evening walk clears lingering noise.",
    },
  },
  水: {
    木: {
      "zh-Hant": "水潤青木，靈感偏靜態，適合寫筆記或企劃。",
      "zh-Hans": "水润青木，灵感偏静态，适合写笔记或企划。",
      en: "Your water feeds today's wood — calm notes or planning flow naturally.",
    },
    火: {
      "zh-Hant": "水火相映，與人對談收斂急躁便見默契。",
      "zh-Hans": "水火相映，与人对谈收敛急躁便见默契。",
      en: "Keep exchanges calm today; unhurried listening unlocks warmth.",
    },
    土: {
      "zh-Hant": "土來定水，先設一個明確邊界今天就不慌。",
      "zh-Hans": "土来定水，先设一个明确边界今天就不慌。",
      en: "Earth anchors flowing water — setting one firm boundary keeps calm.",
    },
    金: {
      "zh-Hant": "金白水清，獨處思考二十分鐘能看清取捨。",
      "zh-Hans": "金白水清，独处思考二十分钟能看清取舍。",
      en: "Metal clarifies your water chart — twenty quiet minutes settle trade-offs.",
    },
    水: {
      "zh-Hant": "水勢平緩，多喝溫水、按時歇息勝過硬撐。",
      "zh-Hans": "水势平缓，多喝温水、按时歇息胜过硬撑。",
      en: "Water meets water — pace your energy and rest early rather than pushing.",
    },
  },
};

export function dailyWatchOneLiner(
  profile: Pick<LocalDailyWatchProfile, "dayMaster" | "dayMasterElement">,
  locale: Locale,
  date: Date = new Date(),
): string {
  const gz = dayGanzhi(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const todayElement: Element = stemElement(gz[0]) ?? "木";
  const pair = DAILY_GUIDANCE_BY_PAIR[profile.dayMasterElement]?.[todayElement] ?? DAILY_GUIDANCE_BY_PAIR["木"]["木"];
  return pair[asWatchLocale(locale)];
}
