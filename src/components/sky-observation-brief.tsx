import { useI18n } from "@/lib/i18n";
import { recentSkySnapshot } from "@/lib/daily-sky-date";
import type { DatedObservation } from "@/lib/daily-sky-ephemeris";
import "@/sky-observation-brief.css";

/** A summary of the existing dated observation, not a live ephemeris. */
export function SkyObservationBrief({ today, observation }: { today: string; observation?: DatedObservation }) {
  const { locale } = useI18n();
  const lang = locale === "en" ? "en" : locale === "zh-Hans" ? "zh-Hans" : "zh-Hant";
  const latest = observation && recentSkySnapshot([observation], today);
  const copy = lang === "en"
    ? { title: "Sky observation", today: "Dated observation", stale: "Today's observation is not yet available", none: "Awaiting a new Sydney observation", zone: "Sydney time", more: "View record and sources", disclaimer: "Ephemeris data by Sydney date" }
    : lang === "zh-Hans"
      ? { title: "天象观测摘要", today: "当日观测记录", stale: "今日观测尚未更新", none: "悉尼观测资料待更新", zone: "悉尼时间", more: "查看记录与来源", disclaimer: "按悉尼日期整理的星历资料" }
      : { title: "天象觀測摘要", today: "當日觀測紀錄", stale: "今日觀測尚未更新", none: "悉尼觀測資料待更新", zone: "悉尼時間", more: "查看紀錄與來源", disclaimer: "依悉尼日期整理的星曆資料" };
  const fresh = latest?.date === today;
  return <section className="sky-observation-brief" aria-labelledby="sky-brief-title">
    <div className="sky-observation-brief-heading"><h2 id="sky-brief-title">{copy.title}</h2><span role="status">{latest ? (fresh ? copy.today : copy.stale) : copy.none}</span></div>
    {latest && <><p className="sky-observation-brief-date"><time dateTime={latest.date}>{latest.date}</time> · {copy.zone}</p><p className="sky-observation-brief-moon">{latest.moon[lang]}</p></>}
    <p className="sky-observation-brief-note">{copy.disclaimer}</p>
    {latest && <a href="#sky-observation-record" onClick={() => {
      const record = document.getElementById("sky-observation-record");
      if (record instanceof HTMLDetailsElement) record.open = true;
    }}>{copy.more} <span aria-hidden="true">→</span></a>}
  </section>;
}
