import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import {
  buildListenQueue,
  chunkParagraph,
  isListenSupported,
  listenBcp47,
  LISTEN_MAX_CHUNK,
  pickListenVoice,
  serialChapterAudioSrc,
} from "../src/lib/serial-listen.ts";
import { VOL1_CHAPTERS } from "../src/lib/novel-vol1.ts";

test("every chunk of a long Chinese paragraph stays under 200 characters and loses no text", () => {
  const sentence = "他在黃泉渡口停下腳步，回頭望了一眼來時的路，風吹過空蕩蕩的河面，沒有半點舟影。";
  const paragraph = sentence.repeat(30);
  const chunks = chunkParagraph(paragraph);
  assert.ok(chunks.length > 1);
  for (const chunk of chunks) assert.ok(chunk.length < 200 && chunk.length <= LISTEN_MAX_CHUNK, String(chunk.length));
  assert.equal(chunks.join(""), paragraph);
});

test("a Chinese paragraph with no punctuation is hard-split under 200 characters", () => {
  const chunks = chunkParagraph("字".repeat(1000));
  assert.ok(chunks.every((chunk) => chunk.length < 200));
  assert.equal(chunks.join("").length, 1000);
});

test("English paragraphs split on sentence ends and words, each chunk under 200 characters", () => {
  const paragraph = Array.from({ length: 40 }, (_, i) => `The ferry waits for no one, and the river keeps count of every soul number ${i}.`).join(" ");
  const chunks = chunkParagraph(paragraph);
  assert.ok(chunks.length > 5);
  assert.ok(chunks.every((chunk) => chunk.length < 200));
  assert.equal(chunks.join(" ").replace(/\s+/g, " "), paragraph);
  const noStops = chunkParagraph("word ".repeat(300).trim());
  assert.ok(noStops.every((chunk) => chunk.length < 200));
});

test("short paragraphs stay a single chunk and empty ones are dropped from the queue", () => {
  assert.deepEqual(chunkParagraph("短句。"), ["短句。"]);
  const queue = buildListenQueue(["第一段。", "  ", "第二段。"]);
  assert.deepEqual(queue.map((entry) => entry.index), [0, 2]);
});

test("voice preference is zh-TW, then zh-CN, then zh-HK; English is en-US", () => {
  const voices = [{ lang: "zh_HK" }, { lang: "zh-CN" }, { lang: "en-GB" }, { lang: "en-US" }];
  assert.equal(pickListenVoice(voices, "zh").lang, "zh-CN");
  assert.equal(pickListenVoice([{ lang: "zh_HK" }, { lang: "zh-TW" }], "zh").lang, "zh-TW");
  assert.equal(pickListenVoice([{ lang: "zh-HK" }], "zh").lang, "zh-HK");
  assert.equal(pickListenVoice(voices, "en").lang, "en-US");
  assert.equal(pickListenVoice([{ lang: "fr-FR" }], "zh"), null);
  assert.equal(listenBcp47("zh"), "zh-TW");
  assert.equal(listenBcp47("en"), "en-US");
});

test("unsupported browsers are detected", () => {
  assert.equal(isListenSupported(undefined), false);
  assert.equal(isListenSupported({}), false);
  assert.equal(isListenSupported({ speechSynthesis: {} }), false);
  assert.equal(isListenSupported({ speechSynthesis: {}, SpeechSynthesisUtterance: function () {} }), true);
});

test("MP3 audio is offered only for ch01-ch03 and never referenced for ch04+", () => {
  for (const slug of ["ch01", "ch02", "ch03"]) {
    for (const lang of ["zh", "en"]) {
      const src = serialChapterAudioSrc(slug, lang);
      assert.equal(src, `/audio/${slug}-${lang}.mp3`);
      const fileUrl = new URL(`../public${src}`, import.meta.url);
      assert.equal(existsSync(fileUrl), true, `missing public${src}`);
      assert.ok(statSync(fileUrl).size < 25 * 1024 * 1024, `${src} exceeds 25 MiB`);
    }
  }
  for (const ch of VOL1_CHAPTERS) {
    if (!ch.free) {
      assert.equal(serialChapterAudioSrc(ch.slug, "zh"), "");
      assert.equal(serialChapterAudioSrc(ch.slug, "en"), "");
    }
  }
  assert.equal(serialChapterAudioSrc(undefined, "zh"), "");
  const reader = readFileSync(new URL("../src/components/serial-reader.tsx", import.meta.url), "utf8");
  assert.match(reader, /audioSlug=\{meta\.free \? meta\.slug : undefined\}/);
});
