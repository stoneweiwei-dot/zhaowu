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
    path: "/knowledge/twelve-growth-stages",
    title: {
      "zh-Hant": "十二長生：一顆種子的一圈旅程",
      "zh-Hans": "十二长生：一颗种子的一圈旅程",
      en: "The Twelve Growth Stages: one seed, one full circle",
    },
  },
  {
    path: "/knowledge/zhunti-method",
    title: {
      "zh-Hant": "準提法：一面鏡子，一個咒，九品成就",
      "zh-Hans": "准提法：一面镜子，一个咒，九品成就",
      en: "The Zhunti Method: One Mirror, One Mantra, Nine Grades",
    },
  },
  {
    path: "/knowledge/tummo-inner-alchemy",
    title: {
      "zh-Hant": "拙火與內丹：古人如何用身體對抗熵增",
      "zh-Hans": "拙火与内丹：古人如何用身体对抗熵增",
      en: "Tummo and Inner Alchemy: How the Ancients Fought Entropy with the Body",
    },
  },
  {
    path: "/knowledge/hungry-ghost-realm",
    title: {
      "zh-Hant": "餓鬼道：生一個，吃一個——佛教宇宙裡的飢餓",
      "zh-Hans": "饿鬼道：生一个，吃一个——佛教宇宙里的饥饿",
      en: "The Hungry Ghost Realm: Hunger in the Buddhist Cosmos",
    },
  },
  {
    path: "/knowledge/dao-gives-birth-to-one",
    title: {
      "zh-Hant": "道生一：一生二，二生三，三生萬物",
      "zh-Hans": "道生一：一生二，二生三，三生万物",
      en: "The Dao Gives Birth to One: One, Two, Three, and the Ten Thousand Things",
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
