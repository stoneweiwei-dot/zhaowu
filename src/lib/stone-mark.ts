/** On-screen STONE credit. Chinese keeps 原創/原创; other locales use STONE ORIGINAL. */
export function stoneMark(locale: string) {
  if (locale === "zh-Hant") return "STONE 原創";
  if (locale === "zh-Hans") return "STONE 原创";
  return "STONE ORIGINAL";
}
