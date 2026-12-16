import { reportAccessKey } from "@/lib/report-access";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase-config";

export type PaidChapterId = "vol1/ch04" | "vol1/ch05" | "vol1/ch06" | "vol1/ch07" | "vol1/ch08" | "vol1/ch09" | "vol1/ch10" | "vol1/ch11" | "vol1/ch12" | "vol1/ch13" | "vol1/ch14" | "vol1/ch15" | "vol1/ch16" | "vol1/ch17" | "vol1/ch18" | "vol1/ch19" | "vol1/ch20" | "vol1/ch21";

export type ChapterResult =
  | { state: "ready"; paragraphs: string[]; paragraphsEn?: string[]; temporaryAccess?: boolean }
  | { state: "locked" | "pending" | "unavailable" };

function parsePaidParagraphs(raw: string, stripBuyoutLines = false): string[] {
  return raw
    .trim()
    .split(/\r?\n|\x0b/)
    .map((line) => line.trim())
    .filter((line) => {
      if (!line || line === "---") return false;
      if (!stripBuyoutLines) return true;
      return (
        !line.includes("A$9.90") &&
        !line.includes("zhao-wu.com/serial/vol1") &&
        !line.startsWith("Buy ") &&
        !line.startsWith("Nine Heavens: Breaking the Illusion is an original work") &&
        !line.startsWith("The Ninefold Empyrean: A Chronicle of Maya's End is an original work") &&
        !/^第[一二三四五六]章\s/.test(line) &&
        !line.startsWith("(The first three chapters are free")
      );
    });
}

const storedSessionPattern = /^cs_(?:live|test)_[A-Za-z0-9]{10,200}$/;
const sessionPattern = /^cs_live_[A-Za-z0-9]{10,200}$/;
const accessKeyPattern = /^[A-Za-z0-9-]{20,100}$/;
const storageKey = "zhaowu.report-access-sessions.v1";
const restoredKeysStorageKey = "zhaowu.novel-restored-access-keys.v1";
const MAX_SESSIONS = 12;
const MAX_RESTORED_KEYS = 5;

export type RestoredCredentials = { key: string | null; sessions: string[] };
type PendingRestore = { keys: string[]; sessions: string[] };
// A private browsing tab may reject localStorage entirely. Keep credentials in
// this document only, never in logs, cookies or a server-side cache.
const pendingRestores = new WeakMap<Window, PendingRestore>();

function newestUnique(existing: string[], incoming: string[], limit: number): string[] {
  return [...new Set([...existing.filter((value) => !incoming.includes(value)), ...incoming])].slice(-limit);
}

function storedList(storage: Pick<Storage, "getItem">, name: string, pattern: RegExp): string[] {
  const raw = storage.getItem(name); // Storage access errors must propagate.
  try {
    const parsed: unknown = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string" && pattern.test(value)) : [];
  } catch {
    return [];
  }
}

function writeVerifiedList(storage: Pick<Storage, "getItem" | "setItem">, name: string, values: string[]): void {
  const encoded = JSON.stringify(values);
  storage.setItem(name, encoded);
  if (storage.getItem(name) !== encoded) throw new Error("NOVEL_RESTORE_STORAGE_UNAVAILABLE");
}

export function parseRestoreHash(hash: string): RestoredCredentials | null {
  if (typeof hash !== "string" || !hash.startsWith("#zw-restore=")) return null;
  const token = hash.slice("#zw-restore=".length);
  if (!/^[A-Za-z0-9_-]{1,4096}$/.test(token)) return null;
  try {
    const b64 = token.replace(/-/g, "+").replace(/_/g, "/");
    const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
    const jsonText = typeof atob === "function"
      ? atob(b64 + pad)
      : Buffer.from(b64 + pad, "base64").toString("utf8");
    const parsed = JSON.parse(jsonText) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const obj = parsed as { k?: unknown; s?: unknown };
    const key = typeof obj.k === "string" && accessKeyPattern.test(obj.k) ? obj.k : null;
    const rawSessions = Array.isArray(obj.s) ? obj.s : [];
    const sessions = [...new Set(rawSessions.filter((s): s is string => typeof s === "string" && sessionPattern.test(s)))].slice(-MAX_SESSIONS);
    if (!key && sessions.length === 0) return null;
    return { key, sessions };
  } catch {
    return null;
  }
}

export function mergeRestoredCredentials(
  storage: Pick<Storage, "getItem" | "setItem">,
  restored: RestoredCredentials,
): void {
  if (restored.sessions.length > 0) {
    const existing = storedList(storage, storageKey, storedSessionPattern);
    writeVerifiedList(storage, storageKey, newestUnique(existing, restored.sessions.filter((id) => sessionPattern.test(id)), MAX_SESSIONS));
  }
  if (restored.key && accessKeyPattern.test(restored.key)) {
    const existing = storedList(storage, restoredKeysStorageKey, accessKeyPattern);
    writeVerifiedList(storage, restoredKeysStorageKey, newestUnique(existing, [restored.key], MAX_RESTORED_KEYS));
  }
}

export function readRestoredAccessKeys(storage?: Pick<Storage, "getItem"> | null): string[] {
  try {
    const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    return store ? [...new Set(storedList(store, restoredKeysStorageKey, accessKeyPattern))].slice(-MAX_RESTORED_KEYS).reverse() : [];
  } catch {
    return [];
  }
}

