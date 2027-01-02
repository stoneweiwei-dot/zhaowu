import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChartTable } from "@/components/specialist-chart";
import { readOwnerSession } from "@/lib/auth/owner-api";
import { useI18n } from "@/lib/i18n";
import { loadBrowserAstronomy, type QizhengAstronomyApi } from "@/lib/qizheng/astronomy";
import { pageHead } from "@/lib/route-meta";
import { readSharedBirthRecord, SHARED_BIRTH_EVENT, type SharedBirthRecord } from "@/lib/shared-birth";
import {
  BODY_ORDER,
  computeHumanDesignChart,
  HD_CENTERS,
  HD_MISSING_TIME_REASON_EN,
  HD_MISSING_TIME_REASON_HANS,
  HD_MISSING_TIME_REASON_ZH,
  HD_MODERN_NOTICE_EN,
  HD_MODERN_NOTICE_HANS,
  HD_MODERN_NOTICE_ZH,
} from "@/lib/human-design/engine";
import { buildHumanDesignPaidReading } from "@/lib/human-design/paid-reading";
import {
  AUTHORITY_META,
  BODY_LABEL_EN,
  BODY_LABEL_ZH,
  DEFINITION_META,
  PROFILE_META,
  TYPE_META,
} from "@/lib/human-design/paid-reading-rules";

export const Route = createFileRoute("/human-design")({ head: pageHead, component: HumanDesignPage });

