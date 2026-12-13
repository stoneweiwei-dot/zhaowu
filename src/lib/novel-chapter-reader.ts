import { reportAccessKey } from "@/lib/report-access";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase-config";

export type PaidChapterId = "vol1/ch04" | "vol1/ch05" | "vol1/ch06" | "vol1/ch07" | "vol1/ch08" | "vol1/ch09" | "vol1/ch10" | "vol1/ch11" | "vol1/ch12" | "vol1/ch13" | "vol1/ch14" | "vol1/ch15" | "vol1/ch16" | "vol1/ch17" | "vol1/ch18" | "vol1/ch19" | "vol1/ch20" | "vol1/ch21";

export type ChapterResult =
  | { state: "ready"; paragraphs: string[]; paragraphsEn?: string[] }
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

const sessionPattern = /^cs_live_[A-Za-z0-9]{10,200}$/;
const storageKey = "zhaowu.report-access-sessions.v1";

function sessionIds() {
  const current = new URLSearchParams(window.location.search).get("session_id");
  let saved: unknown = [];
  try { saved = JSON.parse(localStorage.getItem(storageKey) || "[]"); } catch { /* unavailable */ }
  return [...new Set([current, ...(Array.isArray(saved) ? saved.slice(-12).reverse() : [])])]
    .filter((s): s is string => typeof s === "string" && sessionPattern.test(s));
}

export async function loadNovelChapter(
  chapterIdOrSignal: PaidChapterId | AbortSignal = "vol1/ch04",
  maybeSignal?: AbortSignal,
): Promise<ChapterResult> {
  const chapterId: PaidChapterId = typeof chapterIdOrSignal === "string" ? chapterIdOrSignal : "vol1/ch04";
  const signal = typeof chapterIdOrSignal === "string" ? maybeSignal : chapterIdOrSignal;
  if (typeof window === "undefined") return { state: "locked" };
  const sessions = sessionIds();
  const accessKey = reportAccessKey();
  // Prefer the checkout just completed, then the browser key, then older receipts.
  const current = new URLSearchParams(window.location.search).get("session_id");
  const primary = current && sessions.includes(current) ? [{ sessionId: current }] : [];
  const candidates = [
    ...primary,
    ...(accessKey ? [{ accessKey }] : []),
    ...sessions.filter((id) => id !== current).map((sessionId) => ({ sessionId })),
  ];
  let fallback: ChapterResult = { state: "locked" };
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
            const existing = JSON.parse(localStorage.getItem(storageKey) || "[]");
            const saved = Array.isArray(existing) ? existing.filter((s) => typeof s === "string") : [];
            localStorage.setItem(storageKey, JSON.stringify([...new Set([...saved, current])].slice(-12)));
          } catch { /* The original checkout URL still works. */ }
        }
        const paragraphsEn =
          typeof data.chapterEn === "string" && data.chapterEn.length <= 131072 && data.chapterEn.trim()
            ? parsePaidParagraphs(data.chapterEn, true)
            : undefined;
        return {
          state: "ready",
          paragraphs: parsePaidParagraphs(data.chapter),
          ...(paragraphsEn?.length ? { paragraphsEn } : {}),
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
