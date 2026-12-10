import type { Locale } from "@/lib/i18n";

const sections = {
  "zh-Hant": {
    formal: { label: "完整命書", description: "白話解讀與插圖" },
    professional: { label: "專業詳解", description: "術語與六系統摘要" },
  },
  "zh-Hans": {
    formal: { label: "完整命书", description: "白话解读与插图" },
    professional: { label: "专业详解", description: "术语与六系统摘要" },
  },
  en: {
    formal: { label: "Full Destiny Book", description: "Plain-language reading with illustrations" },
    professional: { label: "Professional Details", description: "BaZi terms and six system summaries" },
  },
} as const;

export function baziReportViews(locale: Locale) {
  return sections[locale];
}