function HumanDesignPage() {
  const { locale } = useI18n();
  const isEn = locale === "en";
  const isHans = locale === "zh-Hans";
  const tx = (tw: string, cn: string, en: string) => (isEn ? en : isHans ? cn : tw);

  const [birth, setBirth] = useState<SharedBirthRecord | null>(() => readSharedBirthRecord());
  const [astro, setAstro] = useState<QizhengAstronomyApi | null>(null);
  const [astroError, setAstroError] = useState(false);
  const [ownerUnlocked, setOwnerUnlocked] = useState(false);

  useEffect(() => {
    const sync = () => setBirth(readSharedBirthRecord());
    window.addEventListener(SHARED_BIRTH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SHARED_BIRTH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    loadBrowserAstronomy()
      .then((api) => { if (alive) setAstro(api); })
      .catch(() => { if (alive) setAstroError(true); });
    readOwnerSession()
      .then((ok) => { if (alive) setOwnerUnlocked(Boolean(ok)); })
      .catch(() => { if (alive) setOwnerUnlocked(false); });
    return () => { alive = false; };
  }, []);

  const result = useMemo(() => {
    if (!birth) return null;
    if (birth.timeUnknown) {
      return computeHumanDesignChart({
        year: birth.year,
        month: birth.month,
        day: birth.day,
        timeUnknown: true,
        timezone: birth.city?.timezone,
      });
    }
    if (!astro) return null;
    return computeHumanDesignChart(
      {
        year: birth.year,
        month: birth.month,
        day: birth.day,
        hour: birth.hour,
        minute: birth.minute,
        timeUnknown: false,
        timezone: birth.city?.timezone,
      },
      { astronomy: astro },
    );
  }, [birth, astro]);

  const paidReading = useMemo(() => {
    if (!result || !result.ready) return null;
    return buildHumanDesignPaidReading(result, locale);
  }, [result, locale]);

  const modernNotice = isEn ? HD_MODERN_NOTICE_EN : isHans ? HD_MODERN_NOTICE_HANS : HD_MODERN_NOTICE_ZH;
  const pageTitle = tx("人類圖報告", "人类图报告", "Human Design report");

  if (!birth) {
    return (
      <main className="mx-auto max-w-3xl pb-6" data-specialist-empty-scope>
        <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
          <p className="text-xs tracking-[0.26em] text-cinnabar">ZHAOWU · HUMAN DESIGN</p>
          <h1 className="mt-2 font-display text-3xl text-ink">{pageTitle}</h1>
          <p className="mt-3 text-sm leading-6 text-ink-mute" data-hd-modern-notice>{modernNotice}</p>
          <p className="mt-4 text-[15px] leading-7 text-ink-soft">
            {tx(
              "還沒有出生年月日時資料。請先回首頁填寫完整出生時間與地點，這裡就會自動計算人類圖。",
              "还没有出生年月日时间资料。请先回首页填写完整出生时间与地点，这里就会自动计算人类图。",
              "No birth date and time are available yet. Enter them on the home page to generate your Human Design chart.",
            )}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/" hash="birth-form" className="inline-flex min-h-12 items-center rounded-full bg-cinnabar px-5 py-3 text-sm text-cream">
              {tx("回首頁填寫", "回首页填写", "Enter birth details")}
            </Link>
            <Link to="/pricing" className="inline-flex min-h-12 items-center rounded-full border border-line bg-paper px-5 py-3 text-sm text-ink">
              {tx("查看完整價目", "查看完整价目", "View report prices")}
            </Link>
          </div>
          <div className="mt-6 border-t border-line pt-5 text-sm leading-7 text-ink-soft">
            <p>{tx("免費盤包含：類型、策略、內在權威、人生角色、定義型態與意識／潛意識兩組十三顆天體閘門表。", "免费盘包含：类型、策略、内在权威、人生角色、定义型态与意识／潜意识两组十三颗天体闸门表。", "Free chart includes: Type, Strategy, Inner Authority, Profile, Definition, and the 13-body Personality/Design gate table.")}</p>
            <p className="mt-2">{tx("完整解讀單次解鎖 A$14.90：九大能量中心逐一解析、已定義通道、人生角色與生活工作建議，不自動續費。", "完整解读单次解锁 A$14.90：九大能量中心逐一解析、已定义通道、人生角色与生活工作建议，不自动续费。", "Full reading (A$14.90 one-time): all 9 centers, defined channels, Profile, and practical life & work guidance.")}</p>
          </div>
        </section>
      </main>
    );
  }

  if (birth.timeUnknown) {
    return (
      <main className="mx-auto max-w-3xl pb-12" data-hd-missing-time>
        <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
          <p className="text-xs tracking-[0.26em] text-cinnabar">ZHAOWU · HUMAN DESIGN</p>
          <h1 className="mt-2 font-display text-3xl text-ink">{pageTitle}</h1>
          <p className="mt-3 text-xs leading-6 text-ink-mute" data-hd-modern-notice>{modernNotice}</p>
          <p className="mt-5 rounded-xl border border-[#b99755]/40 bg-[#fffaf2] p-4 text-[15px] leading-7 text-ink">
            {isEn ? HD_MISSING_TIME_REASON_EN : isHans ? HD_MISSING_TIME_REASON_HANS : HD_MISSING_TIME_REASON_ZH}
          </p>
          <div className="mt-5">
            <Link to="/" hash="birth-form" className="inline-flex min-h-12 items-center rounded-full bg-cinnabar px-5 py-3 text-sm text-cream">
              {tx("補充出生時間", "补充出生时间", "Add birth time")}
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (!result) {
    return (
      <main className="mx-auto max-w-3xl pb-12">
        <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
          <p className="text-xs tracking-[0.26em] text-cinnabar">ZHAOWU · HUMAN DESIGN</p>
          <h1 className="mt-2 font-display text-3xl text-ink">{pageTitle}</h1>
          <p className="mt-4 text-sm leading-7 text-ink-soft">
            {astroError
              ? tx("天文計算模組載入失敗，請重新整理頁面再試。", "天文计算模块加载失败，请刷新页面再试。", "Failed to load the ephemeris module. Please refresh.")
              : tx("正在計算出生時刻與設計時刻天體位置……", "正在计算出生时刻与设计时刻天体位置……", "Calculating birth and design planetary positions…")}
          </p>
        </section>
      </main>
    );
  }

  if (!result.ready) {
    return (
      <main className="mx-auto max-w-3xl pb-12" data-hd-unavailable={result.reasonCode}>
        <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
          <p className="text-xs tracking-[0.26em] text-cinnabar">ZHAOWU · HUMAN DESIGN</p>
          <h1 className="mt-2 font-display text-3xl text-ink">{pageTitle}</h1>
          <p className="mt-3 text-xs leading-6 text-ink-mute" data-hd-modern-notice>{modernNotice}</p>
          <p className="mt-5 rounded-xl border border-[#b99755]/40 bg-[#fffaf2] p-4 text-[15px] leading-7 text-ink">
            {isEn ? result.messageEn : isHans ? result.messageHans : result.messageZh}
          </p>
        </section>
      </main>
    );
  }

  const tMeta = TYPE_META[result.type];
  const aMeta = AUTHORITY_META[result.authority];
  const dMeta = DEFINITION_META[result.definition];
  const pMeta = PROFILE_META[result.profile];
  const definedSet = new Set(result.definedCenters);

  const planetRows = BODY_ORDER.map((body) => {
    const p = result.personality[body];
    const d = result.design[body];
    const label = isEn ? BODY_LABEL_EN[body] : BODY_LABEL_ZH[body];
    return [label, `${p.gate}.${p.line}`, `${d.gate}.${d.line}`];
  });

  return (
    <main
      className="mx-auto max-w-4xl space-y-5 pb-16"
      style={{ fontFamily: 'var(--font-display, "Songti TC", "Songti SC", "STSong", "Noto Serif CJK TC", "Noto Serif SC", serif)' }}
    >
      <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8" data-hd-free-summary>
        <p className="text-xs tracking-[0.26em] text-cinnabar">ZHAOWU · HUMAN DESIGN</p>
        <h1 className="mt-2 font-display text-3xl text-ink sm:text-4xl">{tx(tMeta.zh, tMeta.zh, tMeta.en)}</h1>
        <p className="mt-2 text-xs leading-6 text-ink-mute" data-hd-modern-notice>{modernNotice}</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-paper p-4">
            <p className="text-xs text-ink-mute">{tx("類型", "类型", "Type")}</p>
            <p className="mt-1 font-display text-lg font-semibold text-ink">{isEn ? tMeta.en : tMeta.zh}</p>
          </div>
          <div className="rounded-xl border border-line bg-paper p-4">
            <p className="text-xs text-ink-mute">{tx("策略", "策略", "Strategy")}</p>
            <p className="mt-1 font-display text-lg font-semibold text-ink">{isEn ? tMeta.strategyEn : tMeta.strategyZh}</p>
          </div>
          <div className="rounded-xl border border-line bg-paper p-4">
            <p className="text-xs text-ink-mute">{tx("內在權威", "内在权威", "Inner Authority")}</p>
            <p className="mt-1 font-display text-lg font-semibold text-ink">{isEn ? aMeta.en : aMeta.zh}</p>
          </div>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-paper px-4 py-3 text-sm text-ink-soft">
            <strong className="text-ink">{tx("人生角色：", "人生角色：", "Profile: ")}</strong>
            {pMeta ? (isEn ? pMeta.en : pMeta.zh) : result.profile}
          </div>
          <div className="rounded-xl border border-line bg-paper px-4 py-3 text-sm text-ink-soft">
            <strong className="text-ink">{tx("定義型態：", "定义型态：", "Definition: ")}</strong>
            {isEn ? dMeta.en : dMeta.zh}
          </div>
        </div>
        <p className="mt-4 text-xs leading-6 text-ink-mute">
          {tx("出生時刻（UTC）：", "出生时刻（UTC）：", "Birth UTC: ")}{result.birthUtcIso.replace("T", " ").slice(0, 19)}
          {" · "}
          {tx("設計時刻（太陽減 88°）：", "设计时刻（太阳减 88°）：", "Design UTC (Sun −88°): ")}{result.designUtcIso.replace("T", " ").slice(0, 19)}
        </p>
      </section>

      <section className="seal-border rounded-2xl bg-paper p-5 sm:p-8" data-hd-centers-overview>
        <h2 className="font-display text-xl text-ink">{tx("九大能量中心狀態", "九大能量中心状态", "Nine Energy Centers")}</h2>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {HD_CENTERS.map((c) => {
            const isDef = definedSet.has(c.id);
            return (
              <div
                key={c.id}
                className={
                  isDef
                    ? "rounded-xl border border-[#205b50]/35 bg-[#eef5f2] px-3.5 py-3 text-sm text-[#205b50]"
                    : "rounded-xl border border-line bg-cream px-3.5 py-3 text-sm text-ink-soft"
                }
              >
                <span className="font-medium">{isEn ? c.en : isHans ? c.zhHans : c.zhHant}</span>
                <span className="ml-2 text-xs">{isDef ? tx("已定義", "已定义", "Defined") : tx("開放", "开放", "Open")}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="zw-chart" data-natal-chart="human-design">
        <ChartTable
          title={tx("人類圖 · 兩組十三顆天體閘門與爻", "人类图 · 两组十三颗天体闸门与爻", "Human Design · 13-Body Gate & Line Table")}
          headers={[
            tx("天體", "天体", "Body"),
            tx("意識（出生）", "意识（出生）", "Personality (Birth)"),
            tx("潛意識（設計）", "潜意识（设计）", "Design (−88° Sun)"),
          ]}
          rows={planetRows}
        />
      </section>

      {ownerUnlocked && paidReading ? (
        <section className="space-y-4" data-hd-paid-reading>
          <p className="text-xs tracking-[0.18em] text-cinnabar">
            {tx("站主權限 · 完整報告免費閱讀", "站主权限 · 完整报告免费阅读", "Owner access · Full report")}
          </p>
          {paidReading.sections.map((section) => (
            <article key={section.number} className="rounded-2xl border border-[#b99755]/35 bg-[#fffaf2] p-5 sm:p-7" data-hd-paid-section={section.number}>
              <h3 className="font-display text-xl font-semibold tracking-[0.04em] text-ink">{section.title}</h3>
              <p className="mt-3 text-[15px] leading-7 text-ink-soft">{section.body}</p>
              <p className="mt-3 text-sm leading-7 text-ink-soft"><strong className="text-cinnabar">{tx("核心重點：", "核心重点：", "Key point: ")}</strong>{section.highlight}</p>
              <p className="mt-2 text-sm leading-7 text-ink-soft"><strong className="text-cinnabar">{tx("留意之處：", "留意之处：", "Watch point: ")}</strong>{section.caution}</p>
              <p className="mt-2 text-sm leading-7 text-ink-soft"><strong className="text-cinnabar">{tx("實際建議：", "实际建议：", "Practice: ")}</strong>{section.action}</p>
            </article>
          ))}
        </section>
      ) : (
        <section className="seal-border rounded-2xl bg-[#fffaf2] p-5 sm:p-8" data-hd-paywall>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl text-ink">{tx("人類圖完整解讀", "人类图完整解读", "Full Human Design reading")}</h2>
            <span className="font-display text-lg font-semibold text-cinnabar">A$14.90</span>
          </div>
          <p className="mt-3 text-sm leading-7 text-ink-soft">
            {tx(
              "完整版涵蓋四大章（約 1,400–1,800 字）：九大能量中心逐一解析、已定義通道與能量流向、人生角色與視角交叉，以及依類型與內在權威整理的生活與工作建議。單次解鎖、不自動續費。",
              "完整版涵盖四大章（约 1,400–1,800 字）：九大能量中心逐一解析、已定义通道与能量流向、人生角色与视角交叉，以及依类型与内在权威整理的生活与工作建议。单次解锁、不自动续费。",
              "Includes four sections: all nine centers individually, defined channels, Profile and angle, and practical life & work recommendations. One-time unlock, no subscription.",
            )}
          </p>
          <p className="mt-3 rounded-xl border border-line bg-paper px-4 py-3 text-xs leading-6 text-ink-mute">
            {tx(
              "付款通道尚未啟用；價格（A$14.90）與免費／付費邊界已先固定。",
              "付款通道尚未启用；价格（A$14.90）与免费／付费边界已先固定。",
              "Checkout is not enabled yet. The A$14.90 price and free/paid boundary are already set.",
            )}
          </p>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <p className="max-w-2xl text-xs leading-6 text-ink-mute">
          {tx(
            "人類圖是 1987 年起發展的現代自我觀察工具，不替代醫療、心理治療或專業建議。",
            "人类图是 1987 年起发展的现代自我观察工具，不替代医疗、心理治疗或专业建议。",
            "Human Design is a modern self-reflection tool developed since 1987. It does not replace medical or professional advice.",
          )}
        </p>
        <Link to="/pricing" className="inline-flex min-h-11 items-center rounded-full border border-line bg-paper px-4 py-2 text-sm text-ink-soft">
          {tx("查看完整價目", "查看完整价目", "View prices")}
        </Link>
      </div>
    </main>
  );
}
