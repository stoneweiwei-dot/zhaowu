import serialCopyrightData from "./serial-copyright.json";

/** Display title for volume 1. Change this one line when Stone approves a title. */
export const SERIES_TITLE = "《九天破妄記》·卷一";
export const SERIES_SHORT_TITLE = "九天破妄記";
export const SERIES_SHORT_TITLE_ZH = "《九天破妄記》";
export const SERIES_SHORT_TITLE_EN = "The Ninefold Empyrean: A Chronicle of Maya's End";
export const SERIES_TITLE_EN = "The Ninefold Empyrean: A Chronicle of Maya's End · Volume 1";
export const SERIES_AUTHOR_BADGE = "昭梧・S 原創";
export const SERIES_COPYRIGHT = "《九天破妄記》為 S（昭梧）原創作品。© 2026 昭梧 ZHAOWU 版權所有，未經授權禁止轉載、改編或商業使用。";

export const SERIES_ID = "novel-vol1";
export const SERIES_PRICE_LABEL = "A$9.90";
export const SERIES_AMOUNT_CENTS = 990;
export const SERIES_CURRENCY = "aud";
export const SERIES_PATH = "/serial/vol1";
export const SERIES_CLIENT_REF_PREFIX = "novel-vol1-";
export const SERIAL_PROGRESS_STORAGE_KEY = "zhaowu.serial.vol1.progress.v1";

export type Vol1ChapterMeta = {
  number: number;
  slug: "ch01" | "ch02" | "ch03" | "ch04" | "ch05" | "ch06" | "ch07" | "ch08" | "ch09" | "ch10" | "ch11" | "ch12" | "ch13" | "ch14" | "ch15" | "ch16" | "ch17" | "ch18" | "ch19" | "ch20" | "ch21";
  title: string;
  titleEn: string;
  free: boolean;
  paidChapterId: "vol1/ch04" | "vol1/ch05" | "vol1/ch06" | "vol1/ch07" | "vol1/ch08" | "vol1/ch09" | "vol1/ch10" | "vol1/ch11" | "vol1/ch12" | "vol1/ch13" | "vol1/ch14" | "vol1/ch15" | "vol1/ch16" | "vol1/ch17" | "vol1/ch18" | "vol1/ch19" | "vol1/ch20" | "vol1/ch21" | null;
  hidden?: boolean;
};

