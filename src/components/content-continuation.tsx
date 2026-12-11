import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { copyPlainText } from "@/components/chart-trust-panel";
import { publicShareUrl } from "@/lib/share-url";

const BOOKMARKS_KEY = "zhaowu.bookmarks.v1";

export type ContinuationLink = {
  to: string;
  title: string;
  note?: string;
};

type Props = {
  currentPath: string;
  prev?: ContinuationLink;
  next?: ContinuationLink;
  related?: ContinuationLink[];
};

function readBookmarks(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function ContentContinuation({ currentPath, prev, next, related = [] }: Props) {
  const { locale } = useI18n();
  const [bookmarked, setBookmarked] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    setBookmarked(readBookmarks().includes(currentPath));
    setStatus("");
  }, [currentPath]);

  const copy = locale === "en"
    ? {
        heading: "Continue reading",
        prev: "Previous",
        next: "Next",
        related: "Related reading",
        share: "Share this page",
        shared: "Link copied for sharing.",
        shareFailed: "Could not copy the link automatically.",
        bookmark: "Save bookmark (this browser)",
        bookmarked: "Bookmarked (this browser)",
        bookmarkLimit: "Bookmarks are saved in this browser only; cross-device sync is not available yet.",
        rss: "Subscribe via RSS",
      }
    : locale === "zh-Hans"
      ? {
          heading: "继续阅读与延伸",
          prev: "上一篇",
          next: "下一篇",
          related: "相关内容",
          share: "分享本页",
          shared: "已复制页面链接。",
          shareFailed: "暂时无法复制链接，请手动复制网址。",
          bookmark: "收藏本页（仅本机）",
          bookmarked: "已收藏（仅本机）",
          bookmarkLimit: "收藏与阅读进度仅保存在当前设备的浏览器，暂不支持跨设备同步。",
          rss: "订阅 RSS",
        }
      : {
          heading: "繼續閱讀與延伸",
          prev: "上一篇",
          next: "下一篇",
          related: "相關內容",
          share: "分享本頁",
          shared: "已複製頁面連結。",
          shareFailed: "暫時無法複製連結，請手動複製網址。",
          bookmark: "收藏本頁（僅本機）",
          bookmarked: "已收藏（僅本機）",
          bookmarkLimit: "收藏與閱讀進度僅保存在目前裝置的瀏覽器，尚未支援跨裝置同步。",
          rss: "訂閱 RSS",
        };

  async function handleShare() {
    setStatus("");
    const url = typeof window !== "undefined" ? publicShareUrl() : `https://zhao-wu.com${currentPath}`;
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        try {
          await navigator.share({ title: document.title, url });
          return;
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") return;
        }
      }
      await copyPlainText(url);
      setStatus(copy.shared);
    } catch {
      setStatus(copy.shareFailed);
    }
  }

  function toggleBookmark() {
    try {
      const current = readBookmarks();
      const exists = current.includes(currentPath);
      const updated = exists ? current.filter((item) => item !== currentPath) : [...current, currentPath];
      window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
      setBookmarked(!exists);
      setStatus(!exists ? copy.bookmarked : copy.bookmark);
    } catch {
      setStatus(copy.bookmarkLimit);
    }
  }

  return (
    <aside className="seal-border mt-8 space-y-5 rounded-2xl bg-cream p-5 sm:p-7" aria-label={copy.heading} data-content-continuation>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <h2 className="font-display text-lg text-ink">{copy.heading}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleShare()}
            className="inline-flex min-h-11 items-center rounded-full border border-line bg-paper px-4 py-2 text-sm text-ink transition hover:border-cinnabar/50"
            data-content-share
          >
            {copy.share}
          </button>
          <button
            type="button"
            aria-pressed={bookmarked}
            onClick={toggleBookmark}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-sm transition ${bookmarked ? "border-pine bg-pine text-white" : "border-line bg-paper text-ink hover:border-cinnabar/50"}`}
            data-content-bookmark
          >
            {bookmarked ? copy.bookmarked : copy.bookmark}
          </button>
          <a
            href="/feed.xml"
            className="inline-flex min-h-11 items-center rounded-full border border-line bg-paper px-4 py-2 text-sm text-ink underline underline-offset-4 transition hover:border-cinnabar/50"
            data-rss-link
          >
            {copy.rss}
          </a>
        </div>
      </div>

      {status ? <p role="status" className="text-xs text-pine">{status}</p> : null}
      <p className="text-xs text-ink-mute" data-bookmark-limit-note>{copy.bookmarkLimit}</p>

      {prev || next ? (
        <nav className="grid gap-3 sm:grid-cols-2" aria-label={copy.heading}>
          {prev ? (
            <Link
              to={prev.to}
              className="rounded-xl border border-line bg-paper p-4 transition hover:border-cinnabar/45"
              data-continuation-prev
            >
              <span className="block text-xs tracking-[0.16em] text-cinnabar">← {copy.prev}</span>
              <strong className="mt-1 block font-display text-base text-ink">{prev.title}</strong>
              {prev.note ? <span className="mt-1 block text-xs text-ink-mute">{prev.note}</span> : null}
            </Link>
          ) : <div />}
          {next ? (
            <Link
              to={next.to}
              className="rounded-xl border border-line bg-paper p-4 text-left transition hover:border-cinnabar/45 sm:text-right"
              data-continuation-next
            >
              <span className="block text-xs tracking-[0.16em] text-cinnabar">{copy.next} →</span>
              <strong className="mt-1 block font-display text-base text-ink">{next.title}</strong>
              {next.note ? <span className="mt-1 block text-xs text-ink-mute">{next.note}</span> : null}
            </Link>
          ) : null}
        </nav>
      ) : null}

      {related.length > 0 ? (
        <div>
          <p className="text-xs tracking-[0.18em] text-ink-mute">{copy.related}</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {related.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="inline-flex min-h-11 w-full items-center justify-between rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink transition hover:border-cinnabar/45"
                >
                  <span>{item.title}</span>
                  <span className="ml-2 text-cinnabar" aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </aside>
  );
}
