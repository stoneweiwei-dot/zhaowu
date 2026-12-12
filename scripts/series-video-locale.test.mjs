import assert from "node:assert/strict";
import test from "node:test";
import { resolveSeriesVideoEmbedUrl, SERIES_VIDEOS } from "../src/lib/series-hub-data.ts";

test("resolveSeriesVideoEmbedUrl handles zh, en with custom ID, and en fallback when youtubeIdEn is empty", () => {
  const withEn = { youtubeId: "zhOrig123", youtubeIdEn: "enCustom999" };
  const withoutEn = { youtubeId: "zhOrig123", youtubeIdEn: "" };

  // 1. zh-Hant and zh-Hans always use the original Chinese YouTube ID even if youtubeIdEn is set
  assert.equal(resolveSeriesVideoEmbedUrl(withEn, "zh-Hant"), "https://www.youtube-nocookie.com/embed/zhOrig123");
  assert.equal(resolveSeriesVideoEmbedUrl(withEn, "zh-Hans"), "https://www.youtube-nocookie.com/embed/zhOrig123");

  // 2. en uses youtubeIdEn when populated
  assert.equal(resolveSeriesVideoEmbedUrl(withEn, "en"), "https://www.youtube-nocookie.com/embed/enCustom999");

  // 3. en falls back to original youtubeId when youtubeIdEn is empty
  assert.equal(resolveSeriesVideoEmbedUrl(withoutEn, "en"), "https://www.youtube-nocookie.com/embed/zhOrig123");

  // Current live catalog entries use official English YouTube IDs on en and keep zh IDs untouched
  assert.equal(SERIES_VIDEOS.main.youtubeIdEn, "M74NicajuUU");
  assert.equal(SERIES_VIDEOS.short.youtubeIdEn, "AQpjhvH6mKc");
  assert.equal(resolveSeriesVideoEmbedUrl(SERIES_VIDEOS.main, "zh-Hant"), "https://www.youtube-nocookie.com/embed/xPfHJAxC0sU");
  assert.equal(resolveSeriesVideoEmbedUrl(SERIES_VIDEOS.short, "zh-Hans"), "https://www.youtube-nocookie.com/embed/5jEMBxxCFYA");
  assert.equal(resolveSeriesVideoEmbedUrl(SERIES_VIDEOS.main, "en"), "https://www.youtube-nocookie.com/embed/M74NicajuUU");
  assert.equal(resolveSeriesVideoEmbedUrl(SERIES_VIDEOS.short, "en"), "https://www.youtube-nocookie.com/embed/AQpjhvH6mKc");
});
