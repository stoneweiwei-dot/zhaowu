import serialCopyrightData from "./serial-copyright.json";

/** Display title for volume 1. Change this one line when Stone approves a title. */
export const SERIES_TITLE = "《九天破妄記》·卷一";

export const SERIES_ID = "novel-vol1";
export const SERIES_PRICE_LABEL = "A$9.90";
export const SERIES_AMOUNT_CENTS = 990;
export const SERIES_CURRENCY = "aud";
export const SERIES_PATH = "/serial/vol1";
export const SERIES_CLIENT_REF_PREFIX = "novel-vol1-";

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
