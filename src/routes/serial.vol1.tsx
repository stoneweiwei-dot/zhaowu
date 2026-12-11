import { pageHead } from "@/lib/route-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { PurchaseConsent, usePurchaseConsent, consentNeededText } from "@/components/purchase-consent";
import chapterOne from "@/content/serial-vol1/ch01.md?raw";
import chapterTwo from "@/content/serial-vol1/ch02.md?raw";
import chapterThree from "@/content/serial-vol1/ch03.md?raw";
import { SERIES_PRICE_LABEL, SERIES_TITLE, serialCopyrightNotice } from "@/lib/novel-vol1";
import { startNovelVol1Checkout } from "@/lib/report-access";
import { loadNovelChapter, type ChapterResult } from "@/lib/novel-chapter-reader";
import { NovelChapterBody } from "@/components/novel-chapter-body";

export const Route = createFileRoute("/serial/vol1")({ head: pageHead, component: NovelVol1Page });

const FREE_CHAPTERS = [chapterOne, chapterTwo, chapterThree].map((chapter) => {
  const [title, ...lines] = chapter.trim().split(/\r?\n/);
  return { title, lines: lines.filter((line) => line.trim()) };
});

const CHAPTERS = {
  "zh-Hant": {
    eyebrow: "昭梧 · 連載",
    lead: "前三章免費閱讀。卷一全本一次買斷，第四章起一併開通。不會自動續費。",
    buy: "買斷卷一",
    notReady: "尚未開放購買。請稍後再試。",
    storage: "無法在此瀏覽器保存付款憑證。請允許網站儲存資料或改用其他瀏覽器後再付款。",
    fail: "暫時無法前往付款，請稍後重試。",
    pending: "正在確認付款狀態。如等待較久，請先重新整理本頁，避免重複付款。",
    unlocked: "卷一已開通，可閱讀第四章起的內容。",
    ch: ["第一章", "第二章", "第三章", "第四章"],
    free: "免費",
    included: "含在買斷內",
    locked: "買斷後開通",
    buyLink: "前往買斷卷一",
    lockedBody: "第四章起的正文將在買斷後開通。在此之前，這一章保持關閉。",
    unavailable: "第四章暫時無法讀取。請重試，不要重複付款。",
    retry: "重試讀取第四章",
    checking: "正在確認第四章是否可讀。",
  },
  "zh-Hans": {
    eyebrow: "昭梧 · 连载",
    lead: "前三章免费阅读。卷一全本一次买断，第四章起一并开通。不会自动续费。",
    buy: "买断卷一",
    notReady: "尚未开放购买。请稍后再试。",
    storage: "无法在此浏览器保存付款凭证。请允许网站存储数据或改用其他浏览器后再付款。",
    fail: "暂时无法前往付款，请稍后重试。",
    pending: "正在确认付款状态。如等待较久，请先刷新本页，避免重复付款。",
    unlocked: "卷一已开通，可阅读第四章起的内容。",
    ch: ["第一章", "第二章", "第三章", "第四章"],
    free: "免费",
    included: "含在买断内",
    locked: "买断后开通",
    buyLink: "前往买断卷一",
    lockedBody: "第四章起的正文将在买断后开通。在此之前，这一章保持关闭。",
    unavailable: "第四章暂时无法读取。请重试，不要重复付款。",
    retry: "重试读取第四章",
    checking: "正在确认第四章是否可读。",
  },
  en: {
    eyebrow: "ZHAOWU · SERIAL",
    lead: "Chapters 1–3 are free. A one-time volume-1 buyout unlocks chapter 4 onward. There is no subscription or auto-renewal.",
    buy: "Buy volume 1",
    notReady: "Purchasing is not open yet. Please try again later.",
    storage: "This browser cannot save your purchase for recovery. Allow site storage or use another browser before paying.",
    fail: "Checkout could not open. Please try again.",
    pending: "Checking payment status. If this takes longer, refresh this page before trying to pay again.",
    unlocked: "Volume 1 is unlocked. Chapter 4 onward is now open.",
    ch: ["Chapter 1", "Chapter 2", "Chapter 3", "Chapter 4"],
    free: "Free",
    included: "Included in the buyout",
    locked: "Unlocks after purchase",
    buyLink: "Go to the volume 1 buyout",
    lockedBody: "Chapter 4 and later open after the volume-1 buyout. Until then this chapter stays closed.",
    unavailable: "Chapter 4 could not load. Try again without making another payment.",
    retry: "Retry opening chapter 4",
    checking: "Checking whether chapter 4 is available.",
  },
} as const;

