// Pure helpers for the free in-browser 聽書 / Listen player (Web Speech API).
// No audio files, no paid services. Kept DOM-free so it can be unit tested.

export type ListenLang = "zh" | "en";

/** iOS Safari cuts long utterances; every chunk stays well under 200 characters. */
export const LISTEN_MAX_CHUNK = 160;

export const LISTEN_RATES = [0.8, 1, 1.25, 1.5] as const;

export function listenBcp47(lang: ListenLang): string {
  return lang === "en" ? "en-US" : "zh-TW";
}

/** Preferred voice order: zh-TW, zh-CN, zh-HK (then any zh); en-US (then any en). */
export function listenLangPreference(lang: ListenLang): string[] {
  return lang === "en" ? ["en-us", "en-gb", "en"] : ["zh-tw", "zh-cn", "zh-hk", "zh"];
}

// The Web Speech API has no gender field. Prefer only known voice names and
// retain the existing language fallback when a device does not offer one.
const PREFERRED_NARRATOR_NAMES = {
  zh: /\b(?:yunjhe|yunxi|yunyang|yunfeng|yunhao)(?:neural)?\b/i,
  en: /\b(?:alex|daniel|david|guy|mark|ryan)(?:neural)?\b/i,
} satisfies Record<ListenLang, RegExp>;

export function pickListenVoice<T extends { lang: string; name?: string }>(voices: readonly T[], lang: ListenLang): T | null {
  const normalised = voices.map((voice) => ({ voice, tag: voice.lang.replace("_", "-").toLowerCase() }));
  const order = listenLangPreference(lang);
  for (const knownOnly of [true, false]) {
    for (const wanted of order) {
      const hit = normalised.find(({ voice, tag }) => {
        const matchesLanguage = wanted.length === 2 ? tag === wanted || tag.startsWith(wanted + "-") : tag === wanted;
        return matchesLanguage && (!knownOnly || PREFERRED_NARRATOR_NAMES[lang].test(voice.name ?? ""));
      });
      if (hit) return hit.voice;
    }
  }
  return null;
}

function hardSplit(text: string, max: number): string[] {
  const out: string[] = [];
  let rest = text;
  while (rest.length > max) {
    let cut = rest.lastIndexOf(" ", max);
    if (cut < max * 0.5) cut = max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out.filter(Boolean);
}

/** Split one paragraph into speakable chunks (each < max chars), on sentence boundaries where possible. */
export function chunkParagraph(paragraph: string, max: number = LISTEN_MAX_CHUNK): string[] {
  const text = paragraph.replace(/\s+/g, " ").trim();
  if (!text) return [];
  if (text.length <= max) return [text];
  // Sentence pieces keep their trailing punctuation (CJK and Latin).
  const pieces = text.match(/[^。！？!?；;…\n]+(?:[。！？!?；;…]+["”’」』)）]*|(?:\.(?=\s|$))["”’」』)）]*|$)\s*/g) ?? [text];
  const chunks: string[] = [];
  let current = "";
  for (const raw of pieces) {
    const piece = raw.trim();
    if (!piece) continue;
    if (piece.length > max) {
      if (current) chunks.push(current);
      current = "";
      chunks.push(...hardSplit(piece, max));
      continue;
    }
    if (current && current.length + piece.length + 1 > max) {
      chunks.push(current);
      current = piece;
    } else {
      current = current ? (/[\u3000-\u9fff\uff00-\uffef]$/.test(current) ? current + piece : current + " " + piece) : piece;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export interface ListenParagraph {
  index: number;
  chunks: string[];
}

export function buildListenQueue(paragraphs: readonly string[], max: number = LISTEN_MAX_CHUNK): ListenParagraph[] {
  return paragraphs
    .map((text, index) => ({ index, chunks: chunkParagraph(text, max) }))
    .filter((entry) => entry.chunks.length > 0);
}

export const FREE_AUDIO_CHAPTERS = new Set(["ch01", "ch02", "ch03"]);

/** Returns the public MP3 path for free chapters 1–3 only; ch04+ always return "". */
export function serialChapterAudioSrc(slug: string | undefined, lang: ListenLang): string {
  const normalized = String(slug || "").trim().toLowerCase();
  if (!FREE_AUDIO_CHAPTERS.has(normalized)) return "";
  return `/audio/${normalized}-${lang}.mp3`;
}

export function isListenSupported(win: { speechSynthesis?: unknown; SpeechSynthesisUtterance?: unknown } | undefined): boolean {
  return Boolean(win && win.speechSynthesis && win.SpeechSynthesisUtterance);
}
