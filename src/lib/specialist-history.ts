import type { Locale } from "@/lib/i18n";
import type { PalmReading } from "@/lib/core/types";
import { buildPalmPaidReading } from "@/lib/palm/paid-reading";
import { presentLunarLabel, presentPalmPalace } from "@/lib/palm/standalone-presentation";

export const SPECIALIST_HISTORY_KEY = "zhaowu.specialist-history.v1";
export const SPECIALIST_HISTORY_LIMIT = 100;
export const SPECIALIST_HISTORY_MAX_IDLE_MS = 7 * 24 * 60 * 60 * 1000;

export type SpecialistHistoryKind = "qizheng" | "ziwei" | "yizhangjing" | "fun-five-element";
export type SpecialistHistorySourcePath = "/qizheng" | "/ziwei" | "/yizhangjing" | "/fun-tests";

export type SpecialistHistorySection = {
  title: string;
  body: string;
};

export type SpecialistHistoryEntry = {
  id: string;
  kind: SpecialistHistoryKind;
  locale: Locale;
  createdAt: string;
  lastOpenedAt: string;
  sourcePath: SpecialistHistorySourcePath;
  title: string;
  inputSummary: string;
  sections: SpecialistHistorySection[];
  closing: string;
  /** True when the saved record contains paid prose; false when explicitly free-only. Undefined = legacy record. */
  hasPaidContent?: boolean;
};

type SpecialistHistoryDraft = Omit<SpecialistHistoryEntry, "id" | "createdAt" | "lastOpenedAt"> & {
  id?: string;
  createdAt?: string;
  lastOpenedAt?: string;
};

function browserStorage(storage?: Storage) {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  return window.localStorage;
}

function cleanText(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function isKind(value: unknown): value is SpecialistHistoryKind {
  return value === "qizheng" || value === "ziwei" || value === "yizhangjing" || value === "fun-five-element";
}

function isLocale(value: unknown): value is Locale {
  return value === "zh-Hant" || value === "zh-Hans" || value === "en";
}

function sourcePathForKind(kind: SpecialistHistoryKind): SpecialistHistorySourcePath {
  if (kind === "qizheng") return "/qizheng";
  if (kind === "ziwei") return "/ziwei";
  if (kind === "fun-five-element") return "/fun-tests";
  return "/yizhangjing";
}

function normalizeStamp(value: unknown, fallback: string) {
  const stamp = cleanText(value, 50);
  return Number.isFinite(Date.parse(stamp)) ? stamp : fallback;
}

function normalizeEntry(value: unknown): SpecialistHistoryEntry | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (!isKind(raw.kind) || !isLocale(raw.locale)) return null;
  const sourcePath = sourcePathForKind(raw.kind);
  const sections = Array.isArray(raw.sections)
    ? raw.sections.slice(0, 16).map((section) => {
        const item = section && typeof section === "object" ? section as Record<string, unknown> : {};
        return { title: cleanText(item.title, 120), body: cleanText(item.body, 4_000) };
      }).filter((section) => section.title && section.body)
    : [];
  const id = cleanText(raw.id, 100);
  const title = cleanText(raw.title, 160);
  if (!id || !title || !sections.length) return null;
  const createdAt = normalizeStamp(raw.createdAt, new Date().toISOString());
  return {
    id,
    kind: raw.kind,
    locale: raw.locale,
    createdAt,
    lastOpenedAt: normalizeStamp(raw.lastOpenedAt, createdAt),
    sourcePath,
    title,
    inputSummary: cleanText(raw.inputSummary, 320),
    sections,
    closing: cleanText(raw.closing, 2_000),
    ...(typeof raw.hasPaidContent === "boolean" ? { hasPaidContent: raw.hasPaidContent } : {}),
  };
}

/**
 * Builds the history payload for Dharma One-Palm submissions.
 * When NOT unlocked (`isPaidUnlocked === false`), ONLY free-chart summary rows
 * (lunar label, palace branch/star/dao) are stored so `/history` cannot leak paid text.
 */
export function buildPalmHistoryPayload(params: {
  reading: PalmReading;
  locale: Locale;
  title: string;
  inputSummary: string;
  isPaidUnlocked: boolean;
  boundary: string;
  missingHourNote?: string;
}): SpecialistHistoryDraft {
  const { reading, locale, title, inputSummary, isPaidUnlocked, boundary, missingHourNote } = params;
  const lunar = presentLunarLabel(reading.lunarLabel, locale);
  const freeSummaryLines = reading.palaces.map((palace) => {
    const item = presentPalmPalace(palace, locale);
    return `${item.lifeLabel} · ${item.zhi} · ${item.star} · ${item.dao}`;
  });
  const freeTitle = locale === "en"
    ? "Free chart summary"
    : locale === "zh-Hans"
      ? "免费命盘摘要"
      : "免費命盤摘要";
  const unlockNote = locale === "en"
    ? "Full reading is available after unlocking on the Dharma Palm page."
    : locale === "zh-Hans"
      ? "完整付费解读请在达摩一掌经页面解锁后查看。"
      : "完整付費解讀請在達摩一掌經頁面解鎖後查看。";

  if (!isPaidUnlocked) {
    return {
      kind: "yizhangjing",
      locale,
      sourcePath: "/yizhangjing",
      title,
      inputSummary,
      hasPaidContent: false,
      sections: [
        {
          title: freeTitle,
          body: [lunar, ...freeSummaryLines, ...(missingHourNote ? [missingHourNote] : [])].filter(Boolean).join("\n"),
        },
      ],
      closing: `${unlockNote}\n${boundary}`,
    };
  }

  const paid = buildPalmPaidReading(reading, locale);
  return {
    kind: "yizhangjing",
    locale,
    sourcePath: "/yizhangjing",
    title,
    inputSummary,
    hasPaidContent: true,
    sections: [
      {
        title: freeTitle,
        body: [lunar, ...freeSummaryLines].filter(Boolean).join("\n"),
      },
      ...paid.sections.map((section) => ({
        title: section.title,
        body: `${section.body}\n${section.highlight}\n${section.caution}\n${section.action}`,
      })),
    ],
    closing: reading.ready ? boundary : `${missingHourNote ?? ""}\n${boundary}`.trim(),
  };
}

