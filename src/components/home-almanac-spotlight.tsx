import { useMemo } from "react";
import { useDisplayLanguage } from "@/lib/display-language";
import { customerChrome } from "@/lib/customer-chrome";
import { useI18n } from "@/lib/i18n";
import { dayGanzhi, hourPillar, yearMonthPillars, toLunar } from "@/lib/bazi/calendar";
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
const CN_NUM = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
function compactLunarMonth(month: number, locale: "zh-Hant" | "zh-Hans") {
  if (month === 1) return "正";
  if (month === 11) return "冬";
  if (month === 12) return locale === "zh-Hans" ? "腊" : "臘";
  if (month <= 10) return CN_NUM[month];
  return `十${CN_NUM[month - 10]}`;
}
function compactLunarDay(day: number) {
  if (day <= 10) return `初${CN_NUM[day]}`;
  if (day < 20) return `十${CN_NUM[day - 10]}`;
  if (day === 20) return "二十";
  if (day < 30) return `廿${CN_NUM[day - 20]}`;
  return "三十";
}
function lunarLabel(date: Date, locale: Locale) {
  const lunar = toLunar(date.getFullYear(), date.getMonth() + 1, date.getDate());
  if (!lunar) {
    return locale === "en" ? "Lunar date unavailable" : "";
  }
  if (locale === "en") {
    return `${lunar.isLeap ? "Lunar leap" : "Lunar"} month ${lunar.month}, day ${lunar.day}`;
  }
  const leap = lunar.isLeap ? (locale === "zh-Hans" ? "闰" : "閏") : "";
  return `${leap}${compactLunarMonth(lunar.month, locale)}月${compactLunarDay(lunar.day)}`;
}
function jieLabel(name: string, locale: Locale) {
  const en: Record<string, string> = { 立春: "Start of Spring", 驚蟄: "Awakening of Insects", 清明: "Clear and Bright", 立夏: "Start of Summer", 芒種: "Grain in Ear", 小暑: "Minor Heat", 立秋: "Start of Autumn", 白露: "White Dew", 寒露: "Cold Dew", 立冬: "Start of Winter", 大雪: "Major Snow", 小寒: "Minor Cold" };
  if (locale === "en") return en[name] ?? name;
  return locale === "zh-Hans" ? name.replace("驚蟄", "惊蛰") : name;
}
function readConfirmedVisitorContext(): { city?: string; timezone?: string; latitude?: number | null } | null {
  if (typeof window === "undefined") return null;
  try {
    const cached = window.localStorage.getItem("zhaowu:visitor-context:v4");
    if (!cached) return null;
    const row = JSON.parse(cached) as { at?: number; value?: { source?: string; city?: string; timezone?: string; latitude?: number | null } };
    const value = row.value;
    if (typeof row.at !== "number" || Date.now() - row.at >= 30 * 24 * 60 * 60_000) return null;
    if (value?.source !== "browser" && value?.source !== "ip") return null;
    if ((value.city || "").trim().toLowerCase() === "washington") return null;
    return value;
  } catch {
    return null;
  }
}
function seasonLabel(month: number, locale: Locale, latitude: number | null) {
  const south = latitude != null ? latitude < 0 : true;
  const north = month <= 2 || month === 12 ? "winter" : month <= 5 ? "spring" : month <= 8 ? "summer" : "autumn";
  const southern = month <= 2 || month === 12 ? "summer" : month <= 5 ? "autumn" : month <= 8 ? "winter" : "spring";
  const season = south ? southern : north;
  if (locale === "en") return `${south ? "Southern" : "Northern"} Hemisphere · ${season[0].toUpperCase()}${season.slice(1)}`;
  const map: Record<string, string> = { spring: "春季", summer: "夏季", autumn: "秋季", winter: "冬季" };
  return `${south ? "南半球" : "北半球"}${map[season]}`;
}
function defaultSpotlightPlace(locale: Locale, confirmed: { city?: string; timezone?: string } | null) {
  if (confirmed?.city?.trim()) return confirmed.city.trim();
  const tzCity = confirmed?.timezone?.split("/").filter(Boolean).at(-1)?.replaceAll("_", " ").trim();
  if (tzCity) return tzCity;
  return locale === "en" ? "Sydney" : "悉尼";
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

export function HomeAlmanacSpotlight({ onOpenToday }: { onOpenToday?: () => void } = {}) {
  useDisplayLanguage((state) => state.language);
  const { locale } = useI18n();
  const t = customerChrome;
  const now = useMemo(() => new Date(), []);
  const confirmed = useMemo(() => readConfirmedVisitorContext(), []);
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
          locationName={defaultSpotlightPlace(locale, confirmed)}
          weather=""
          season={seasonLabel(now.getMonth() + 1, locale, confirmed?.latitude ?? null)}
          latitude={confirmed?.latitude ?? -33.8688}
          sacred={sacredDay(now, pillars.jieName, locale)}
          pillarsSlot={null}
          locationControl={null}
          accessoryArt={null}
        />
      </div>
      <button
        type="button"
        className="wl-almanac-spot__cta"
        onClick={() => {
          if (onOpenToday) onOpenToday();
          else if (typeof window !== "undefined") window.location.hash = "#today";
        }}
      >
        {t("看我的今日黃曆", "看我的今日黄历", "See my almanac for today")}
      </button>
    </section>
  );
}
