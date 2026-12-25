import { useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { PurchaseConsent, usePurchaseConsent } from "@/components/purchase-consent";
import { QUIZ_RESULT_PRICE_LABEL, resolveQuizResultAccess, startQuizResultCheckout } from "@/lib/report-access";
import { trackConversion } from "@/lib/observability/conversion-telemetry";

const COPY = {
  "zh-Hant": {
    kicker: "完整深度解析",
    title: "解鎖完整結果",
    body: "基本結果免費看。一次解鎖全部測驗的深度解析：盲點、練習與下一步建議。",
    button: `一次解鎖全部測驗 · ${QUIZ_RESULT_PRICE_LABEL}`,
    checking: "正在確認解鎖狀態…",
    pending: "付款確認中，稍等片刻再刷新這一頁。",
    notReady: "付費解鎖即將開通，現在不會收費。基本結果照常免費。",
    failed: "暫時無法前往付款，請稍後再試。沒有扣款。",
    revoked: "這筆付款已退款，深度解析已重新鎖上。",
  },
  "zh-Hans": {
    kicker: "完整深度解析",
    title: "解锁完整结果",
    body: "基本结果免费看。一次解锁全部测验的深度解析：盲点、练习与下一步建议。",
    button: `一次解锁全部测验 · ${QUIZ_RESULT_PRICE_LABEL}`,
    checking: "正在确认解锁状态…",
    pending: "付款确认中，稍等片刻再刷新这一页。",
    notReady: "付费解锁即将开通，现在不会收费。基本结果照常免费。",
    failed: "暂时无法前往付款，请稍后再试。没有扣款。",
    revoked: "这笔付款已退款，深度解析已重新锁上。",
  },
  en: {
    kicker: "FULL IN-DEPTH RESULT",
    title: "Unlock the full result",
    body: "The basic result is free. One unlock opens the in-depth reading for every quiz: blind spots, practice and next steps.",
    button: `Unlock every quiz · ${QUIZ_RESULT_PRICE_LABEL}`,
    checking: "Checking unlock status…",
    pending: "Payment is being confirmed. Wait a moment, then refresh this page.",
    notReady: "Paid unlock is opening soon and nothing is charged now. The basic result stays free.",
    failed: "Checkout could not start. Please try again later. Nothing was charged.",
    revoked: "That payment was refunded, so the in-depth result is locked again.",
  },
} as const;

/**
 * Deep quiz content behind the single A$14.90 quiz-result unlock.
 * Children render only after a server-verified entitlement (or owner session);
 * locked visitors never receive the deep section in the DOM.
 */
export function QuizPaywall({ quizId, children }: { quizId: string; children: ReactNode }) {
  const { locale } = useI18n();
  const copy = COPY[locale];
  const consent = usePurchaseConsent();
  const [state, setState] = useState<"checking" | "paid" | "locked" | "pending" | "revoked">("checking");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const viewed = useRef(false);

  useEffect(() => {
    let alive = true;
    void resolveQuizResultAccess()
      .then((access) => {
        if (!alive) return;
        setState(access.paid ? "paid" : access.revoked ? "revoked" : access.pending ? "pending" : "locked");
      })
      .catch(() => {
        if (alive) setState("locked");
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (state === "locked" && !viewed.current) {
      viewed.current = true;
      trackConversion("quiz_paywall_viewed", { quiz_id: quizId, locale });
    }
  }, [state, quizId, locale]);

  if (state === "paid") return <>{children}</>;

  async function checkout() {
    if (busy || !consent.require()) return;
    setBusy(true);
    setMessage("");
    try {
      await startQuizResultCheckout(quizId);
    } catch (error) {
      setMessage(error instanceof Error && error.message === "QUIZ_PAYMENT_NOT_READY" ? copy.notReady : copy.failed);
      setBusy(false);
    }
  }

  return (
    <article className="seal-border rounded-2xl bg-cream/95 p-5 sm:p-8" data-quiz-paywall={quizId}>
      <p className="text-xs tracking-[0.24em] text-cinnabar">{copy.kicker}</p>
      <h3 className="mt-2 font-display text-2xl text-ink">{copy.title}</h3>
      <p className="mt-3 text-sm leading-7 text-ink-soft">{copy.body}</p>
      {state === "checking" ? <p className="mt-4 text-sm text-ink-mute">{copy.checking}</p> : null}
      {state === "pending" ? <p className="mt-4 text-sm text-ink-soft" role="status">{copy.pending}</p> : null}
      {state === "revoked" ? <p className="mt-4 text-sm text-cinnabar" role="status">{copy.revoked}</p> : null}
      <div className="mt-5 grid gap-4">
        <PurchaseConsent locale={locale} checked={consent.checked} needed={consent.needed} onChange={consent.toggle} />
        <button
          type="button"
          disabled={busy || state === "checking"}
          onClick={() => void checkout()}
          className="min-h-12 rounded-full bg-cinnabar px-5 py-3 text-sm font-semibold text-cream disabled:cursor-not-allowed disabled:opacity-50"
        >
          {copy.button}
        </button>
        {message ? <p className="text-sm leading-6 text-cinnabar" role="alert">{message}</p> : null}
      </div>
    </article>
  );
}
