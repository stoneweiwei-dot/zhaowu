import { useDisplayLanguage } from "@/lib/display-language";
import { customerChrome } from "@/lib/customer-chrome";
import { useI18n } from "@/lib/i18n";
import { sydneyDate } from "@/lib/daily-sky-date";
import { dayGanzhi } from "@/lib/bazi/calendar";
import { seasonalState } from "@/lib/seasonal-skins";
import { almanacYiJiPreview } from "@/components/almanac-ink-board";

export function HomeAlmanacSpotlight() {
  useDisplayLanguage((state) => state.language);
  const { locale } = useI18n();
  const t = customerChrome;
  const iso = sydneyDate(new Date());
  const [year, month, day] = iso.split("-").map(Number);
  const ganZhi = dayGanzhi(year, month, day);
  const { yi, ji } = almanacYiJiPreview(ganZhi[0], locale, 3);
  const term = seasonalState().term;
  const termName = locale === "en" ? term.en : locale === "zh-Hans" ? term.hans : term.zh;
  const dateLabel = locale === "en"
    ? new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date())
    : `${year}年${month}月${day}日`;

  return (
    <section id="wl-almanac-spot" className="wl-almanac-spot" aria-labelledby="wl-almanac-spot-title">
      <header>
        <p className="wl-almanac-spot__kicker">{t("今日黃曆", "今日黄历", "Today's Almanac")}</p>
        <h2 id="wl-almanac-spot-title">{dateLabel}<span>{termName}</span></h2>
        <p className="wl-almanac-spot__place">{t("悉尼日程", "悉尼日程", "Sydney calendar")}</p>
      </header>
      <div className="wl-almanac-spot__yi-ji">
        <p><b>{t("宜", "宜", "Good for")}</b><span>{yi.join(" · ")}</span></p>
        <p><b>{t("忌", "忌", "Avoid")}</b><span>{ji.join(" · ")}</span></p>
      </div>
      <p className="wl-almanac-spot__pitch">{t(
        "依你所在的南半球位置與五行喜用，為你個人化今日指引。",
        "依你所在的南半球位置与五行喜用，为你个人化今日指引。",
        "Personalised to your southern-hemisphere location and the five-element colours that favour you.",
      )}</p>
      <a href="#today" className="wl-almanac-spot__cta">{t("看我的今日黃曆", "看我的今日黄历", "See my almanac for today")}</a>
    </section>
  );
}
