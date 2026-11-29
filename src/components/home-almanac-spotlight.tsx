import { useMemo } from "react";
import { useDisplayLanguage } from "@/lib/display-language";
import { customerChrome } from "@/lib/customer-chrome";
import { useI18n } from "@/lib/i18n";
import { dayGanzhi, hourPillar, yearMonthPillars, lunarDateLabel, toLunar } from "@/lib/bazi/calendar";
import { formatSacredDay } from "@/lib/almanac/sacred-days";
import { AlmanacInkBoard } from "@/components/almanac-ink-board";

type Locale = "zh-Hant" | "zh-Hans" | "en";

function timeLabel(date: Date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
function weekdayLabel(date: Date, locale: Locale) {
  return locale === "en"
    ? new Intl.DateTimeFormat("en-AU", { weekday: "long" }).format(date)
    : ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"][date.getDay()];
}
function lunarLabel(date: Date, locale: Locale) {
  if (locale === "en") {
    const lunar = toLunar(date.getFullYear(), date.getMonth() + 1, date.getDate());
    return lunar ? `Lunar month ${lunar.month}, day ${lunar.day}` : "Lunar date unavailable";
  }
  const label = lunarDateLabel(date.getFullYear(), date.getMonth() + 1, date.getDate());
  return locale === "zh-Hans" ? label.replace("農曆", "农历").replace("閏", "闰") : label;
}
function jieLabel(name: string, locale: Locale) {
  const en: Record<string, string> = { 立春: "Start of Spring", 驚蟄: "Awakening of Insects", 清明: "Clear and Bright", 立夏: "Start of Summer", 芒種: "Grain in Ear", 小暑: "Minor Heat", 立秋: "Start of Autumn", 白露: "White Dew", 寒露: "Cold Dew", 立冬: "Start of Winter", 大雪: "Major Snow", 小寒: "Minor Cold" };
  if (locale === "en") return en[name] ?? name;
  return locale === "zh-Hans" ? name.replace("驚蟄", "惊蛰") : name;
}
function seasonLabel(month: number, locale: Locale) {
  let tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""; } catch { tz = ""; }
  const south = /^(Australia\/|Pacific\/(Auckland|Chatham|Fiji|Noumea)|America\/(Sao_Paulo|Argentina|Santiago|Montevideo|Asuncion|La_Paz|Lima)|Africa\/(Johannesburg|Maputo|Harare|Windhoek))/.test(tz);
  const north = month <= 2 || month === 12 ? "winter" : month <= 5 ? "spring" : month <= 8 ? "summer" : "autumn";
  const southern = month <= 2 || month === 12 ? "summer" : month <= 5 ? "autumn" : month <= 8 ? "winter" : "spring";
  const season = south ? southern : north;
  if (locale === "en") return `${south ? "Southern" : "Northern"} Hemisphere · ${season[0].toUpperCase()}${season.slice(1)}`;
  const map: Record<string, string> = { spring: "春季", summer: "夏季", autumn: "秋季", winter: "冬季" };
  const label = `${south ? "南半球" : "北半球"}${map[season]}`;
  return locale === "zh-Hans" ? label.replace("半球", "半球") : label;
}
function timezonePlace(locale: Locale) {
  let tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""; } catch { tz = ""; }
  if (tz === "Australia/Sydney") return locale === "en" ? "Sydney" : "悉尼";
  const city = tz.split("/").filter(Boolean).at(-1)?.replaceAll("_", " ").trim();
  return city || (locale === "en" ? "Local calendar" : locale === "zh-Hans" ? "当地日程" : "當地日程");
}
function sacredDay(date: Date, jieName: string, locale: Locale) {
  const lunar = toLunar(date.getFullYear(), date.getMonth() + 1, date.getDate());
  if (!lunar) return jieLabel(jieName, locale);
  const tomorrow = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  const nextLunar = toLunar(tomorrow.getFullYear(), tomorrow.getMonth() + 1, tomorrow.getDate());
  const observance = formatSacredDay(lunar.month, lunar.day, locale, `${date.getMonth() + 1}-${date.getDate()}`, { year: date.getFullYear(), isLeapMonth: lunar.isLeap, isLunarMonthEnd: Boolean(nextLunar && nextLunar.day === 1) });
  const season = jieLabel(jieName, locale);
  return locale === "en" ? `${observance} · ${season}` : `${observance}｜${locale === "zh-Hans" ? "节令" : "節令"}：${season}`;
}

export function HomeAlmanacSpotlight() {
  useDisplayLanguage((state) => state.language);
  const { locale } = useI18n();
  const t = customerChrome;
  const now = useMemo(() => new Date(), []);
  const pillars = useMemo(() => {
    const day = dayGanzhi(now.getFullYear(), now.getMonth() + 1, now.getDate());
    const ym = yearMonthPillars(now);
    return { year: ym.year, month: ym.month, day, hour: hourPillar(day, now.getHours()), jieName: ym.jieName };
  }, [now]);

  return (
    <section id="wl-almanac-spot" className="wl-almanac-spot" aria-labelledby="wl-almanac-spot-title">
      <h2 id="wl-almanac-spot-title" className="wl-almanac-spot__sr">{t("今日黃曆", "今日黄历", "Today's Almanac")}</h2>
      <div className="wl-almanac-spot__preview">
        <AlmanacInkBoard
          compact
          locale={locale}
          now={now}
          pillars={pillars}
          lunar={lunarLabel(now, locale)}
          weekday={weekdayLabel(now, locale)}
          time={timeLabel(now)}
          jie={jieLabel(pillars.jieName, locale)}
          locationName={timezonePlace(locale)}
          weather=""
          season={seasonLabel(now.getMonth() + 1, locale)}
          latitude={null}
          sacred={sacredDay(now, pillars.jieName, locale)}
          pillarsSlot={null}
          locationControl={null}
          accessoryArt={null}
        />
      </div>
      <a href="#today" className="wl-almanac-spot__cta">{t("看我的今日黃曆", "看我的今日黄历", "See my almanac for today")}</a>
    </section>
  );
}
