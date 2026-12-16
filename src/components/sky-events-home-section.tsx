import { lazy, Suspense, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { getFeaturedSkyEvent } from "@/lib/sky-events";
import "@/sky-events.css";

const FullSkyDesk = lazy(() => import("@/routes/sky-events").then(mod => ({ default: mod.SkyDesk })));

export function SkyEventsHomeSection() {
  const [open, setOpen] = useState(false);
  const { locale } = useI18n();
  const item = getFeaturedSkyEvent();
  const lang = locale === "en" ? "en" : locale === "zh-Hans" ? "zh-Hans" : "zh-Hant";
  const isSaturn = item.id === "saturn-opposition-2026";
  const glyph = item.id === "saturn-opposition-2026" ? "♄" : item.id === "venus-scorpio-2026" ? "♀" : item.id.startsWith("mars-") ? "♂" : "✦";
  const title = locale === "en" ? "Recent sky events" : locale === "zh-Hans" ? "近日天象" : "近日天象";
  const lead = locale === "en"
    ? "Astronomical facts first; symbolic astrology is shown separately."
    : locale === "zh-Hans"
      ? "先核对天文事实，再把占星象征解释独立呈现。"
      : "先核對天文事實，再把占星象徵解讀獨立呈現。";
  const cta = locale === "en" ? "Open sky-events desk" : locale === "zh-Hans" ? "查看天象专栏" : "查看天象專欄";
  const timeline = item.facts
    .map((fact) => { const [, month, day] = fact.date.split("-"); return `${Number(month)}/${Number(day)}`; })
    .join(" → ");

  return (
    <section id="sky-events" className="sky-events-home" aria-label={title}>
      <header>
        <span className="sky-events-kicker">ASTRONOMY × ASTROLOGY</span>
        <h2>{title}</h2>
        <p>{lead}</p>
      </header>
      <details onToggle={event => setOpen(event.currentTarget.open)}>
        <summary className="sky-events-feature">
          <span className={`sky-events-feature-mark ${isSaturn ? "is-saturn" : ""}`} aria-hidden="true">{glyph}</span>
          <span className="sky-events-feature-copy">
            <span className="sky-events-badges">
              <span className="is-science">{locale === "en" ? "Astronomy verified" : locale === "zh-Hans" ? "天文可验证" : "天文可驗證"}</span>
              <span className="is-symbolic">{locale === "en" ? "Symbolic layer" : locale === "zh-Hans" ? "星象象征层" : "星象象徵層"}</span>
            </span>
            <strong>{item.title[lang]}</strong>
            <small>{item.subtitle[lang]}</small>
            <span className="sky-events-timeline">{timeline}</span>
          </span>
          <span className="sky-events-open">{cta} ›</span>
        </summary>
        {open && <Suspense fallback={<p role="status">{title}…</p>}><FullSkyDesk embedded /></Suspense>}
      </details>
    </section>
  );
}
