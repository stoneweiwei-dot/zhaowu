import { HomeLineIcon } from "./home-line-icon";
import { useDisplayLanguage } from "@/lib/display-language";
import { translateChromeObject } from "@/lib/customer-chrome";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChakraColourIdeas, DailyColorsModule } from "@/components/daily-colors-module";
import { useI18n } from "@/lib/i18n";
import { stemElement } from "@/lib/element-colors";
import { formatSacredDay } from "@/lib/almanac/sacred-days";
import { dayGanzhi, hourPillar, yearMonthPillars, lunarDateLabel, toLunar } from "@/lib/bazi/calendar";
import { toSimplifiedCustomerText } from "@/lib/report/reading-locale";
import { AlmanacInkBoard } from "@/components/almanac-ink-board";
import { buildPersonalPaidProfile } from "@/lib/report/personal-paid-profile";
import { readSharedBirthRecord, SHARED_BIRTH_EVENT, type SharedBirthRecord } from "@/lib/shared-birth";
import type { Element } from "@/lib/bazi/types";

const PILLAR_KEYS = ["year", "month", "day", "hour"] as const;
type Locale = "zh-Hant" | "zh-Hans" | "en";
const ACCESSORY_ART: Record<Element, { src: string; alt: Record<Locale, string> }> = {
  木: { src: "/today/accessories/wood.webp", alt: { "zh-Hant": "青玉、木珠與竹材配飾的宋式插畫", "zh-Hans": "青玉、木珠与竹材配饰的宋式插画", en: "Song-inspired illustration of jade, wood and bamboo accessories" } },
  火: { src: "/today/accessories/fire.webp", alt: { "zh-Hant": "南紅瑪瑙與琥珀配飾的宋式插畫", "zh-Hans": "南红玛瑙与琥珀配饰的宋式插画", en: "Song-inspired illustration of red agate and amber accessories" } },
  土: { src: "/today/accessories/earth.webp", alt: { "zh-Hant": "黃玉、茶晶與陶石配飾的宋式插畫", "zh-Hans": "黄玉、茶晶与陶石配饰的宋式插画", en: "Song-inspired illustration of yellow jade, tea crystal and ceramic-stone accessories" } },
  金: { src: "/today/accessories/metal.webp", alt: { "zh-Hant": "銀飾、白金與月光石配飾的宋式插畫", "zh-Hans": "银饰、白金与月光石配饰的宋式插画", en: "Song-inspired illustration of silver, white gold and moonstone accessories" } },
  水: { src: "/today/accessories/water.webp", alt: { "zh-Hant": "月光石、黑曜石與珍珠配飾的宋式插畫", "zh-Hans": "月光石、黑曜石与珍珠配饰的宋式插画", en: "Song-inspired illustration of moonstone, obsidian and pearl accessories" } },
};

function WardrobeAccessoryArt({ element, locale }: { element: Element; locale: Locale }) {
  const art = ACCESSORY_ART[element];
  return <figure data-wardrobe-accessory-art data-element={element}>
    <img src={art.src} alt={art.alt[locale]} loading="lazy" decoding="async" width={941} height={1672} />
    <figcaption>{locale === "en" ? "Accessory reference" : locale === "zh-Hans" ? "配饰意象参考" : "配飾意象參考"}</figcaption>
  </figure>;
}