export function consumeNovelRestoreHash(): boolean {
  if (typeof window === "undefined") return false;
  const hash = window.location.hash || "";
  const isRestore = hash.startsWith("#zw-restore=");
  const parsed = isRestore ? parseRestoreHash(hash) : null;
  let pending = pendingRestores.get(window);
  if (parsed) {
    pending = {
      keys: newestUnique(pending?.keys ?? [], parsed.key ? [parsed.key] : [], MAX_RESTORED_KEYS),
      sessions: newestUnique(pending?.sessions ?? [], parsed.sessions, MAX_SESSIONS),
    };
    pendingRestores.set(window, pending);
  }
  // Capture first, then scrub even when storage fails. Retry pending writes on
  // subsequent reader loads; only discard volatile credentials after readback.
  if (isRestore) {
    try {
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}`);
    } catch { /* history replaceState is best effort */ }
  }
  let persisted = false;
  if (pending) {
    try {
      const storage = window.localStorage;
      mergeRestoredCredentials(storage, { key: null, sessions: pending.sessions });
      for (const key of pending.keys) mergeRestoredCredentials(storage, { key, sessions: [] });
      pendingRestores.delete(window);
      persisted = true;
    } catch { /* Current document still holds every pending credential. */ }
  }
  return persisted;
}

function sessionIds(saved: string[]) {
  const current = new URLSearchParams(window.location.search).get("session_id");
  return [...new Set([current, ...(pendingRestores.get(window)?.sessions.slice().reverse() ?? []), ...saved.slice(-MAX_SESSIONS).reverse()])]
    .filter((s): s is string => typeof s === "string" && sessionPattern.test(s));
}

export async function loadNovelChapter(
  chapterIdOrSignal: PaidChapterId | AbortSignal = "vol1/ch04",
  maybeSignal?: AbortSignal,
): Promise<ChapterResult> {
  const chapterId: PaidChapterId = typeof chapterIdOrSignal === "string" ? chapterIdOrSignal : "vol1/ch04";
  const signal = typeof chapterIdOrSignal === "string" ? maybeSignal : chapterIdOrSignal;
  if (typeof window === "undefined") return { state: "locked" };
  consumeNovelRestoreHash();
  const accessKey = reportAccessKey();
  const pending = pendingRestores.get(window);
  let savedSessions: string[] = [];
  let savedKeys: string[] = [];
  let storageUnavailable = !!pending;
  try {
    const storage = window.localStorage;
    savedSessions = storedList(storage, storageKey, storedSessionPattern);
    savedKeys = [...new Set(storedList(storage, restoredKeysStorageKey, accessKeyPattern))].slice(-MAX_RESTORED_KEYS).reverse();
    if (!accessKey || storage.getItem("zhaowu.report-access-key.v1") !== accessKey) storageUnavailable = true;
  } catch { storageUnavailable = true; }
  const sessions = sessionIds(savedSessions);
  const restoredKeys = [...(pending?.keys.slice().reverse() ?? []), ...savedKeys];
  // Prefer the checkout just completed, then the browser key, then restored keys, then older receipts.
  const current = new URLSearchParams(window.location.search).get("session_id");
  const primary = current && sessions.includes(current) ? [{ sessionId: current }] : [];
  const seenKeys = new Set<string>();
  const keyCandidates: Array<{ accessKey: string }> = [];
  for (const key of [accessKey, ...restoredKeys]) {
    if (key && !seenKeys.has(key)) {
      seenKeys.add(key);
      keyCandidates.push({ accessKey: key });
    }
  }
  const candidates = [
    ...primary,
    ...keyCandidates,
    ...sessions.filter((id) => id !== current).map((sessionId) => ({ sessionId })),
  ];
  let fallback: ChapterResult = { state: storageUnavailable ? "unavailable" : "locked" };
  for (const credential of candidates) {
    if (signal?.aborted) return { state: "unavailable" };
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/novel-chapter`, {
        method: "POST",
        headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ ...credential, chapterId }),
        cache: "no-store",
        credentials: "omit",
        signal,
      });
      const data = await response.json();
      if (response.status === 200 && data?.state === "ready" && typeof data.chapter === "string"
          && data.chapter.length <= 131072 && data.chapter.trim()) {
        if ("sessionId" in credential && credential.sessionId === current) {
          try {
            mergeRestoredCredentials(window.localStorage, { key: null, sessions: [current] });
          } catch {
            storageUnavailable = true;
            const previous = pendingRestores.get(window);
            pendingRestores.set(window, {
              keys: previous?.keys ?? [],
              sessions: newestUnique(previous?.sessions ?? [], [current], MAX_SESSIONS),
            });
          }
        }
        const paragraphsEn =
          typeof data.chapterEn === "string" && data.chapterEn.length <= 131072 && data.chapterEn.trim()
            ? parsePaidParagraphs(data.chapterEn, true)
            : undefined;
        return {
          state: "ready",
          paragraphs: parsePaidParagraphs(data.chapter),
          ...(paragraphsEn?.length ? { paragraphsEn } : {}),
          ...(storageUnavailable ? { temporaryAccess: true } : {}),
        };
      }
      const denied = response.status === 403 && data?.state === "locked";
      const returnedCheckout = "sessionId" in credential && credential.sessionId === current;
      if ((response.status === 202 && data?.state === "pending") || (denied && returnedCheckout)) {
        fallback = { state: "pending" };
      } else if (!denied && fallback.state === "locked") {
        fallback = { state: "unavailable" };
      }
    } catch {
      if (fallback.state === "locked") fallback = { state: "unavailable" };
    }
  }
  return fallback;
}
