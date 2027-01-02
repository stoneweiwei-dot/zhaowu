import { ChartTable, SpecialistChart } from "@/components/specialist-chart";
import { ReportAccessGate } from "@/components/report-access-gate";
import { oncePerSession, trackConversion } from "@/lib/observability/conversion-telemetry";
import { useEffect, useMemo, useState } from "react";
import { D60ReliabilityGate } from "@/components/d60-reliability-gate";
import { WesternDepthSection } from "@/components/western-depth-section";
import type { HouseSystem } from "@/lib/astrology/engine";
import { specialistHeadline, type HeadlineSystem } from "@/lib/specialist-headline";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useI18n } from "@/lib/i18n";
import {
  formatSharedBirthRecord,
  readSharedBirthRecord,
  sharedBirthFromUnknown,
  writeSharedBirthRecord,
  type SharedBirthRecord,
} from "@/lib/shared-birth";
import { getSyncAstronomy, loadBrowserAstronomy, type QizhengAstronomyApi } from "@/lib/qizheng/astronomy";
import {
  buildIndianReading,
  buildPalmReading,
  buildQizhengReading,
  buildWesternReading,
  buildZiweiReading,
  type SpecialistId,
  type SpecialistReading,
} from "@/lib/specialist-reading";
import "@/specialist-system.css";
import { Link } from "@tanstack/react-router";

const D60_BIRTH_EVENT = "zhaowu:d60-birth";

const PAGE = {
  indian: {
    "zh-Hant": { title: "印度古法占星", hint: "古典印度占星的獨立旁證。D60 對出生分鐘非常敏感。" },
    "zh-Hans": { title: "印度古法占星", hint: "古典印度占星的独立旁证。D60 对出生分钟非常敏感。" },
    en: { title: "Classical Indian astrology", hint: "An independent classical Indian reading. D60 is highly sensitive to the birth minute." },
  },
  western: {
    "zh-Hant": { title: "西洋占星", hint: "七曜古典判讀＋現代十大行星落宮統計：區分天文資料、時間精度與人生主題的文化詮釋。" },
    "zh-Hans": { title: "西洋占星", hint: "七曜古典判读＋现代十大行星落宫统计：区分天文数据、时间精度与人生主题的文化诠释。" },
    en: { title: "Western astrology", hint: "Classical seven-planet reading plus a modern ten-planet house census, with explicit birth-time reliability and independent symbolic interpretation." },
  },
  ziwei: {
    "zh-Hant": { title: "紫微斗數", hint: "以宮位與時限作獨立旁證，重點看性格、關係、事業、財務與階段主軸。" },
    "zh-Hans": { title: "紫微斗数", hint: "以宫位与时限作独立旁证，重点看性格、关系、事业、财务与阶段主轴。" },
    en: { title: "Zi Wei Dou Shu", hint: "An independent palace-and-timing view of character, relationships, work, money and life phases." },
  },
  qizheng: {
    "zh-Hant": { title: "七政四餘", hint: "從七曜運行看性情、節奏、壓力反應與天時變化。" },
    "zh-Hans": { title: "七政四余", hint: "从七曜运行看性情、节奏、压力反应与天时变化。" },
    en: { title: "Seven Luminaries", hint: "A separate reading of temperament, rhythm, pressure response and timing." },
  },
  past: {
    "zh-Hant": { title: "前世今生", hint: "以文化象意看反覆出現的習性與課題，只作獨立旁證。" },
    "zh-Hans": { title: "前世今生", hint: "以文化象意看反复出现的习性与课题，只作独立旁证。" },
    en: { title: "Past & Present", hint: "Cultural symbolism for recurring habits and themes, kept as an independent supporting layer." },
  },
  dharma: {
    "zh-Hant": { title: "達摩一掌經", hint: "看四世象意，以及被重複加強、留到今生的習慣。" },
    "zh-Hans": { title: "达摩一掌经", hint: "看四世象意，以及被重复加强、留到今生的习惯。" },
    en: { title: "Dharma One-Palm Classic", hint: "Four-life symbolism and repeated habits carried into this life." },
  },
} as const;