export const VOL1_CHAPTERS: readonly Vol1ChapterMeta[] = [
  { number: 1, slug: "ch01", title: "第一章　天條改制，人間為薪", titleEn: "Chapter 1: Heaven Rewrites the Law, and the World Is Kindling", free: true, paidChapterId: null },
  { number: 2, slug: "ch02", title: "第二章　藏鋒破曉", titleEn: "Chapter 2: Dawn Breaks on a Sheathed Blade", free: true, paidChapterId: null },
  { number: 3, slug: "ch03", title: "第三章　燃燈入局", titleEn: "Chapter 3: By Lamplight, into the Game", free: true, paidChapterId: null },
  { number: 4, slug: "ch04", title: "第四章　以骨為爐", titleEn: "Chapter 4: Let These Bones Be the Furnace", free: false, paidChapterId: "vol1/ch04" },
  { number: 5, slug: "ch05", title: "第五章　瘴林問藥", titleEn: "Chapter 5: What Cure the Mists Conceal", free: false, paidChapterId: "vol1/ch05" },
  { number: 6, slug: "ch06", title: "第六章　鏡照業火，血破重圍", titleEn: "Chapter 6: The Mirror Reflects Karmic Fire, and Blood Breaks the Ring", free: false, paidChapterId: "vol1/ch06" },
  { number: 7, slug: "ch07", title: "第七章　六甲悲歌，血築幽關", titleEn: "Chapter 7: Lament of the Six Armors, a Nether Gate Built with Blood", free: false, paidChapterId: "vol1/ch07" },
  { number: 8, slug: "ch08", title: "第八章　陰河渡燈，東陵問卜", titleEn: "Chapter 8: Lanterns on the Yin River, Seeking an Oracle in Dongling", free: false, paidChapterId: "vol1/ch08" },
  { number: 9, slug: "ch09", title: "第九章　夜焚血池，東陵立契", titleEn: "Chapter 9: Burning the Blood Pool by Night, Sealing a Pact in Dongling", free: false, paidChapterId: "vol1/ch09" },
  { number: 10, slug: "ch10", title: "第十章　極樂妖壇，舌血破夢", titleEn: "Chapter 10: The Unholy Altar of Bliss, a Dream Shattered by Tongue Blood", free: false, paidChapterId: "vol1/ch10" },
  { number: 11, slug: "ch11", title: "第十一章　彩羽吞災，金蟬誅偽", titleEn: "Chapter 11: Bright Feathers Swallow Calamity, and the Golden Cicada Slays the Impostor", free: false, paidChapterId: "vol1/ch11" },
  { number: 12, slug: "ch12", title: "第十二章　天羅絕殺，青銅踏血", titleEn: "Chapter 12: Heaven Casts Its Killing Net, and Bronze Wades Through Blood", free: false, paidChapterId: "vol1/ch12" },
  { number: 13, slug: "ch13", title: "第十三章　怒蛟翻江，水府奪簡", titleEn: "Chapter 13: A Flood Dragon Churns the River, and the Water Palace Yields Its Jade", free: false, paidChapterId: "vol1/ch13" },
  { number: 14, slug: "ch14", title: "第十四章　黑風劫金，太歲落魂", titleEn: "Chapter 14: Black Wind Robs the Gold, and the Grand Duke Snatches Souls", free: false, paidChapterId: "vol1/ch14" },
  { number: 15, slug: "ch15", title: "第十五章　焚骨破網，戾火噬心", titleEn: "Chapter 15: Bone-Fire Burns the Net, Baleful Flame Devours the Heart", free: false, paidChapterId: "vol1/ch15" },
  { number: 16, slug: "ch16", title: "第十六章　西岐偽道，鼎爐煉生", titleEn: "Chapter 16: The False Dao of Xiqi, the Furnace Refining Lives", free: false, paidChapterId: "vol1/ch16" },
  { number: 17, slug: "ch17", title: "第十七章　天裂西荒，逆鋒尋真", titleEn: "Chapter 17: The Sky Cracks Over the Western Wastes, and a Defiant Edge Seeks the Truth", free: false, paidChapterId: "vol1/ch17" },
  { number: 18, slug: "ch18", title: "第十八章　裂隙火雛，焦明認主", titleEn: "Chapter 18: A Firestorm in the Rift, and Scorched Brilliance Recognizes Its Master", free: false, paidChapterId: "vol1/ch18" },
  { number: 19, slug: "ch19", title: "第十九章　虎嘯蒼山，倀骨築城", titleEn: "Chapter 19: The Tiger Roars Across the Verdant Mountains, and a City Is Built from the Bones of Tiger Thralls", free: false, paidChapterId: "vol1/ch19" },
  { number: 20, slug: "ch20", title: "第二十章　古渡無舟，陰籍鎖魂", titleEn: "Chapter 20: The Ancient Ferry Has No Boat, and the Yin Registry Binds the Souls", free: false, paidChapterId: "vol1/ch20", hidden: true },
  { number: 21, slug: "ch21", title: "第二十一章　陰城抽魂，冥池洗憶", titleEn: "Chapter 21: The Yin City Extracts Souls, and the Nether Pools Wash Away Memories", free: false, paidChapterId: "vol1/ch21", hidden: true },
] as const;

export function chapterBySlug(slug: string): Vol1ChapterMeta | null {
  const normalized = String(slug || "").trim().toLowerCase();
  return VOL1_CHAPTERS.find((item) => item.slug === normalized) ?? null;
}

export type SerialReadingProgress = {
  chapter: number;
  slug: Vol1ChapterMeta["slug"];
  title: string;
  updatedAt: string;
};

export function readSerialProgress(): SerialReadingProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SERIAL_PROGRESS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SerialReadingProgress>;
    const match = typeof parsed?.slug === "string" ? chapterBySlug(parsed.slug) : null;
    if (!match) return null;
    return {
      chapter: match.number,
      slug: match.slug,
      title: match.title,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
    };
  } catch {
    return null;
  }
}

export function saveSerialProgress(slug: Vol1ChapterMeta["slug"]): SerialReadingProgress | null {
  const match = chapterBySlug(slug);
  if (!match || typeof window === "undefined") return null;
  const record: SerialReadingProgress = {
    chapter: match.number,
    slug: match.slug,
    title: match.title,
    updatedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(SERIAL_PROGRESS_STORAGE_KEY, JSON.stringify(record));
  } catch { /* storage unavailable */ }
  return record;
}

export const SERIAL_AUTHOR = serialCopyrightData.author;
export const SERIAL_COPYRIGHT_META = serialCopyrightData.copyrightMeta;
export const SERIAL_COPYRIGHT_YEAR = serialCopyrightData.copyrightYear;
export const SERIAL_COPYRIGHT_HOLDER = serialCopyrightData.copyrightHolder;
export const SERIAL_COPYRIGHT_NOTICES = serialCopyrightData.serial;

