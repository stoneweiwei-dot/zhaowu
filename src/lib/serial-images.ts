import type { Vol1ChapterMeta } from "./novel-vol1";

export type SerialChapterSlug = Vol1ChapterMeta["slug"];
type Place = 1 | 2 | 3 | 4 | 5;
type LocalizedText = { "zh-Hant": string; "zh-Hans"?: string; en: string };

export type SerialImage = {
  src: `/serial/img/${string}`;
  alt: LocalizedText;
  caption?: LocalizedText;
  width?: number;
  height?: number;
};

export const SERIAL_IMAGES = {
  "intro": null,
  "toc": null,
  "worldview-tian-tiao": null,
  "worldview-huangquan": null,
  "worldview-darknet": null,
  "worldview-orthodoxy": null,
  "characters-shenzhao": null,
  "characters-shopkeeper": null,
  "characters-chenliu": null,
  "characters-jinhua": null,
  "characters-zhangbanxian": null,
  "characters-taizhen": null,
  "characters-yaofeng": null,
  "characters-jituo": null,
  "ch01-1": null,
  "ch01-2": null,
  "ch01-3": null,
  "ch01-4": null,
  "ch01-5": null,
  "ch02-1": null,
  "ch02-2": null,
  "ch02-3": null,
  "ch02-4": null,
  "ch02-5": null,
  "ch03-1": null,
  "ch03-2": null,
  "ch03-3": null,
  "ch03-4": null,
  "ch03-5": null,
  "ch04-1": null,
  "ch04-2": null,
  "ch04-3": null,
  "ch04-4": null,
  "ch04-5": null,
  "ch05-1": null,
  "ch05-2": null,
  "ch05-3": null,
  "ch05-4": null,
  "ch05-5": null,
  "ch06-1": null,
  "ch06-2": null,
  "ch06-3": null,
  "ch06-4": null,
  "ch06-5": null,
} satisfies Record<string, SerialImage | null> & Record<`${SerialChapterSlug}-${Place}`, SerialImage | null>;

export type SerialImageKey = keyof typeof SERIAL_IMAGES;