const COPY = {
  "zh-Hant": {
    ready: "本卷使用的生辰",
    auto: "分析已依同一份生辰自動完成",
    missing: "尚未找到生辰資料。回首頁填寫一次，六份命理專卷即可共用。",
    edit: "回首頁修改生辰",
    add: "回首頁填寫生辰",
    back: "返回六種專卷",
    overview: "本卷總覽",
    basicFree: "基本盤免費公開；盤後解讀按次付費。",
  },
  "zh-Hans": {
    ready: "本卷使用的生辰",
    auto: "分析已依同一份生辰自动完成",
    missing: "尚未找到生辰资料。回首页填写一次，六份命理专卷即可共用。",
    edit: "回首页修改生辰",
    add: "回首页填写生辰",
    back: "返回六种专卷",
    overview: "本卷总览",
    basicFree: "基本盘免费公开；盘后解读按次付费。",
  },
  en: {
    ready: "Birth record for this volume",
    auto: "This reading was generated from the same saved birth record",
    missing: "No birth record yet. Add it once on the homepage and all six specialist readings can reuse it.",
    edit: "Edit birth record",
    add: "Add birth record",
    back: "Back to six readings",
    overview: "Reading overview",
    basicFree: "The basic chart is free. Interpretation after the chart is paid per reading.",
    scopeTitle: "What this volume covers",
    scopeFree: "Free basic chart: deterministic positions calculated directly from your birth date, time and place.",
    scopePaid: "Optional full reading: one-time unlock with no automatic renewal; keeps calculation rules separate from symbolic interpretation.",
  },
} as const;

const COPY_SCOPE = {
  "zh-Hant": {
    scopeTitle: "本卷包含內容",
    scopeFree: "免費基本盤：依你的出生日期、時間與地點直接排盤，不需重複填寫資料。",
    scopePaid: "完整解讀：單次付費解鎖，不自動續費；計算依據與象徵詮釋分別標註。",
  },
  "zh-Hans": {
    scopeTitle: "本卷包含内容",
    scopeFree: "免费基本盘：依你的出生日期、时间与地点直接排盘，不需重复填写资料。",
    scopePaid: "完整解读：单次付费解锁，不自动续费；计算依据与象征诠释分别标注。",
  },
  en: {
    scopeTitle: "What this volume covers",
    scopeFree: "Free basic chart: calculated directly from your birth date, time and place with no re-entry needed.",
    scopePaid: "Full reading: optional one-time unlock with no subscription; calculation rules stay separate from symbolic interpretation.",
  },
} as const;

function buildReading(
  id: SpecialistId,
  birth: SharedBirthRecord,
  locale: "zh-Hant" | "zh-Hans" | "en",
  qizhengAstro?: QizhengAstronomyApi | null,
): SpecialistReading {
  if (id === "western") return buildWesternReading(birth, locale);
  if (id === "ziwei") return buildZiweiReading(birth, locale);
  if (id === "qizheng") return buildQizhengReading(birth, locale, qizhengAstro);
  if (id === "indian") return buildIndianReading(birth, locale);
  return buildPalmReading(birth, locale);
}

