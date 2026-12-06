/** Display title for volume 1. Change this one line when Stone approves a title. */
export const SERIES_TITLE = "昭梧連載・卷一（書名待定）";

export const SERIES_ID = "novel-vol1";
export const SERIES_PRICE_LABEL = "A$9.90";
export const SERIES_AMOUNT_CENTS = 990;
export const SERIES_CURRENCY = "aud";
export const SERIES_PATH = "/serial/vol1";
export const SERIES_CLIENT_REF_PREFIX = "novel-vol1-";

export function novelVol1ClientReference(accessKey: string) {
  return `${SERIES_CLIENT_REF_PREFIX}${accessKey}`;
}

/** Returns the browser access key encoded in a series client_reference_id, or null. */
export function parseNovelVol1ClientReference(value: string): string | null {
  const raw = String(value || "").trim();
  if (!raw.startsWith(SERIES_CLIENT_REF_PREFIX)) return null;
  const accessKey = raw.slice(SERIES_CLIENT_REF_PREFIX.length);
  if (!/^[A-Za-z0-9-]{20,100}$/.test(accessKey)) return null;
  if (raw.length > 100) return null;
  return accessKey;
}