type VisitorContext = { source: "browser" | "ip" | "none"; city: string; country: string; latitude: number | null; longitude: number | null; timezone: string; temperature: number | null; weatherCode: number | null };
const NO_VISITOR_LOCATION: VisitorContext = { source: "none", city: "", country: "", latitude: null, longitude: null, timezone: "", temperature: null, weatherCode: null };

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const refresh = () => setNow(new Date()); const timer = window.setInterval(refresh, 30_000); document.addEventListener("visibilitychange", refresh); return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); }; }, []);
  return now;
}
function stableHash(value: string) { let hash = 2166136261; for (let i = 0; i < value.length; i += 1) { hash ^= value.charCodeAt(i); hash = Math.imul(hash, 16777619); } return hash >>> 0; }
function timeLabel(date: Date) { return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`; }
function weekdayLabel(date: Date, locale: Locale) { return locale === "en" ? new Intl.DateTimeFormat("en-AU", { weekday: "long" }).format(date) : ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"][date.getDay()]; }
function lunarLabel(date: Date, locale: Locale) {
  if (locale === "en") { const lunar = toLunar(date.getFullYear(), date.getMonth() + 1, date.getDate()); return lunar ? `Lunar month ${lunar.month}, day ${lunar.day}` : "Lunar date unavailable"; }
  const label = lunarDateLabel(date.getFullYear(), date.getMonth() + 1, date.getDate()); return locale === "zh-Hans" ? label.replace("農曆", "农历").replace("閏", "闰") : label;
}
function jieLabel(name: string, locale: Locale) {
  const en: Record<string, string> = { 立春: "Start of Spring", 驚蟄: "Awakening of Insects", 清明: "Clear and Bright", 立夏: "Start of Summer", 芒種: "Grain in Ear", 小暑: "Minor Heat", 立秋: "Start of Autumn", 白露: "White Dew", 寒露: "Cold Dew", 立冬: "Start of Winter", 大雪: "Major Snow", 小寒: "Minor Cold" };
  if (locale === "en") return en[name] ?? name; return locale === "zh-Hans" ? name.replace("驚蟄", "惊蛰") : name;
}
function weatherLabel(code: number | null, locale: Locale) {
  if (code == null) return locale === "en" ? "Weather loading" : locale === "zh-Hans" ? "天气读取中" : "天氣讀取中";
  const zh = code === 0 ? "晴" : code <= 3 ? "少雲" : code <= 48 ? "霧" : code <= 67 ? "雨" : code <= 77 ? "雪" : code <= 82 ? "陣雨" : "雷雨";
  if (locale !== "en") return locale === "zh-Hans" ? zh.replace("雲", "云") : zh;
  return code === 0 ? "Clear" : code <= 3 ? "Partly cloudy" : code <= 48 ? "Fog" : code <= 67 ? "Rain" : code <= 77 ? "Snow" : code <= 82 ? "Showers" : "Thunderstorms";
}
function seasonLabel(latitude: number | null, month: number, locale: Locale) {
  let tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""; } catch { tz = ""; }
  const tzSouth = /^(Australia\/|Pacific\/(Auckland|Chatham|Fiji|Noumea)|America\/(Sao_Paulo|Argentina|Santiago|Montevideo|Asuncion|La_Paz|Lima)|Africa\/(Johannesburg|Maputo|Harare|Windhoek))/.test(tz);
  if (latitude == null && !tz) return locale === "en" ? "Season pending location" : locale === "zh-Hans" ? "季节待定位" : "季節待定位";
  const south = latitude != null ? latitude < 0 : tzSouth; const north = month <= 2 || month === 12 ? "winter" : month <= 5 ? "spring" : month <= 8 ? "summer" : "autumn"; const southern = month <= 2 || month === 12 ? "summer" : month <= 5 ? "autumn" : month <= 8 ? "winter" : "spring"; const season = south ? southern : north;
  if (locale === "en") return `${south ? "Southern" : "Northern"} Hemisphere · ${season[0].toUpperCase()}${season.slice(1)}`;
  const map: Record<string, string> = { spring: "春季", summer: "夏季", autumn: "秋季", winter: "冬季" }; return `${south ? "南半球" : "北半球"}${map[season]}`;
}
function locationLabel(visitor: VisitorContext | null, locale: Locale) {
  if (visitor && visitor.source !== "none") {
    if (visitor.city.trim() && visitor.city.trim().toLowerCase() !== "washington") return visitor.city.trim();
    const timezoneCity = visitor.timezone.split("/").filter(Boolean).at(-1)?.replaceAll("_", " ").trim();
    if (timezoneCity) return timezoneCity;
    return locale === "en" ? "Located" : "已定位";
  }
  return locale === "en" ? "Location not confirmed" : locale === "zh-Hans" ? "尚未确认位置" : "尚未確認位置";
}
function weatherUnavailable(locale: Locale) {
  return locale === "en" ? "Weather unavailable" : locale === "zh-Hans" ? "天气暂不可用" : "天氣暫不可用";
}
function weatherPendingLocation(locale: Locale) {
  return locale === "en" ? "Weather pending location" : locale === "zh-Hans" ? "天气待定位" : "天氣待定位";
}
function useVisitorContext() {
  const [visitor, setVisitor] = useState<VisitorContext>(NO_VISITOR_LOCATION);
  const [requesting, setRequesting] = useState(false);
  const [locationError, setLocationError] = useState<"denied" | "unavailable" | "timeout" | "unknown" | null>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    const legacyKey = "zhaowu:visitor-context:v3";
    const key = "zhaowu:visitor-context:v4";
    try {
      window.localStorage.removeItem(legacyKey);
      const cached = window.localStorage.getItem(key);
      if (!cached) return;
      const row = JSON.parse(cached) as { at?: number; value?: Partial<VisitorContext> };
      const value = row.value;
      const valid = typeof row.at === "number"
        && Date.now() - row.at < 30 * 24 * 60 * 60_000
        && (value?.source === "browser" || value?.source === "ip")
        && typeof value.latitude === "number"
        && typeof value.longitude === "number"
        && (value.city || "").trim().toLowerCase() !== "washington";
      if (valid) setVisitor({ ...NO_VISITOR_LOCATION, ...value } as VisitorContext);
      else window.localStorage.removeItem(key);
    } catch {
      try { window.localStorage.removeItem(key); } catch { /* optional cache */ }
    }
  }, []);

  async function fetchCoarseLocation() {
    try {
      const response = await fetch("/api/zhaowu-capabilities?mode=visitor-location", { cache: "no-store", signal: AbortSignal.timeout(4_000) });
      if (!response.ok) return;
      const body = await response.json() as {
        ok?: boolean;
        city?: string;
        country?: string;
        latitude?: number | null;
        longitude?: number | null;
        timezone?: string;
      };
      if (!body.ok) return;
      const latitude = typeof body.latitude === "number" ? body.latitude : null;
      const longitude = typeof body.longitude === "number" ? body.longitude : null;
      let temperature: number | null = null;
      let weatherCode: number | null = null;
      if (latitude != null && longitude != null) {
        try {
          const weatherResponse = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto&forecast_days=1`,
            { cache: "no-store", signal: AbortSignal.timeout(5_000) },
          );
          if (weatherResponse.ok) {
            const weather = await weatherResponse.json() as { current?: { temperature_2m?: number; weather_code?: number } };
            temperature = typeof weather.current?.temperature_2m === "number" ? weather.current.temperature_2m : null;
            weatherCode = typeof weather.current?.weather_code === "number" ? weather.current.weather_code : null;
          }
        } catch { /* coarse location still remains usable */ }
      }
      const value: VisitorContext = {
        source: "ip",
        city: String(body.city ?? ""),
        country: String(body.country ?? ""),
        latitude,
        longitude,
        timezone: String(body.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""),
        temperature,
        weatherCode,
      };
      setVisitor(value);
      try { window.localStorage.setItem("zhaowu:visitor-context:v4", JSON.stringify({ at: Date.now(), value })); } catch { /* optional cache */ }
    } catch { /* keep cached location when coarse lookup is unavailable */ }
  }

  async function requestLocation() {
    if (inFlight.current) return;
    inFlight.current = true;
    setRequesting(true);
    setLocationError(null);
    const finish = () => { inFlight.current = false; setRequesting(false); };
    try {
      if (!navigator.geolocation) throw new Error("Geolocation unavailable");
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          timeout: 8_000,
          maximumAge: 5 * 60_000,
          enableHighAccuracy: false,
        });
      });
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;
      const baseValue: VisitorContext = {
        source: "browser",
        city: "",
        country: "",
        latitude,
        longitude,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        temperature: null,
        weatherCode: null,
      };
      setVisitor(baseValue);
      try { window.localStorage.setItem("zhaowu:visitor-context:v4", JSON.stringify({ at: Date.now(), value: baseValue })); } catch { /* optional cache */ }
      let temperature: number | null = null;
      let weatherCode: number | null = null;
      try {
        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto&forecast_days=1`,
          { cache: "no-store", signal: AbortSignal.timeout(5_000) },
        );
        if (!response.ok) throw new Error("Weather unavailable");
        const weather = await response.json() as { current?: { temperature_2m?: number; weather_code?: number } };
        temperature = typeof weather.current?.temperature_2m === "number" ? weather.current.temperature_2m : null;
        weatherCode = typeof weather.current?.weather_code === "number" ? weather.current.weather_code : null;
      } catch { /* location remains confirmed when weather is unavailable */ }

      const value: VisitorContext = { ...baseValue, temperature, weatherCode };
      setVisitor(value);
      try { window.localStorage.setItem("zhaowu:visitor-context:v4", JSON.stringify({ at: Date.now(), value })); } catch { /* optional cache */ }
    } catch (error) {
      void fetchCoarseLocation();
      const code = typeof error === "object" && error && "code" in error ? Number((error as GeolocationPositionError).code) : 0;
      setLocationError(code === 1 ? "denied" : code === 2 ? "unavailable" : code === 3 ? "timeout" : "unknown");
    } finally {
      finish();
    }
  }

  useEffect(() => {
    let cancelled = false;
    let permission: PermissionStatus | null = null;

    const refreshGrantedLocation = async () => {
      if (cancelled) return;
      if (!navigator.geolocation || !navigator.permissions?.query) {
        void fetchCoarseLocation();
        return;
      }
      try {
        permission = permission ?? await navigator.permissions.query({ name: "geolocation" as PermissionName });
        if (!cancelled && permission.state === "granted") void requestLocation();
        else if (!cancelled) void fetchCoarseLocation();
      } catch { /* browsers without Permissions API keep the cached location */ }
    };

    void refreshGrantedLocation();
    const timer = window.setInterval(() => { void refreshGrantedLocation(); }, 15 * 60_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshGrantedLocation();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return { visitor, requestLocation, requesting, locationError };
}

function sacredDay(date: Date, jieName: string, locale: Locale) {
  const lunar = toLunar(date.getFullYear(), date.getMonth() + 1, date.getDate());
  if (!lunar) return jieLabel(jieName, locale);
  const tomorrow = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  const nextLunar = toLunar(tomorrow.getFullYear(), tomorrow.getMonth() + 1, tomorrow.getDate());
  const isLunarMonthEnd = Boolean(nextLunar && nextLunar.day === 1);
  const observance = formatSacredDay(lunar.month, lunar.day, locale, `${date.getMonth() + 1}-${date.getDate()}`, { year:date.getFullYear(), isLeapMonth:lunar.isLeap, isLunarMonthEnd });
  const season = jieLabel(jieName, locale);
  return locale === "en" ? `${observance} · ${season}` : `${observance}｜${locale === "zh-Hans" ? "节令" : "節令"}：${season}`;
}
function dayStyle(stem: string, locale: Locale) {
  const element = stemElement(stem) ?? "水";
  const map: Record<string, { core: string; colors: string; jewellery: string; mask: string }> = {
    木: { core: "木氣主伸展，宜先定方向再輸出；保留節奏，避免散耗。", colors: "青綠・霧藍・玉白", jewellery: "白玉・銀飾・青玉", mask: "溫和執行者" }, 火: { core: "火氣主顯化，宜聚焦一事而明；勿以躁動代替效率。", colors: "朱砂・暖白・煙粉", jewellery: "白金・南紅點綴・白玉", mask: "邊界管理者" }, 土: { core: "土氣主承載，宜整理、收束、完成；避免把別人的重量一併扛走。", colors: "岩白・沙金・暖灰", jewellery: "白玉・茶晶・銀飾", mask: "沉默整理者" }, 金: { core: "金氣主清理與判斷，宜去雜、定稿、立界線；鋒利但不必硬碰。", colors: "銀灰・玉白・霧藍", jewellery: "銀飾・白金・月光石", mask: "冷靜觀察者" }, 水: { core: "水氣主流動與感知，宜觀察、溝通、留白；避免情緒與任務同時堆積。", colors: "墨藍・霧藍・銀白", jewellery: "月光石・銀飾・白玉", mask: "低調溝通者" }
  };
  const value = map[element] ?? map.水;
  if (locale === "en") {
    const english: Record<string, typeof value> = {
      木: { core: "Wood day: set a direction and keep a steady pace.", colors: "Jade green · mist blue · soft white", jewellery: "White jade · silver · green jade", mask: "Gentle doer" },
      火: { core: "Fire day: focus on one visible result without rushing.", colors: "Vermilion · warm white · dusty pink", jewellery: "White gold · red agate · white jade", mask: "Boundary keeper" },
      土: { core: "Earth day: sort, finish and carry only your share.", colors: "Stone white · sand gold · warm grey", jewellery: "White jade · smoky quartz · silver", mask: "Quiet organiser" },
      金: { core: "Metal day: edit, decide and set clear limits.", colors: "Silver grey · jade white · mist blue", jewellery: "Silver · white gold · moonstone", mask: "Clear observer" },
      水: { core: "Water day: observe, talk and leave breathing room.", colors: "Ink blue · mist blue · silver white", jewellery: "Moonstone · silver · white jade", mask: "Quiet communicator" },
    };
    return english[element] ?? english.水;
  }
  if (locale === "zh-Hans") return Object.fromEntries(Object.entries(value).map(([key, text]) => [key, toSimplifiedCustomerText(text)])) as typeof value; return value;
}

type WardrobeColour = { label: string; hex: string };

const WARDROBE_COLOUR_HEX: Record<string, string> = {
  "青綠": "#557e69", "青绿": "#557e69", "Jade green": "#557e69",
  "霧藍": "#9ab4ba", "雾蓝": "#9ab4ba", "Mist blue": "#9ab4ba",
  "玉白": "#e8e4d8", "Jade white": "#e8e4d8", "Soft white": "#eee8dc",
  "朱砂": "#a84237", "Vermilion": "#a84237",
  "暖白": "#eee5d6", "Warm white": "#eee5d6",
  "煙粉": "#cfa8a1", "烟粉": "#cfa8a1", "Dusty pink": "#cfa8a1",
  "岩白": "#e3ddd0", "Stone white": "#e3ddd0",
  "沙金": "#c3a36a", "Sand gold": "#c3a36a",
  "暖灰": "#9f978c", "Warm grey": "#9f978c",
  "銀灰": "#b8bbb9", "银灰": "#b8bbb9", "Silver grey": "#b8bbb9",
  "墨藍": "#314b5c", "墨蓝": "#314b5c", "Ink blue": "#314b5c",
  "銀白": "#d8d8d3", "银白": "#d8d8d3", "Silver white": "#d8d8d3",
};

function wardrobeColourSwatches(labels: string): WardrobeColour[] {
  return labels
    .split(/[・·]/u)
    .map((label) => label.trim())
    .filter(Boolean)
    .map((label) => ({ label, hex: WARDROBE_COLOUR_HEX[label] ?? "#a79d8b" }));
}

function WardrobeSwatches({ items, compact = false, ariaLabel }: { items: WardrobeColour[]; compact?: boolean; ariaLabel: string }) {
  return (
    <div className={`zhaowu-wardrobe-swatches${compact ? " is-compact" : ""}`} role="list" aria-label={ariaLabel}>
      {items.map((item) => (
        <span
          className="zhaowu-wardrobe-swatch"
          role="listitem"
          key={`${item.label}-${item.hex}`}
          style={{ ["--wardrobe-swatch" as string]: item.hex }}
        >
          <i aria-hidden="true" />
          <b>{item.label}</b>
        </span>
      ))}
    </div>
  );
}

const SLIPS = {
  "zh-Hant": [
    ["靜心守中", "先把最重要的一件事守住，雜音自然會退。", "少猜一步，慢半拍確認。今日不求同時解開所有事，只求把真正重要的事做穩。"],
    ["應緣而啟", "有些門不是硬推開的；有回聲的地方，才值得靠近。", "先看清對方、環境或機會是否真有回應，再決定投入多少。沒有回聲，也是一種答案。"],
    ["先定後行", "舟未離岸，先辨水勢；路未走遠，先定方向。", "涉及承諾、金錢或關係時，先確認核心條件。方向清楚之後，速度才有意義。"],
    ["留白養氣", "空白不是停滯，是替下一步保留清明。", "少接一件不必要的事，少回一句情緒裡的話。把判斷力留給必須由你決定的地方。"],
    ["渡口先明", "水急時不爭一槳，先看哪裡真正能渡。", "今日適合先找可行入口，不必硬攻最難的一點。能繞開的消耗，就不要拿意志力去填。"],
    ["收鋒見遠", "鋒芒收一寸，眼前便多一重天地。", "不是退讓，而是把力量從爭辯移回結果。先完成可驗證的一步，再決定是否正面交鋒。"],
    ["枝動知風", "小處已先有訊息，風未至，枝葉先動。", "留意反覆出現的小問題、語氣與延誤。它們不是定論，卻足以提醒你提早調整。"],
    ["微光成路", "不必等萬事俱備；眼前的一點光，已足夠走下一步。", "把今天能完成的最小行動做完。路通常不是先被看見，而是在行動之後逐段顯出。"],
  ],
  "zh-Hans": [
    ["静心守中", "先把最重要的一件事守住，杂音自然会退。", "少猜一步，慢半拍确认。今日不求同时解开所有事，只求把真正重要的事做稳。"],
    ["应缘而启", "有些门不是硬推开的；有回声的地方，才值得靠近。", "先看清对方、环境或机会是否真有回应，再决定投入多少。没有回声，也是一种答案。"],
    ["先定后行", "舟未离岸，先辨水势；路未走远，先定方向。", "涉及承诺、金钱或关系时，先确认核心条件。方向清楚之后，速度才有意义。"],
    ["留白养气", "空白不是停滞，是替下一步保留清明。", "少接一件不必要的事，少回一句情绪里的话。把判断力留给必须由你决定的地方。"],
    ["渡口先明", "水急时不争一桨，先看哪里真正能渡。", "今日适合先找可行入口，不必硬攻最难的一点。能绕开的消耗，就不要拿意志力去填。"],
    ["收锋见远", "锋芒收一寸，眼前便多一重天地。", "不是退让，而是把力量从争辩移回结果。先完成可验证的一步，再决定是否正面交锋。"],
    ["枝动知风", "小处已先有讯息，风未至，枝叶先动。", "留意反复出现的小问题、语气与延误。它们不是定论，却足以提醒你提早调整。"],
    ["微光成路", "不必等万事俱备；眼前的一点光，已足够走下一步。", "把今天能完成的最小行动做完。路通常不是先被看见，而是在行动之后逐段显出。"],
  ],
  en: [
    ["Hold Your Centre", "Protect the one thing that matters most and let the noise recede.", "Guess less and confirm first. You do not need to solve everything today; steady the part that truly matters."],
    ["Open With Response", "Some doors are not forced open. Move closer only where there is a real response.", "Notice whether the person, setting or opportunity is genuinely meeting you before investing more. Silence can also be an answer."],
    ["Set Direction First", "Read the current before leaving shore; choose the direction before gathering speed.", "Confirm the core conditions around commitments, money or relationships. Speed only helps after the direction is clear."],
    ["Leave Some Space", "Space is not stagnation; it protects the clarity needed for what comes next.", "Decline one unnecessary demand and avoid one reply made in emotion. Keep your judgement for decisions only you can make."],
    ["Find the Crossing", "When the water runs fast, do not fight every wave; look for the place that can actually be crossed.", "Find the workable entry point instead of attacking the hardest part. Do not spend willpower on friction you can route around."],
    ["Sheathe the Edge", "Draw the blade back an inch and the wider field comes into view.", "This is not surrender. Move your strength from argument to outcome: finish one verifiable step, then decide whether confrontation is needed."],
    ["Read the Moving Branch", "Small signs arrive first; the branch moves before the wind reaches you.", "Notice repeated snags, changes in tone and small delays. They are not conclusions, but they are enough to justify an early adjustment."],
    ["Walk by the Small Light", "You do not need the whole road revealed; the light in front of you is enough for one more step.", "Complete the smallest useful action available today. The path often appears in sections only after you begin moving."],
  ],
} as const;

export function DailyAlmanacWidget({ embedded = false, onExpand }: { embedded?: boolean; onExpand?: () => void }) {
  const { language } = useDisplayLanguage();
  const { locale } = useI18n(); const now = useNow(); const { visitor, requestLocation, requesting, locationError } = useVisitorContext();
  useEffect(() => {
    if (embedded && window.location.hash === '#spirit-slip') {
      document.getElementById('zhaowu-today-spirit-title')?.scrollIntoView({ block: 'center' });
    }
  }, [embedded]);
  const [slipOpen, setSlipOpen] = useState(false);
  const [birth, setBirth] = useState<SharedBirthRecord | null>(() => readSharedBirthRecord());
  useEffect(() => {
    const syncBirth = () => setBirth(readSharedBirthRecord());
    window.addEventListener(SHARED_BIRTH_EVENT, syncBirth);
    window.addEventListener("storage", syncBirth);
    return () => {
      window.removeEventListener(SHARED_BIRTH_EVENT, syncBirth);
      window.removeEventListener("storage", syncBirth);
    };
  }, []);
  const personal = useMemo(() => birth ? buildPersonalPaidProfile(birth, locale) : null, [birth, locale]);
  const dayKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const pillars = useMemo(() => { const day = dayGanzhi(now.getFullYear(), now.getMonth() + 1, now.getDate()); const ym = yearMonthPillars(now); return { year: ym.year, month: ym.month, day, hour: hourPillar(day, now.getHours()), jieName: ym.jieName }; }, [dayKey, now.getHours(), now.getMinutes()]);
  const values = [pillars.year, pillars.month, pillars.day, pillars.hour]; const tone = dayStyle(pillars.day[0], locale); const toneSwatches = wardrobeColourSwatches(tone.colors); const slipIndex = useMemo(() => stableHash(`${dayKey}|daily-spirit-slip`) % SLIPS[locale].length, [dayKey, locale]); const slip = SLIPS[locale][slipIndex]; const slipSequence = String(slipIndex + 1).padStart(2, "0");
  const accessoryElement = personal?.materialElement ?? stemElement(pillars.day[0]) ?? "水";
  const baseLabels = locale === "en" ? { title: "Today Guide", sub: "Local time · weather · almanac rhythm", almanac: "Daily Almanac", wardrobe: "Daily Dress · Five Elements", spirit: "Daily Spirit Slip", location: "Location & weather", sacred: "Sacred day", pillars: "Stems & branches", core: "Core dynamic", yi: "Good for", ji: "Avoid", relation: "Combine · clash · penalty", good: "Supportive hours", caution: "Caution hours", colors: "Colours", jewellery: "Jewellery", mask: "Persona mask", open: "Open today guide" } : locale === "zh-Hans" ? { title: "今日指引", sub: "当地时间・即时天气・今日气机", almanac: "每日黄历", wardrobe: "每日穿衣｜五行色彩", spirit: "今日灵签｜签文指引", location: "所在地｜天气", sacred: "今日圣日", pillars: "今日干支", core: "核心气机", yi: "宜", ji: "忌", relation: "合冲刑害", good: "吉时", caution: "慎时", colors: "适宜颜色", jewellery: "适宜首饰", mask: "性格面具", open: "查看今日完整指引" } : { title: "今日指引", sub: "當地時間・即時天氣・今日氣機", almanac: "每日黃曆", wardrobe: "每日穿衣｜五行色彩", spirit: "今日靈籤｜籤文指引", location: "所在地｜天氣", sacred: "今日聖日", pillars: "今日干支", core: "核心氣機", yi: "宜", ji: "忌", relation: "合沖刑害", good: "吉時", caution: "慎時", colors: "適宜顏色", jewellery: "適宜首飾", mask: "性格面具", open: "查看今日完整指引" };
  const labels = translateChromeObject(language, baseLabels);
  const personalLabels = locale === "en"
    ? { heroSub: "Your birth chart · local weather · today's rhythm", active: "Personal edition active", birth: "Your birth chart", core: "Your chart structure", cycle: "Current cycle", todayColors: "Today's sky palette", yourColors: "Your working palette", quietColors: "Use lightly", materials: "Jewellery / materials", relations: "Natal relations", persona: "Your natal persona" }
    : locale === "zh-Hans"
      ? { heroSub: "你的生辰・当地天气・今日气机", active: "个人版已启用", birth: "你的命盘", core: "你的命局底盘", cycle: "目前大运", todayColors: "今日天时色", yourColors: "你的主色", quietColors: "少量使用", materials: "首饰／材质", relations: "原局合冲刑害", persona: "你的命局面具" }
      : { heroSub: "你的生辰・當地天氣・今日氣機", active: "個人版已啟用", birth: "你的命盤", core: "你的命局底盤", cycle: "目前大運", todayColors: "今日天時色", yourColors: "你的主色", quietColors: "少量使用", materials: "首飾／材質", relations: "原局合沖刑害", persona: "你的命局面具" };
  const locationName = locationLabel(visitor, locale); const weather = visitor.source !== "none" ? (visitor.weatherCode != null ? `${weatherLabel(visitor.weatherCode, locale)}${visitor.temperature != null ? ` ${Math.round(visitor.temperature)}°C` : ""}` : weatherUnavailable(locale)) : weatherPendingLocation(locale); const season = seasonLabel(visitor.latitude, now.getMonth() + 1, locale);
  const locationSource = visitor.source === "browser" ? (locale === "en" ? "Browser location" : locale === "zh-Hans" ? "浏览器定位" : "瀏覽器定位") : visitor.source === "ip" ? (locale === "en" ? "IP location" : "IP 定位") : null;
  function drawSlip() { setSlipOpen(true); }

  return <>
    <section id="daily-almanac" className="zhaowu-today-guide" data-personalized={personal ? "true" : "false"} aria-label={labels.title}>
      <details className={`zhaowu-daily-details${embedded ? " is-embedded-open" : ""}`} open={embedded || undefined} onToggle={(event) => { if (!embedded && event.currentTarget.open) { if (onExpand) onExpand(); else void requestLocation(); } }}>
        {embedded ? <summary hidden>{labels.title}</summary> : <summary className="zhaowu-today-guide__summary">
          <div className="zhaowu-today-guide__summary-head"><div><p>{labels.title}</p><span>{personal ? personalLabels.heroSub : labels.sub}</span></div><b><HomeLineIcon name="next" /></b></div>
          <div className="zhaowu-today-guide__summary-row"><strong>{now.getFullYear()}.{String(now.getMonth() + 1).padStart(2, "0")}.{String(now.getDate()).padStart(2, "0")}</strong><span>{locationName}{locationSource ? ` · ${locationSource}` : ""} · {weather}</span></div>
          <div className="zhaowu-today-guide__summary-meta"><span>{pillars.day}</span><span>{season}</span>{personal ? <span className="is-personal">{personalLabels.active}</span> : null}<em>{labels.open}</em></div>
        </summary>}

        {(embedded || !onExpand) ? <div className="zhaowu-today-guide__expanded">
          <header className="zhaowu-today-guide__hero"><div><p>{labels.title}</p><span>{personal ? personalLabels.heroSub : labels.sub}</span></div>{personal ? <b className="zhaowu-today-personal-badge">{personalLabels.active}</b> : null}</header>
          <div className="zhaowu-today-guide__overview"><strong>{lunarLabel(now, locale)}</strong><span>{weekdayLabel(now, locale)} · {timeLabel(now)}</span><span>{locationName}{locationSource ? ` · ${locationSource}` : ""} · {weather}</span></div>

          <section className="zhaowu-today-section is-almanac" aria-labelledby="zhaowu-today-almanac-title">
            <header className="zhaowu-today-section__head"><span>1/3</span><div><small>{locale === "en" ? "TIME · CALENDAR" : locale === "zh-Hans" ? "时令・日历" : "時令・日曆"}</small><h2 id="zhaowu-today-almanac-title">{labels.almanac}</h2></div><em>{jieLabel(pillars.jieName, locale)}</em></header>
            <AlmanacInkBoard
              locale={locale}
              now={now}
              pillars={pillars}
              lunar={lunarLabel(now, locale)}
              weekday={weekdayLabel(now, locale)}
              time={timeLabel(now)}
              jie={jieLabel(pillars.jieName, locale)}
              locationName={locationName}
              weather={weather}
              season={season}
              latitude={visitor.latitude}
              sacred={sacredDay(now, pillars.jieName, locale)}
              accessoryArt={<WardrobeAccessoryArt element={stemElement(pillars.day[0]) ?? "水"} locale={locale} />}
              locationControl={<>
                {visitor.source !== "browser" ? (
                  <button
                    type="button"
                    className="zhaowu-today-location-inline"
                    onClick={() => void requestLocation()}
                    disabled={requesting}
                  >
                    {requesting
                      ? (locale === "en" ? "Locating…" : locale === "zh-Hans" ? "正在定位…" : "正在定位…")
                      : (locale === "en" ? "Use current location" : locale === "zh-Hans" ? "使用当前位置" : "使用目前位置")}
                  </button>
                ) : null}
                {locationError ? (
                  <em className="zhaowu-today-location-error">
                    {locationError === "denied"
                      ? (locale === "en" ? "Location permission is off in this browser." : locale === "zh-Hans" ? "浏览器未允许位置权限。" : "瀏覽器未允許位置權限。")
                      : (locale === "en" ? "Could not get the current location. Tap to retry." : locale === "zh-Hans" ? "暂时无法取得当前位置，请重试。" : "暫時無法取得目前位置，請重試。")}
                  </em>
                ) : null}
              </>}
              pillarsSlot={<div className="zhaowu-today-card is-pillars"><span className="zhaowu-contract-label">{locale === "en" ? "Current year, month, day and hour pillars" : locale === "zh-Hans" ? "当下年月日时干支" : "當下年月日時干支"}</span><div className="zhaowu-today-pillars zhaowu-daily-pillars">{values.map((value, index) => <span data-element={stemElement(value[0]) ?? undefined} data-pillar={PILLAR_KEYS[index]} key={`${PILLAR_KEYS[index]}-${value}`}><i>{locale === "en" ? PILLAR_KEYS[index].toUpperCase() : ["年柱", "月柱", "日柱", locale === "zh-Hans" ? "时柱" : "時柱"][index]}</i><b>{value}</b></span>)}</div></div>}
            />
            {personal ? <div className="zhaowu-almanac-board zhaowu-almanac-board--personal">
              {personal ? <>
                <article className="zhaowu-today-card is-personal-birth">
                  <small>{personalLabels.birth}</small>
                  <strong>{personal.birthLine}</strong>
                  <div className="zhaowu-today-personal-pillars">
                    {personal.pillars.map((pillar) => <span key={pillar.key} data-ready={pillar.ready}><i>{pillar.label}</i><b>{pillar.ganZhi}</b></span>)}
                  </div>
                </article>
                <article className="zhaowu-today-card is-personal-core">
                  <small>{personalLabels.core}</small>
                  <strong>{personal.core}</strong>
                  <span>{personalLabels.cycle} · {personal.currentCycle}</span>
                </article>
                <article className="zhaowu-today-card is-personal-relations">
                  <small>{personalLabels.relations}</small>
                  <div className="zhaowu-today-personal-tags">{personal.relations.map((item) => <span key={item}>{item}</span>)}</div>
                </article>
              </> : null}
            </div> : null}
          </section>

          <section className="zhaowu-today-section is-wardrobe" aria-labelledby="zhaowu-today-wardrobe-title">
            <header className="zhaowu-today-section__head"><span>2/3</span><div><small>{locale === "en" ? "COLOUR · ELEMENT" : locale === "zh-Hans" ? "五色・五行" : "五色・五行"}</small><h2 id="zhaowu-today-wardrobe-title">{labels.wardrobe}</h2></div><em>{tone.colors}</em></header>
            <div className="zhaowu-today-guide__wardrobe">
              {personal ? (
                <div className="zhaowu-today-personal-wardrobe" data-personal-daily-wardrobe>
                  <section className="zhaowu-today-personal-palette" data-wardrobe-palette>
                    <small>{personalLabels.yourColors}</small>
                    <WardrobeSwatches
                      items={personal.colorSwatches}
                      ariaLabel={`${personalLabels.yourColors}：${personal.colors.join("、")}`}
                    />
                  </section>
                  <details data-wardrobe-additional>
                    <summary>{locale === "en" ? "More outfit details" : locale === "zh-Hans" ? "更多穿搭参考" : "更多穿搭參考"}<span aria-hidden="true">＋</span></summary>
                    <div className="zhaowu-today-guide__wardrobe-notes is-personal">
                      <section data-wardrobe-note="today-colours">
                        <small>{personalLabels.todayColors}</small>
                        <WardrobeSwatches items={toneSwatches} compact ariaLabel={`${personalLabels.todayColors}：${tone.colors}`} />
                      </section>
                      <section data-wardrobe-note="materials">
                        <small>{personalLabels.materials}</small>
                        <div className="zhaowu-wardrobe-accessory-layout">
                          <div data-wardrobe-materials>{personal.materials.map((item) => <span key={item}>{item}</span>)}</div>
                          <WardrobeAccessoryArt element={accessoryElement} locale={locale} />
                        </div>
                      </section>
                      <section data-wardrobe-note="quiet-colours">
                        <small>{personalLabels.quietColors}</small>
                        {personal.quietColors.length ? (
                          <WardrobeSwatches items={personal.quietColorSwatches} compact ariaLabel={`${personalLabels.quietColors}：${personal.quietColors.join("、")}`} />
                        ) : <strong>—</strong>}
                      </section>
                    </div>
                  </details>
                </div>
              ) : (
                <>
                  <DailyColorsModule variant="embed" date={now} />
                  <details data-wardrobe-additional>
                    <summary>{locale === "en" ? "More outfit details" : locale === "zh-Hans" ? "更多穿搭参考" : "更多穿搭參考"}<span aria-hidden="true">＋</span></summary>
                  <div className="zhaowu-today-guide__wardrobe-notes"><span data-wardrobe-note="today-colours"><small>{labels.colors}</small><WardrobeSwatches items={toneSwatches} compact ariaLabel={`${labels.colors}：${tone.colors}`} /></span><span data-wardrobe-note="jewellery"><small>{labels.jewellery}</small><div className="zhaowu-wardrobe-accessory-layout"><strong>{tone.jewellery}</strong><WardrobeAccessoryArt element={accessoryElement} locale={locale} /></div></span><span><small>{labels.mask}</small><strong>{tone.mask}</strong></span></div>
                  </details>
                </>
              )}
            </div>
          </section>

          <section className="zhaowu-today-section is-spirit" aria-labelledby="zhaowu-today-spirit-title">
            <header className="zhaowu-today-section__head"><span>3/3</span><div><small>{locale === "en" ? "REFLECTION · ACTION" : locale === "zh-Hans" ? "观照・行动" : "觀照・行動"}</small><h2 id="zhaowu-today-spirit-title">{labels.spirit}</h2></div><em>{locale === "en" ? `Slip ${slipSequence}` : locale === "zh-Hans" ? `昭梧签 ${slipSequence}` : `昭梧籤 ${slipSequence}`}</em></header>
            <div className="zhaowu-today-guide__spirit"><div className="zhaowu-today-guide__spirit-paper"><p className="zhaowu-today-guide__spirit-kicker"><img src="/brand-ui/mark-gourd.svg" alt="" width={30} height={30} decoding="async" />{locale === "en" ? `ZHAOWU DAILY SLIP · ${slipSequence}` : locale === "zh-Hans" ? `昭梧今日灵签・${slipSequence}` : `昭梧今日靈籤・${slipSequence}`}</p><h3>{slip[0]}</h3><strong>{slip[1]}</strong><div className="zhaowu-today-guide__spirit-reading"><small>{locale === "en" ? "READING" : locale === "zh-Hans" ? "签意" : "籤意"}</small><span>{slip[2]}</span></div>{personal ? <div className="zhaowu-today-personal-mask"><small>{personalLabels.persona}</small><strong>{personal.persona}</strong></div> : null}<button type="button" onClick={drawSlip}>{locale === "en" ? "Open the full slip" : locale === "zh-Hans" ? "展开完整签文" : "展開完整籤文"}</button></div></div>
          </section>

          <section className="zhaowu-today-chakra-fold" aria-label={locale === "en" ? "Seven colour ideas" : locale === "zh-Hans" ? "七色搭配灵感" : "七色搭配靈感"}>
            <ChakraColourIdeas locale={locale} />
          </section>
          <footer className="zhaowu-today-guide__footer"><span>{locale === "en" ? "Location and weather are fetched in the visitor browser; no private API key is exposed." : locale === "zh-Hans" ? "位置与天气由访客浏览器直接读取，不暴露个人位置／隐私。" : "位置與天氣由訪客瀏覽器直接讀取，不暴露個人位置／隱私。"}</span></footer>
        </div> : null}
      </details>
    </section>
    {embedded ? <div className="zhaowu-today-location-control"><button type="button" onClick={() => void requestLocation()} disabled={requesting} aria-label={locale === "en" ? "Use current location" : locale === "zh-Hans" ? "使用当前位置" : "使用目前位置"} style={{ minHeight: 44, border: 0, borderBottom: "1px solid rgba(49, 94, 80, .35)", padding: "0 4px", color: "var(--zw-jade, #315e50)", background: "transparent", fontSize: 14, fontWeight: 650 }}>{requesting ? (locale === "en" ? "Locating…" : locale === "zh-Hans" ? "正在定位…" : "正在定位…") : (locale === "en" ? "Use current location" : locale === "zh-Hans" ? "使用当前位置" : "使用目前位置")}</button></div> : null}
    {slipOpen && typeof document !== "undefined" ? createPortal(<section className="zhaowu-spirit-slip" role="dialog" aria-modal="true" aria-label={labels.spirit}><img className="zhaowu-spirit-slip-backdrop-art" src="/today/spirit-slip-song-mineral-v1.webp" alt="" decoding="async" /><div className="zhaowu-spirit-slip-wash" aria-hidden /><button type="button" className="zhaowu-spirit-slip-close" onClick={() => setSlipOpen(false)} aria-label={locale === "en" ? "Close" : "收起"}>×</button><div className="zhaowu-spirit-slip-layout"><div className="zhaowu-spirit-slip-content"><p className="zhaowu-spirit-slip-kicker"><img className="zhaowu-spirit-slip-gourd" src="/brand-ui/mark-gourd.svg" alt="" width={28} height={28} decoding="async" />{locale === "en" ? `ZHAOWU DAILY SLIP · ${slipSequence}` : locale === "zh-Hans" ? `昭梧今日灵签・${slipSequence}` : `昭梧今日靈籤・${slipSequence}`}</p><h2>{slip[0]}</h2><div className="zhaowu-spirit-slip-copy"><p><strong>{slip[1]}</strong></p><p><small>{locale === "en" ? "READING" : locale === "zh-Hans" ? "签意" : "籤意"}</small>{slip[2]}</p></div><div className="zhaowu-spirit-slip-rule" aria-hidden /><p className="zhaowu-spirit-slip-basis">{pillars.day} · {lunarLabel(now, locale)} · {timeLabel(now)}</p><p className="zhaowu-spirit-slip-mark">{locale === "en" ? "STONE ORIGINAL" : locale === "zh-Hans" ? "STONE 原创" : "STONE 原創"}</p></div></div></section>, document.body) : null}
  </>;
}