export function SpecialistSystemPage({ id }: { id: SpecialistId }) {
  const { locale } = useI18n();
  const copy = COPY[locale];
  const page = PAGE[id][locale];
  const { user } = useCurrentUserState();
  const [birth, setBirth] = useState<SharedBirthRecord | null>(() => readSharedBirthRecord());
  const [westernHouseSystem, setWesternHouseSystem] = useState<HouseSystem>("placidus");
  const [qizhengAstro, setQizhengAstro] = useState<QizhengAstronomyApi | null>(() => (id === "qizheng" ? getSyncAstronomy() : null));
  const [qizhengAstroError, setQizhengAstroError] = useState(false);
  const [qizhengRetryKey, setQizhengRetryKey] = useState(0);

  useEffect(() => {
    if (id !== "qizheng" || qizhengAstro) return;
    let cancelled = false;
    setQizhengAstroError(false);
    loadBrowserAstronomy()
      .then((api) => {
        if (!cancelled) {
          setQizhengAstroError(false);
          setQizhengAstro(api);
        }
      })
      .catch(() => {
        if (!cancelled) setQizhengAstroError(true);
      });
    return () => { cancelled = true; };
  }, [id, qizhengAstro, qizhengRetryKey]);

  const waitingForQizhengAstro = id === "qizheng" && Boolean(birth) && !birth?.timeUnknown && !qizhengAstro;

  useEffect(() => {
    const server = sharedBirthFromUnknown(user?.birthData);
    const next = server ?? readSharedBirthRecord();
    setBirth(next);
    if (server) writeSharedBirthRecord(server);
  }, [user?.id, user?.birthData]);

  const reading = useMemo(
    () => (birth && !waitingForQizhengAstro ? buildReading(id, birth, locale, qizhengAstro) : null),
    [birth, id, locale, qizhengAstro, waitingForQizhengAstro],
  );
  const headlineSystem: HeadlineSystem = id === "past" || id === "dharma" ? "palm" : id;
  useEffect(() => {
    if (reading?.chart && oncePerSession(`chart-completed:${headlineSystem}`)) {
      trackConversion("chart_completed", { system: headlineSystem });
    }
  }, [reading, headlineSystem]);
  const headline = useMemo(() => specialistHeadline(headlineSystem, reading, locale), [headlineSystem, reading, locale]);
  // D60 only runs for a documented minute-level birth time and place.
  const d60Birth = birth && !birth.timeUnknown && birth.city
    ? { year: birth.year, month: birth.month, day: birth.day, hour: birth.hour, minute: birth.minute, city: birth.city }
    : null;

  useEffect(() => {
    if (!birth || (id !== "indian" && id !== "past" && id !== "dharma")) return;
    const detail = !birth.timeUnknown && birth.city
      ? { year: birth.year, month: birth.month, day: birth.day, hour: birth.hour, minute: birth.minute, city: birth.city }
      : null;
    window.dispatchEvent(new CustomEvent(D60_BIRTH_EVENT, { detail }));
  }, [birth, id]);

  return (
    <main className="zhaowu-specialist-page" data-specialist-report={id}>
      <section className="zhaowu-specialist-sheet" aria-labelledby="specialist-title">
        <header className="zhaowu-specialist-hero">
          <p className="zhaowu-specialist-kicker">{locale === "en" ? "INDEPENDENT READING" : locale === "zh-Hans" ? "独立分析" : "獨立分析"}</p>
          <h1 id="specialist-title">{page.title}</h1>
          <p className="lead">{page.hint}</p>
        </header>

        {birth ? (
          <div className="zhaowu-specialist-birth">
            <span>{copy.ready}</span>
            <strong>{formatSharedBirthRecord(birth, locale)}</strong>
            {id !== "indian" ? <small>{copy.auto}</small> : null}
          </div>
        ) : <p className="zhaowu-specialist-warning">{copy.missing}</p>}

        {waitingForQizhengAstro ? (
          <section className="zhaowu-specialist-warning" data-qizheng-ephemeris-state={qizhengAstroError ? "error" : "loading"} role="status">
            <p>
              {qizhengAstroError
                ? (locale === "en"
                  ? "Astronomical data could not be loaded right now. Please check your connection and try again."
                  : locale === "zh-Hans"
                    ? "星历资料暂时无法载入，请检查网路连线后重试。"
                    : "星曆資料暫時無法載入，請檢查網路連線後重試。")
                : (locale === "en"
                  ? "Loading astronomical data for your chart…"
                  : locale === "zh-Hans"
                    ? "正在载入星历资料，完成后即显示排盘与完整解读……"
                    : "正在載入星曆資料，完成後即顯示排盤與完整解讀……")}
            </p>
            {qizhengAstroError ? (
              <button
                type="button"
                className="is-secondary"
                onClick={() => {
                  setQizhengAstroError(false);
                  setQizhengRetryKey((k) => k + 1);
                }}
              >
                {locale === "en" ? "Retry" : locale === "zh-Hans" ? "重新载入" : "重新載入"}
              </button>
            ) : null}
          </section>
        ) : null}

        {reading?.warning ? <p className="zhaowu-specialist-warning">{reading.warning}</p> : null}

        <div className="zhaowu-specialist-actions">
          <Link to="/" hash="bazi" className="is-secondary">{birth ? copy.edit : copy.add}</Link>
          <Link to="/" hash="analysis-reports" className="is-secondary">{copy.back}</Link>
        </div>

        {!birth ? (
          <section className="zhaowu-specialist-empty-scope" data-specialist-empty-scope aria-labelledby="specialist-scope-title">
            <h2 id="specialist-scope-title">{COPY_SCOPE[locale].scopeTitle}</h2>
            <p>{COPY_SCOPE[locale].scopeFree}</p>
            <p>{COPY_SCOPE[locale].scopePaid}</p>
          </section>
        ) : null}

        {reading?.chart ? <SpecialistChart chart={reading.chart} locale={locale} /> : null}
        {reading?.chart ? <p className="zhaowu-specialist-free-note">{copy.basicFree}</p> : null}
        {id === "western" && birth ? <WesternDepthSection birth={birth} locale={locale} mode="free" houseSystem={westernHouseSystem} onHouseSystemChange={setWesternHouseSystem} /> : null}

        {reading ? (
          <ReportAccessGate
            system={id === "past" || id === "dharma" ? "palm" : id}
            locale={locale}
            birth={birth}
            preview={headline}
            poeticContext={headline && reading.lead && reading.sections.length ? {
              conclusion: `${headline}。${reading.lead}`,
              action: reading.sections.at(-1)?.body || "",
            } : undefined}
            quick={<div data-reading-prose className="zhaowu-specialist-sections">
              {reading.lead ? <article className="zhaowu-specialist-overview"><h2>{copy.overview}</h2><p>{reading.lead}</p></article> : null}
              {reading.sections.slice(0, 2).map((section) => <ReadingSection key={`${section.title}-quick`} section={section} />)}
              {id === "indian" ? <div className="mt-6"><D60ReliabilityGate depth="quick" reportBirth={d60Birth} /></div> : null}
            </div>}
            full={<div data-reading-prose className="zhaowu-specialist-sections">
              {((id === "ziwei" || id === "qizheng") && reading.paidOverview ? reading.paidOverview : reading.lead) ? (
                <article className="zhaowu-specialist-overview">
                  <h2>{copy.overview}</h2>
                  <p>{(id === "ziwei" || id === "qizheng") && reading.paidOverview ? reading.paidOverview : reading.lead}</p>
                </article>
              ) : null}
              {((id === "ziwei" || id === "qizheng") && reading.paidSections ? reading.paidSections : reading.sections).map((section) => (
                <ReadingSection key={`${section.title}-${section.body.slice(0, 24)}`} section={section} />
              ))}
              {id === "indian" ? <div className="mt-6"><D60ReliabilityGate reportBirth={birth && !birth.timeUnknown && birth.city ? { year: birth.year, month: birth.month, day: birth.day, hour: birth.hour, minute: birth.minute, city: birth.city } : null} /></div> : null}
              {id === "western" && birth ? <WesternDepthSection birth={birth} locale={locale} mode="paid" houseSystem={westernHouseSystem} onHouseSystemChange={setWesternHouseSystem} /> : null}
            </div>}
          />
        ) : null}
      </section>
    </main>
  );
}

function ReadingSection({ section }: { section: SpecialistReading["sections"][number] }) {
  return (
    <article data-summary-table={section.table ? "true" : undefined} data-summary-description={section.layout === "description" ? "true" : undefined}>
      {section.table ? <ChartTable title={section.title} headers={section.table.headers} rows={section.table.rows} /> : <><h2>{section.title}</h2><p>{section.body}</p></>}
    </article>
  );
}
