import { pageHead } from "@/lib/route-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { PurchaseConsent, usePurchaseConsent, consentNeededText } from "@/components/purchase-consent";
import { SERIES_PRICE_LABEL, SERIES_TITLE } from "@/lib/novel-vol1";
import { resolveNovelVol1Access, startNovelVol1Checkout } from "@/lib/report-access";

export const Route = createFileRoute("/serial/vol1")({ head: pageHead, component: NovelVol1Page });

const CHAPTERS = {
  "zh-Hant": {
    eyebrow: "昭梧連載",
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
    preview: "第一章預覽",
    bodies: [
      "天條改制，人間為薪。這一章是免費預覽：天上改了規矩，人間被寫進新的章程。後續章節仍在寫作中，此處先以占位正文讓你讀完前三章的結構。",
      "第二章占位正文。人間尚未聽見完整的解釋，卻已經被算進代價裡。此章免費開放。",
      "第三章占位正文。前三章到此結束。若要繼續讀下去，請在文末前往買斷卷一。",
      "第四章起的正文將在買斷後開通。在此之前，這一章保持關閉。",
    ],
    paidBody: "第四章已開通。後續正文會依連載進度更新。",
  },
  "zh-Hans": {
    eyebrow: "昭梧连载",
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
    preview: "第一章预览",
    bodies: [
      "天条改制，人间为薪。这一章是免费预览：天上改了规矩，人间被写进新的章程。后续章节仍在写作中，此处先以占位正文让你读完前三章的结构。",
      "第二章占位正文。人间尚未听见完整的解释，却已经被算进代价里。此章免费开放。",
      "第三章占位正文。前三章到此结束。若要继续读下去，请在文末前往买断卷一。",
      "第四章起的正文将在买断后开通。在此之前，这一章保持关闭。",
    ],
    paidBody: "第四章已开通。后续正文会依连载进度更新。",
  },
  en: {
    eyebrow: "ZHAOWU serial",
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
    preview: "Chapter 1 preview",
    bodies: [
      "Heaven rewrote the laws and counted the human world as fuel. This free preview stands in for the opening chapter. Later chapters are still being written; the first three are here so you can read the shape of the volume.",
      "Chapter 2 placeholder. The human world has already been counted as the cost, before a full explanation arrives. This chapter is free.",
      "Chapter 3 placeholder. The free chapters end here. To keep reading, use the buyout link at the end of this chapter.",
      "Chapter 4 and later open after the volume-1 buyout. Until then this chapter stays closed.",
    ],
    paidBody: "Chapter 4 is unlocked. Later text will be added as the serial continues.",
  },
} as const;

function NovelVol1Page() {
  const { locale } = useI18n();
  const copy = locale === "zh-Hans" ? CHAPTERS["zh-Hans"] : locale === "en" ? CHAPTERS.en : CHAPTERS["zh-Hant"];
  const consent = usePurchaseConsent();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paid, setPaid] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let alive = true;
    void resolveNovelVol1Access().then((access) => {
      if (!alive) return;
      setPaid(access.paid);
      setPending(access.pending && !access.paid);
    });
    return () => { alive = false; };
  }, []);

  async function buy() {
    if (busy || !consent.require()) return;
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
    <main className="mx-auto max-w-3xl px-5 pb-20 pt-6" data-novel-vol1-page>
      <p className="text-xs tracking-[0.26em] text-cinnabar">{copy.eyebrow}</p>
      <h1 className="mt-3 font-display text-3xl leading-tight text-ink sm:text-4xl">{SERIES_TITLE}</h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-7 text-ink-soft">{copy.lead}</p>
      <p className="mt-2 text-sm text-ink">{copy.ch[0]}–{copy.ch[2]} {copy.free} · {copy.ch[3]} {copy.included} · {SERIES_PRICE_LABEL}</p>

      <section id="buy" className="mt-8" data-novel-vol1-buy>
        {paid ? (
          <p role="status" className="text-sm leading-6">{copy.unlocked}</p>
        ) : (
          <>
            <PurchaseConsent locale={locale === "zh-Hans" || locale === "en" ? locale : "zh-Hant"} checked={consent.checked} needed={consent.needed} onChange={consent.toggle} />
            <button type="button" disabled={busy} onClick={() => void buy()} className="mt-3 min-h-11 rounded-lg bg-cinnabar px-5 text-sm text-cream disabled:opacity-50" data-novel-vol1-buy-button>
              {busy ? "…" : `${copy.buy} ${SERIES_PRICE_LABEL}`}
            </button>
            {pending ? <p role="status" className="mt-2 text-sm">{copy.pending}</p> : null}
            {error ? <p role="alert" className="mt-2 text-sm text-cinnabar">{error}</p> : null}
          </>
        )}
      </section>

      <section id="ch-1" className="mt-12" data-novel-vol1-chapter="1">
        <h2 className="font-display text-2xl text-ink">{copy.preview}</h2>
        <p className="mt-2 text-xs tracking-[0.18em] text-cinnabar">{copy.ch[0]} · {copy.free}</p>
        <p className="mt-4 text-[15px] leading-8 text-ink-soft">{copy.bodies[0]}</p>
      </section>

      <section id="ch-2" className="mt-10" data-novel-vol1-chapter="2">
        <h2 className="font-display text-2xl text-ink">{copy.ch[1]}</h2>
        <p className="mt-2 text-xs tracking-[0.18em] text-cinnabar">{copy.free}</p>
        <p className="mt-4 text-[15px] leading-8 text-ink-soft">{copy.bodies[1]}</p>
      </section>

      <section id="ch-3" className="mt-10" data-novel-vol1-chapter="3">
        <h2 className="font-display text-2xl text-ink">{copy.ch[2]}</h2>
        <p className="mt-2 text-xs tracking-[0.18em] text-cinnabar">{copy.free}</p>
        <p className="mt-4 text-[15px] leading-8 text-ink-soft">{copy.bodies[2]}</p>
        {!paid ? <p className="mt-6 text-[15px] leading-8"><a href="#buy" className="text-cinnabar underline underline-offset-4" data-novel-vol1-ch3-buy-link>{copy.buyLink}</a> · {SERIES_PRICE_LABEL}</p> : null}
      </section>

      <section id="ch-4" className="mt-10" data-novel-vol1-chapter="4" data-locked={paid ? "false" : "true"}>
        <h2 className="font-display text-2xl text-ink">{copy.ch[3]}</h2>
        <p className="mt-2 text-xs tracking-[0.18em] text-cinnabar">{paid ? copy.included : copy.locked}</p>
        <p className="mt-4 text-[15px] leading-8 text-ink-soft">{paid ? copy.paidBody : copy.bodies[3]}</p>
      </section>
    </main>
  );
}
