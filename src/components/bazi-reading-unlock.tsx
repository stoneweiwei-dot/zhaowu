import { PaywallTeaser, PaymentNote } from "./paywall-teaser";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { reportAccessPrice, resolveReportAccess, startReportCheckout } from "@/lib/report-access";
import { watchReportAccess } from "@/lib/report-access-watch";
import { oncePerSession, trackConversion } from "@/lib/observability/conversion-telemetry";
import { PurchaseConsent, usePurchaseConsent } from "@/components/purchase-consent";
import type { DataGradeReport } from "@/lib/bazi/data-grade";

/** Default closed; access comes only from the existing server verification. */
export function useBaziReadingAccess() {
  const [unlocked, setUnlocked] = useState(false);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    return watchReportAccess(() => resolveReportAccess("bazi"), access => {
      setUnlocked(access.level === "system");
      setPending(access.pending && access.level !== "system");
    }, () => setUnlocked(false));
  }, []);
  return { unlocked, pending };
}

export function BaziReadingUnlock({ locale, freeResults = [], reportId, grade, pending = false }: { locale: Locale; freeResults?: string[]; reportId?: string; grade?: DataGradeReport | null; pending?: boolean }) {
  const consent = usePurchaseConsent(grade);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const text = (hant: string, hans: string, en: string) => locale === "zh-Hant" ? hant : locale === "zh-Hans" ? hans : en;
  const deepPrice = reportAccessPrice("system", "bazi").price;
  useEffect(() => {
    // Rendered only while the reading is locked, so mounting == paywall visible.
    if (oncePerSession("paywall:bazi")) trackConversion("zhaowu_paywall_viewed", { system: "bazi", level: "quick" });
  }, []);
  async function unlock() {
    if (!consent.require() || busy) return;
    setBusy(true);
    setError("");
    try { await startReportCheckout("system", "bazi", reportId); }
    catch (cause) { setError(cause instanceof Error && cause.message === "CHECKOUT_STORAGE_UNAVAILABLE" ? text("無法在此瀏覽器保存付款憑證。請允許網站儲存資料或使用其他瀏覽器後再付款。", "无法在此浏览器保存付款凭证。请允许网站存储数据或使用其他浏览器后再付款。", "This browser cannot save your purchase for recovery. Allow site storage or use another browser before paying.") : text("暫時無法前往付款，請稍後重試。", "暂时无法前往付款，请稍后重试。", "Checkout could not open. Please try again.")); setBusy(false); }
  }
  return <section className="mb-4 mt-6" data-bazi-reading-locked id="bazi-decision">
    <div className="rounded-[2rem] bg-ink px-6 py-8 text-cream sm:px-10 sm:py-10" data-reading-decision-zone>
      <p className="text-sm tracking-wide opacity-80">{text("你的核心直斷已閱讀完畢。", "你的核心直断已阅读完毕。", "You have finished your core reading.")}</p>
      <h3 className="mt-4 font-display text-2xl leading-snug sm:text-3xl">{text("根據你的命盤，此處有一個對你影響較大的節奏轉折。", "根据你的命盘，此处有一个对你影响较大的节奏转折。", "Your chart shows a turning point here that carries real weight for you.")}</h3>
      <p className="mt-5 text-sm opacity-80">{text("完整命書會展開：", "完整命书会展开：", "The full Destiny Book unfolds:")}</p>
      <ul className="mt-2 space-y-1.5 text-base leading-7">
        <li>• {text("這個轉折大概落在什麼時間", "这个转折大概落在什么时间", "roughly when this turning point falls")}</li>
        <li>• {text("可能的表現方式", "可能的表现方式", "how it may show up in your life")}</li>
        <li>• {text("可以怎麼應對", "可以怎么应对", "how you can respond to it")}</li>
      </ul>
      <p className="mt-5 text-sm opacity-80">{text("免費部分到此結束。", "免费部分到此结束。", "The free reading ends here.")}</p>
      <p className="mt-1 text-sm opacity-80" data-unlock-echo>{text("你剛才看到的轉折點，完整內容在這裡。", "你刚才看到的转折点，完整内容在这里。", "The turning point you just saw — its full reading is here.")}</p>
      <div className="mt-6 [&_.zhaowu-purchase-consent]:text-cream [&_.zhaowu-purchase-consent_a]:bg-transparent [&_.zhaowu-purchase-consent_a]:text-cream [&_.zhaowu-purchase-consent_small]:text-cream/70 [&_.zhaowu-data-grade-notice]:border-cream/30">
        <PurchaseConsent locale={locale} checked={consent.checked} needed={consent.needed} onChange={consent.toggle} grade={grade} gradeAck={consent.gradeAck} gradeNeeded={consent.gradeNeeded} onGradeChange={consent.toggleGrade} />
      </div>
      <div className="mt-4 flex flex-col gap-3">
        <button type="button" disabled={busy} onClick={() => void unlock()} data-decision-primary className="min-h-14 w-full rounded-full bg-cinnabar px-8 text-lg font-semibold text-cream transition hover:bg-cinnabar-deep disabled:opacity-50">{busy ? "…" : text("解鎖完整命書", "解锁完整命书", "Unlock the full Destiny Book") + " · " + deepPrice}</button>
        <a href="/sample-report" data-decision-secondary className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-cream/40 px-8 text-base text-cream transition hover:border-cream/80">{text("先看公開示例", "先看公开示例", "Read the public sample first")}</a>
      </div>
      <p className="mt-4 text-center text-xs leading-5 opacity-80">{text("一次付清，永不自動續費。解鎖後可隨時回來查看。", "一次付清，永不自动续费。解锁后可随时回来查看。", "One payment, never auto-renewed. Come back and read it any time after unlocking.")}</p>
      <p className="mt-3 text-center text-sm opacity-80">
        <a href="/history" className="underline underline-offset-4">{text("儲存到我的報告", "保存到我的报告", "Save to my reports")}</a>
        <span aria-hidden="true">　·　</span>
        <button type="button" className="underline underline-offset-4" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>{text("稍後再決定", "稍后再决定", "Decide later")}</button>
      </p>
      {pending ? <p role="status" className="mt-3 text-sm">{text("正在確認付款狀態。如等待較久，請先重新整理本頁，避免重複付款。", "正在确认付款状态。如等待较久，请先刷新本页，避免重复付款。", "Checking payment status. If this takes longer, refresh this page before trying to pay again.")}</p> : null}
      {error ? <p role="alert" className="mt-3 text-sm">{error}</p> : null}
    </div>
    <h3 className="mt-8 font-display text-lg">{text("完整命書", "完整命书", "Full BaZi reading")}</h3>
    <ul className="mt-2 space-y-1 text-sm leading-6" data-free-summary-lines>
      <li>{text("免費看到什麼：基本命盤、四柱、兩段核心試讀、大運起止年份。", "免费看到什么：基本命盘、四柱、两段核心试读、大运起止年份。", "Free includes: your basic chart, the four pillars, two core preview paragraphs, and your major-luck start and end years.")}</li>
      <li>{text(`${deepPrice} 解鎖下方兩個閱讀視圖，以及詳細時運（大運流年）與連續追問。`, `${deepPrice} 解锁下方两个阅读视图，以及详细时运（大运流年）与连续追问。`, `${deepPrice} unlocks both views below, plus detailed timing (major and annual cycles) and follow-up questions.`)}</li>
    </ul>
    <PaywallTeaser locale={locale} freeResults={freeResults} product="bazi" />
    <PaymentNote locale={locale} price={deepPrice} />
    <p className="mt-2 text-xs leading-5 opacity-80">{text("支援信用卡、Apple Pay、Google Pay、支付寶及微信支付（依買家所在地與裝置而定）。", "支持信用卡、Apple Pay、Google Pay、支付宝及微信支付（视买家所在地与设备而定）。", "Pay by card, Apple Pay, Google Pay, Alipay or WeChat Pay (availability depends on your region and device).")}</p>
  </section>;
}
