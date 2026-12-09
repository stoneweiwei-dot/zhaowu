import { baziReportViews } from "@/lib/bazi-report-copy";
import type { Locale } from "@/lib/i18n";

function text(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "zh-Hant" ? hant : locale === "zh-Hans" ? hans : en;
}

export function PaymentNote({ locale, price }: { locale: Locale; price: string }) {
  return <p className="mt-2 text-xs leading-5">{text(locale, `單次付費 ${price}，一次性、不續訂`, `单次付费 ${price}，一次性、不续订`, `One-time payment of ${price}. No subscription.`)}</p>;
}

export function PaywallTeaser({ locale, freeResults, product }: { locale: Locale; freeResults: string[]; product?: "bazi" }) {
  const sentences = freeResults.flatMap(result => result.split(/(?<=[。！？])|(?<=[.!?])\s+|\n+/u))
    .map(sentence => sentence.trim()).filter(Boolean).slice(0, 3);
  if (!sentences.length && product !== "bazi") return null;
  const views = product === "bazi" ? Object.values(baziReportViews(locale)) : null;

  // Public sample report headings also supply the blurred, non-personal preview.
  const chapters = text(locale,
    "核心底盤｜性格節奏｜關係互動｜事業與資源｜人生階段｜反覆課題與行動",
    "核心底盘｜性格节奏｜关系互动｜事业与资源｜人生阶段｜反复课题与行动",
    "Structural foundation｜Personal rhythm｜Relationships｜Work and resources｜Life phase｜Recurring pattern and action",
  ).split("｜");
  return <section className="my-4 border-y border-line/60 bg-transparent py-3 text-sm leading-6" data-paywall-teaser>
    {sentences.length ? <>
      <h4 className="font-semibold">{text(locale, "先看看你已經得到的", "先看看你已经得到的", "What your chart already shows")}</h4>
      {sentences.map((sentence, index) => <p key={index}>{sentence}</p>)}
    </> : null}
    <h4 className="mt-3 font-semibold">{text(locale, "完整報告目錄", "完整报告目录", "Full report contents")}</h4>
    <ul className="divide-y divide-line/60">
      {views ? views.map(view => (
        <li key={view.label} className="py-1"><strong className="block">{view.label}</strong>{view.description}</li>
      )) : chapters.map(chapter => <li key={chapter}>{chapter}</li>)}
    </ul>
    <div aria-hidden="true" className="mt-2 select-none overflow-hidden" style={{ maskImage: "linear-gradient(to bottom, black, transparent)" }}>
      <p style={{ filter: "blur(6px)" }}>{chapters.slice(0, 3).join(" · ")}</p>
    </div>
    <a href="/sample-report" className="inline-flex min-h-11 items-center underline underline-offset-4">{text(locale, "看樣本報告 →", "看样本报告 →", "Read the sample report →")}</a>
  </section>;
}
