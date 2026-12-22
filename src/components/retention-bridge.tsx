import type { Chart } from "@/lib/bazi/types";
import { dayGanzhi } from "@/lib/bazi/calendar";

// 返客＋轉化橋接（2026-12-22 批次，文案 Gemini flash-lite 出、Muse 整合）
// 只用命盤真實數據：現行大運、下一個轉折年、用神。不編造事件、不恐嚇。

type Locale = "zh-Hant" | "zh-Hans" | "en";

function pick(locale: string, tw: string, cn: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? cn : tw;
}

export function TurningPointBridge({ chart, locale }: { chart: Chart; locale: Locale }) {
  const cur = chart.currentDayun;
  const next = chart.dayun.find((d) => cur && d.startYear > cur.startYear) ?? null;
  if (!cur) return null;
  const useful = chart.useful.join(locale === "en" ? ", " : "、");
  return (
    <section
      data-turning-point-bridge
      className="rounded-3xl bg-cream/95 p-6 sm:p-8"
      aria-label={pick(locale, "你的轉折點", "你的转折点", "Your turning point")}
    >
      <p className="text-xs tracking-[0.28em] text-cinnabar">
        {pick(locale, "天機已現 · 樞紐在握", "天机已现 · 枢纽在握", "THE PIVOT POINT")}
      </p>
      <div className="mt-4 space-y-2 text-[15px] leading-7 text-ink">
        <p>
          {pick(locale, "現行大運", "现行大运", "Current luck cycle")}：
          <strong className="font-display">{cur.ganZhi}</strong>
          <span className="text-ink-mute">（{cur.startYear}–{cur.endYear}）</span>
        </p>
        {next ? (
          <p>
            {pick(locale, "下個轉折", "下个转折", "Next shift")}：
            <strong className="font-display">{next.startYear}</strong>
            {pick(locale, ` 年交入 ${next.ganZhi} 大運`, ` 年交入 ${next.ganZhi} 大运`, `, into the ${next.ganZhi} cycle`)}
          </p>
        ) : null}
        {useful ? (
          <p>
            {pick(locale, "行事用神", "行事用神", "Favourable elements")}：
            <strong className="font-display">{useful}</strong>
          </p>
        ) : null}
      </div>
      <p className="mt-4 text-sm leading-7 text-ink-soft">
        {pick(
          locale,
          "你的運勢流轉節點已計算完畢。大運交替處的契機與應對之法，完整解讀才會展開——一次付清，永不自動續費。",
          "你的运势流转节点已计算完毕。大运交替处的契机与应对之法，完整解读才会展开——一次付清，永不自动续费。",
          "Your transition nodes are already calculated. How to meet the shift is set out in the full reading — one payment, never auto-renewed.",
        )}
      </p>
    </section>
  );
}

export function PersonalTodayCard({ chart, locale }: { chart: Chart; locale: Locale }) {
  const cur = chart.currentDayun;
  const next = chart.dayun.find((d) => cur && d.startYear > cur.startYear) ?? null;
  const useful = chart.useful.join(locale === "en" ? ", " : "、");
  const now = new Date();
  const year = now.getFullYear();
  const todayGz = dayGanzhi(year, now.getMonth() + 1, now.getDate());
  return (
    <section
      data-personal-today
      className="rounded-3xl bg-cream/95 p-6 sm:p-8"
      aria-label={pick(locale, "專屬你的今日指引", "专属你的今日指引", "Your guidance today")}
    >
      <p className="text-xs tracking-[0.28em] text-cinnabar">
        {pick(locale, "日行一隅 · 專屬指引", "日行一隅 · 专属指引", "DAILY RESONANCE")}
      </p>
      <p className="mt-4 font-display text-lg leading-8 text-ink">
        {pick(
          locale,
          `${chart.dayMaster}日主，行${cur ? cur.ganZhi : ""}大運中。今日${todayGz}日，宜順應${useful}之氣行事，忌逆勢硬推。`,
          `${chart.dayMaster}日主，行${cur ? cur.ganZhi : ""}大运中。今日${todayGz}日，宜顺应${useful}之气行事，忌逆势硬推。`,
          `${chart.dayMaster} day master, in the ${cur ? cur.ganZhi : ""} cycle. Today is a ${todayGz} day — move with ${useful} energy; do not force against the current.`,
        )}
      </p>
      <ul className="mt-5 space-y-3 text-sm leading-7 text-ink-soft">
        <li>
          <strong className="text-ink">{pick(locale, "本週重點", "本周重点", "This week")}</strong>
          {pick(
            locale,
            `：以用神${useful}為先安排要事，重要決定放在氣順的日子。`,
            `：以用神${useful}为先安排要事，重要决定放在气顺的日子。`,
            `: schedule what matters around ${useful}; keep big decisions for smoother days.`,
          )}
        </li>
        <li>
          <strong className="text-ink">{pick(locale, "本月提醒", "本月提醒", "This month")}</strong>
          {pick(
            locale,
            `：${year} 流年${chart.currentYear}，與${cur ? cur.ganZhi : ""}大運同看；${next ? `下個大運轉折在 ${next.startYear} 年，提前佈局不慌。` : "守住節奏，不必搶跑。"}`,
            `：${year} 流年${chart.currentYear}，与${cur ? cur.ganZhi : ""}大运同看；${next ? `下个大运转折在 ${next.startYear} 年，提前布局不慌。` : "守住节奏，不必抢跑。"}`,
            `: ${year} is ${chart.currentYear}, read with your ${cur ? cur.ganZhi : ""} cycle${next ? `; the next shift lands in ${next.startYear} — prepare early, no rush.` : "."}`,
          )}
        </li>
      </ul>
      <p className="mt-4 text-xs leading-6 text-ink-mute">
        {pick(
          locale,
          "明天再來，今日指引會隨日干支更新。",
          "明天再来，今日指引会随日干支更新。",
          "Come back tomorrow — this guidance updates with each day's stem and branch.",
        )}
      </p>
    </section>
  );
}