function NovelVol1Page() {
  const { locale } = useI18n();
  const copy = locale === "zh-Hans" ? CHAPTERS["zh-Hans"] : locale === "en" ? CHAPTERS.en : CHAPTERS["zh-Hant"];
  const consent = usePurchaseConsent();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [chapter, setChapter] = useState<ChapterResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const paid = chapter?.state === "ready";
  const canBuy = chapter?.state === "locked";

  useEffect(() => {
    const controller = new AbortController();
    void loadNovelChapter(controller.signal).then((result) => {
      if (!controller.signal.aborted) setChapter(result);
    });
    return () => controller.abort();
  }, [attempt]);

  function retryChapter() {
    setChapter(null);
    setAttempt((value) => value + 1);
  }

  async function buy() {
    if (!canBuy || busy || !consent.require()) return;
    setBusy(true);
    setError("");
    try {
      await startNovelVol1Checkout();
    } catch (cause) {
      setBusy(false);
      const code = cause instanceof Error ? cause.message : "";
      setError(code === "CONSENT_REQUIRED" ? consentNeededText(locale === "zh-Hans" || locale === "en" ? locale : "zh-Hant")
        : code === "PRICE_NOT_CONFIGURED" ? copy.notReady
        : code === "CHECKOUT_STORAGE_UNAVAILABLE" ? copy.storage
        : copy.fail);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-5 pb-6 pt-6" data-novel-vol1-page>
      <p className="text-xs tracking-[0.26em] text-cinnabar">{copy.eyebrow}</p>
      <h1 className="mt-3 font-display text-3xl leading-tight text-ink sm:text-4xl">
        <span lang="zh-Hant">{SERIES_TITLE}</span>
      </h1>
      <p lang="zh-Hant" className="mt-2 text-sm text-ink">昭梧 · S 原創</p>
      {locale === "zh-Hans" ? (
        <p className="mt-1 text-xs text-ink-mute" data-serial-script-note>本作正文以繁体呈现</p>
      ) : null}
      <p className="mt-4 max-w-2xl text-[15px] leading-7 text-ink-soft">{copy.lead}</p>
      <p className="mt-2 text-sm text-ink">{copy.ch[0]}–{copy.ch[2]} {copy.free} · {copy.ch[3]} {copy.included} · {SERIES_PRICE_LABEL}</p>

      <section id="buy" className="mt-8" data-novel-vol1-buy>
        {paid ? (
          <p role="status" className="text-sm leading-6">{copy.unlocked}</p>
        ) : canBuy ? (
          <>
            <PurchaseConsent locale={locale === "zh-Hans" || locale === "en" ? locale : "zh-Hant"} checked={consent.checked} needed={consent.needed} onChange={consent.toggle} />
            <button type="button" disabled={busy} onClick={() => void buy()} className="mt-3 min-h-11 rounded-lg bg-cinnabar px-5 text-sm text-cream disabled:opacity-50" data-novel-vol1-buy-button>
              {busy ? "…" : `${copy.buy} ${SERIES_PRICE_LABEL}`}
            </button>
            {error ? <p role="alert" className="mt-2 text-sm text-cinnabar">{error}</p> : null}
          </>
        ) : null}
      </section>

      {FREE_CHAPTERS.map(({ title, lines }, index) => (
        <section key={title} id={`ch-${index + 1}`} className="mt-12" data-novel-vol1-chapter={index + 1}>
          <h2 lang="zh-Hant" className="font-display text-2xl text-ink">{title}</h2>
          <p className="mt-2 text-xs tracking-[0.18em] text-cinnabar">{copy.free}</p>
          <div lang="zh-Hant" className="mt-4 space-y-3 whitespace-pre-wrap text-[15px] leading-8 text-ink-soft">
            {lines.map((line, lineIndex) => <p key={lineIndex}>{line}</p>)}
          </div>
          {index === 2 && canBuy ? <p className="mt-6 text-[15px] leading-8"><a href="#buy" className="text-cinnabar underline underline-offset-4" data-novel-vol1-ch3-buy-link>{copy.buyLink}</a> · {SERIES_PRICE_LABEL}</p> : null}
        </section>
      ))}

      <section id="ch-4" className="mt-10" data-novel-vol1-chapter="4" data-locked={paid ? "false" : "true"}>
        <h2 className="font-display text-2xl text-ink"><span lang="zh-Hant">第四章　以骨為爐</span></h2>
        <p className="mt-2 text-xs tracking-[0.18em] text-cinnabar">{paid ? copy.included : copy.locked}</p>
        {chapter ? (
          <NovelChapterBody result={chapter} retry={retryChapter} locked={copy.lockedBody}
            pending={copy.pending} unavailable={copy.unavailable} retryLabel={copy.retry} />
        ) : <p role="status" className="mt-4 text-[15px] leading-8 text-ink-soft">{copy.checking}</p>}
      </section>

      <p className="mt-10 border-t border-line pt-4 text-xs leading-6 text-ink-mute" data-novel-vol1-copyright>
        {serialCopyrightNotice(locale)}
      </p>
    </main>
  );
}
