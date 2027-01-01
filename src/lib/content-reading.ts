export const KNOWLEDGE_ARTICLES = [
  "/knowledge/true-solar-time",
  "/knowledge/southern-hemisphere-bazi",
  "/knowledge/five-elements-tone-qi",
  "/knowledge/five-elements-talent",
  "/knowledge/twelve-growth-stages",
  "/knowledge/zhunti-method",
  "/knowledge/tummo-inner-alchemy",
  "/knowledge/hungry-ghost-realm",
  "/knowledge/dao-gives-birth-to-one",
  "/knowledge/system-map",
  "/knowledge/shushu-boundary",
  "/knowledge/nine-heavens-lamps",
  "/knowledge/xiuxian-cultivation",
  "/knowledge/benming-gua",
];

export const READING_LABELS = {
  "zh-Hant": { previous: "上一篇", next: "下一篇", related: "繼續閱讀" },
  "zh-Hans": { previous: "上一篇", next: "下一篇", related: "继续阅读" },
  en: { previous: "Previous", next: "Next", related: "Continue reading" },
};

export const skyEventAnchor = (id: string) => `sky-event-${id}`;

export function readingLinks<T>(items: readonly T[], index: number) {
  return { previous: items[index - 1], next: items[index + 1] };
}

export function knowledgeReading(path: string) {
  const index = KNOWLEDGE_ARTICLES.indexOf(path);
  const { previous, next } = readingLinks(KNOWLEDGE_ARTICLES, index);
  const related = path === "/knowledge/true-solar-time"
    ? ["/knowledge", "/knowledge/five-elements-tone-qi", "/knowledge/shushu-boundary", "/knowledge/system-map"]
    : ["/knowledge", "/sky-events"];
  return { previous, next, related };
}
