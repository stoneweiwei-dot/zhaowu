/** Display title for volume 1. Change this one line when Stone approves a title. */
export const SERIES_TITLE = "《九天破妄記》・卷一";
export const SERIES_SHORT_TITLE = "九天破妄記";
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
  slug: "ch01" | "ch02" | "ch03" | "ch04" | "ch05" | "ch06";
  title: string;
  free: boolean;
  paidChapterId: "vol1/ch04" | "vol1/ch05" | "vol1/ch06" | null;
};

export const VOL1_CHAPTERS: readonly Vol1ChapterMeta[] = [
  { number: 1, slug: "ch01", title: "第一章　天條改制，人間為薪", free: true, paidChapterId: null },
  { number: 2, slug: "ch02", title: "第二章　藏鋒破曉", free: true, paidChapterId: null },
  { number: 3, slug: "ch03", title: "第三章　燃燈入局", free: true, paidChapterId: null },
  { number: 4, slug: "ch04", title: "第四章　以骨為爐", free: false, paidChapterId: "vol1/ch04" },
  { number: 5, slug: "ch05", title: "第五章　瘴林問藥", free: false, paidChapterId: "vol1/ch05" },
  { number: 6, slug: "ch06", title: "第六章　鏡照業火，血破重圍", free: false, paidChapterId: "vol1/ch06" },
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
