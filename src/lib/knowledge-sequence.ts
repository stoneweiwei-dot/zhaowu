import type { Locale } from "@/lib/i18n";

export type KnowledgeArticleEntry = {
  path: string;
  title: Record<Locale, string>;
};

export const KNOWLEDGE_SEQUENCE: KnowledgeArticleEntry[] = [
  {
    path: "/knowledge/true-solar-time",
    title: {
      "zh-Hant": "真太陽時怎麼算：經度差、均時差與夏令時",
      "zh-Hans": "真太阳时怎么算：经度差、均时差与夏令时",
      en: "How true solar time is calculated: longitude, equation of time and DST",
    },
  },
  {
    path: "/knowledge/southern-hemisphere-bazi",
    title: {
      "zh-Hant": "南半球八字怎麼排：節氣、真太陽時與季節環境校正",
      "zh-Hans": "南半球八字怎么排：节气、真太阳时与季节环境校正",
      en: "Southern Hemisphere BaZi: solar terms, true solar time and seasonal calibration",
    },
  },
  {
    path: "/knowledge/five-elements-tone-qi",
    title: {
      "zh-Hant": "五行五色、五音與五氣",
      "zh-Hans": "五行五色、五音与五气",
      en: "Five Elements, colours, tones and qi",
    },
  },
  {
    path: "/knowledge/five-elements-talent",
    title: {
      "zh-Hant": "八字裡最多的五行，看你的天賦落在哪一型",
      "zh-Hans": "八字里最多的五行，看你的天赋落在哪一型",
      en: "The most frequent element in your BaZi: where your talent sits",
    },
  },
  {
    path: "/knowledge/system-map",
    title: {
      "zh-Hant": "昭梧命理系統能力地圖",
      "zh-Hans": "昭梧命理系统能力地图",
      en: "Zhaowu system capability map",
    },
  },
  {
    path: "/knowledge/shushu-boundary",
    title: {
      "zh-Hant": "術數的邊界",
      "zh-Hans": "术数的边界",
      en: "The boundary of the divination arts",
    },
  },
  {
    path: "/knowledge/xiuxian-cultivation",
    title: {
      "zh-Hant": "修仙：把命運修在自己手裡",
      "zh-Hans": "修仙：把命运修在自己手里",
      en: "Cultivation: holding your destiny in your own hands",
    },
  },
  {
    path: "/knowledge/nine-heavens-lamps",
    title: {
      "zh-Hant": "九重天外，無人掌燈 · 緣起四境",
      "zh-Hans": "九重天外，无人掌灯 · 缘起四境",
      en: "Beyond Nine Heavens · Four lamps and dependent origination",
    },
  },
  {
    path: "/knowledge/benming-gua",
    title: {
      "zh-Hant": "命理深潛：不談改運，只看你靈魂出廠設定的本命卦密碼",
      "zh-Hans": "命理深潜：不谈改运，只看你灵魂出厂设置的本命卦密码",
      en: "Destiny Deep Dive: No Fortune-Altering, Just Your Soul's Natal Gua Code",
    },
  },
];

export function knowledgeContinuation(currentPath: string, locale: Locale) {
  const index = KNOWLEDGE_SEQUENCE.findIndex((item) => item.path === currentPath);
  const prevItem = index > 0 ? KNOWLEDGE_SEQUENCE[index - 1] : null;
  const nextItem = index >= 0 && index < KNOWLEDGE_SEQUENCE.length - 1 ? KNOWLEDGE_SEQUENCE[index + 1] : null;
  const relatedItems = KNOWLEDGE_SEQUENCE.filter((item) => item.path !== currentPath && item.path !== prevItem?.path && item.path !== nextItem?.path).slice(0, 3);
  return {
    prev: prevItem ? { to: prevItem.path, title: prevItem.title[locale] } : undefined,
    next: nextItem ? { to: nextItem.path, title: nextItem.title[locale] } : undefined,
    related: [
      ...relatedItems.map((item) => ({ to: item.path, title: item.title[locale] })),
      {
        to: "/sample-report",
        title: locale === "en" ? "Sample Destiny Book" : locale === "zh-Hans" ? "公开命书示例" : "公開命書示例",
      },
    ],
  };
}