export function serialCopyrightNotice(locale: string): string {
  if (locale === "zh-Hans") return SERIAL_COPYRIGHT_NOTICES["zh-Hans"];
  if (locale === "zh-Hant") return SERIAL_COPYRIGHT_NOTICES["zh-Hant"];
  return SERIAL_COPYRIGHT_NOTICES.en;
}

export function buildSerialJsonLd(origin: string, url: string, title: string, description: string, language: string) {
  return {
    "@context": "https://schema.org",
    "@type": ["Book", "CreativeWork"],
    name: title,
    description,
    inLanguage: language,
    url,
    mainEntityOfPage: url,
    author: {
      "@type": "Person",
      name: SERIAL_AUTHOR,
      alternateName: "S (ZHAOWU)",
    },
    copyrightHolder: {
      "@type": "Organization",
      name: SERIAL_COPYRIGHT_HOLDER,
      url: `${origin}/`,
    },
    copyrightYear: SERIAL_COPYRIGHT_YEAR,
    copyrightNotice: serialCopyrightNotice(language),
    hasPart: [
      { "@type": "Chapter", position: 1, name: language === "en" ? "Chapter 1" : "第一章", url: `${url}#ch-1`, isAccessibleForFree: true },
      { "@type": "Chapter", position: 2, name: language === "en" ? "Chapter 2" : "第二章", url: `${url}#ch-2`, isAccessibleForFree: true },
      { "@type": "Chapter", position: 3, name: language === "en" ? "Chapter 3" : "第三章", url: `${url}#ch-3`, isAccessibleForFree: true },
      { "@type": "Chapter", position: 4, name: language === "en" ? "Chapter 4" : "第四章", url: `${url}#ch-4`, isAccessibleForFree: false },
    ],
  };
}

export function novelVol1ClientReference(accessKey: string) {
  return `${SERIES_CLIENT_REF_PREFIX}${accessKey}`;
}

/** Returns the browser access key encoded in a series client_reference_id, or null. */
export function parseNovelVol1ClientReference(value: string): string | null {
  const raw = String(value || "").trim();
  if (!raw.startsWith(SERIES_CLIENT_REF_PREFIX)) return null;
  const accessKey = raw.slice(SERIES_CLIENT_REF_PREFIX.length);
  if (!/^[A-Za-z0-9-]{20,100}$/.test(accessKey)) return null;
  return accessKey;
}

export type SplitChapterTitle = {
  label: string;
  clauses: string[];
};

/** Splits a Chinese chapter title (`第N章　...`) into a kicker label and comma-bounded phrases. */
export function splitZhChapterTitle(fullTitle: string): SplitChapterTitle {
  const trimmed = String(fullTitle || "").trim();
  const match = trimmed.match(/^(第[一二三四五六七八九十百零\d]+章)[\s\u3000]+(.+)$/);
  if (!match) {
    return {
      label: "",
      clauses: trimmed.split(/(?<=，)/).filter(Boolean),
    };
  }
  return {
    label: match[1],
    clauses: match[2].split(/(?<=，)/).filter(Boolean),
  };
}

/** Splits an English chapter title (`Chapter N: ...`) into a kicker label and comma/colon clauses. */
export function splitEnChapterTitle(fullTitle: string): SplitChapterTitle {
  const trimmed = String(fullTitle || "").trim();
  const match = trimmed.match(/^(Chapter\s+\d+)\s*:\s*(.+)$/i);
  if (!match) {
    return {
      label: "",
      clauses: trimmed.split(/(?<=[,:])\s+/).filter(Boolean),
    };
  }
  return {
    label: match[1],
    clauses: match[2].split(/(?<=[,:])\s+/).filter(Boolean),
  };
}

/** Splits a bilingual Chinese subtitle so line breaks never cut inside phrases. */
export function splitZhSubtitlePhrases(fullTitle: string): string[] {
  const trimmed = String(fullTitle || "").trim();
  const match = trimmed.match(/^(第[一二三四五六七八九十百零\d]+章[\s\u3000]+)(.+)$/);
  if (!match) return trimmed.split(/(?<=，)/).filter(Boolean);
  const bodyPhrases = match[2].split(/(?<=，)/).filter(Boolean);
  if (bodyPhrases.length === 0) return [match[1]];
  return [`${match[1]}${bodyPhrases[0]}`, ...bodyPhrases.slice(1)];
}