const PALM_LOCKED_COPY: Record<Locale, { title: string; body: string }> = {
  "zh-Hant": {
    title: "完整解讀尚未解鎖",
    body: "此筆紀錄包含達摩一掌經付費深讀段落；未具備有效解鎖權限前不予顯示。請前往達摩一掌經頁面確認解鎖後再查看。",
  },
  "zh-Hans": {
    title: "完整解读尚未解锁",
    body: "此条记录包含达摩一掌经付费深读段落；未具备有效解锁权限前不予显示。请前往达摩一掌经页面确认解锁后再查看。",
  },
  en: {
    title: "Full reading locked",
    body: "This record includes paid Dharma Palm interpretation. It stays hidden without active access. Return to the Dharma Palm page to unlock and view it.",
  },
};

/**
 * Paywall read gate for `/history`.
 * - Non-`yizhangjing` entries pass through unchanged.
 * - `yizhangjing` entries explicitly marked `hasPaidContent: false` show their free summary.
 * - `yizhangjing` entries marked `hasPaidContent: true` OR legacy entries missing the flag
 *   (`undefined`) are masked unless `unlockedSystems.palm === true`.
 */
export function gateSpecialistHistoryEntry(
  entry: SpecialistHistoryEntry,
  unlockedSystems: { palm?: boolean },
): { entry: SpecialistHistoryEntry; locked: boolean } {
  if (entry.kind !== "yizhangjing") return { entry, locked: false };
  if (unlockedSystems.palm === true) return { entry, locked: false };
  if (entry.hasPaidContent === false) return { entry, locked: false };
  const copy = PALM_LOCKED_COPY[entry.locale] ?? PALM_LOCKED_COPY["zh-Hant"];
  return {
    locked: true,
    entry: {
      ...entry,
      sections: [{ title: copy.title, body: copy.body }],
      closing: "",
    },
  };
}

export function readSpecialistHistory(storage?: Storage): SpecialistHistoryEntry[] {
  const target = browserStorage(storage);
  if (!target) return [];
  try {
    const parsed = JSON.parse(target.getItem(SPECIALIST_HISTORY_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeEntry).filter((entry): entry is SpecialistHistoryEntry => Boolean(entry)).slice(0, SPECIALIST_HISTORY_LIMIT);
  } catch {
    return [];
  }
}

function writeSpecialistHistory(entries: SpecialistHistoryEntry[], storage?: Storage) {
  const target = browserStorage(storage);
  if (!target) return false;
  try {
    target.setItem(SPECIALIST_HISTORY_KEY, JSON.stringify(entries.slice(0, SPECIALIST_HISTORY_LIMIT)));
    return true;
  } catch {
    return false;
  }
}

export function saveSpecialistHistory(draft: SpecialistHistoryDraft, storage?: Storage) {
  const createdAt = draft.createdAt ?? new Date().toISOString();
  const candidate = normalizeEntry({
    ...draft,
    id: draft.id ?? `${draft.kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt,
    lastOpenedAt: draft.lastOpenedAt ?? createdAt,
  });
  if (!candidate) return null;
  const current = readSpecialistHistory(storage).filter((entry) => entry.id !== candidate.id);
  return writeSpecialistHistory([candidate, ...current], storage) ? candidate : null;
}

export function touchSpecialistHistoryOpened(id: string, openedAt = new Date().toISOString(), storage?: Storage) {
  const stamp = Number.isFinite(Date.parse(openedAt)) ? openedAt : new Date().toISOString();
  const next = readSpecialistHistory(storage).map((entry) => (
    entry.id === id ? { ...entry, lastOpenedAt: stamp } : entry
  ));
  writeSpecialistHistory(next, storage);
}

export function pruneSpecialistHistory(now = Date.now(), storage?: Storage) {
  const current = readSpecialistHistory(storage);
  const kept = current.filter((entry) => {
    const stamp = Date.parse(entry.lastOpenedAt || entry.createdAt);
    return Number.isFinite(stamp) && now - stamp <= SPECIALIST_HISTORY_MAX_IDLE_MS;
  });
  if (kept.length !== current.length) writeSpecialistHistory(kept, storage);
  return { kept: kept.length, removed: current.length - kept.length };
}

export function deleteSpecialistHistory(id: string, storage?: Storage) {
  writeSpecialistHistory(readSpecialistHistory(storage).filter((entry) => entry.id !== id), storage);
}

export function clearSpecialistHistory(storage?: Storage) {
  const target = browserStorage(storage);
  if (!target) return;
  try {
    target.removeItem(SPECIALIST_HISTORY_KEY);
  } catch {
    // Nothing else to do when storage is unavailable.
  }
}
