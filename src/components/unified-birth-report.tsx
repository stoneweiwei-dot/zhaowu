import { useId, useMemo, useState, type ReactNode } from "react";
import { baziReportViews } from "@/lib/bazi-report-copy";
import type { PlainItem } from "@/lib/bazi/plain-summary";
import type { Locale } from "@/lib/i18n";
import { calculateLifeNumber, NUMEROLOGY_PROFILES, tx } from "@/lib/numerology";
import type { SharedBirthRecord } from "@/lib/shared-birth";
import { SongComicReportInsert, SongComicShareCard } from "@/components/song-comic-layer";
import { specialistHeadline } from "@/lib/specialist-headline";
import "@/report-hub.css";
import type { ReportSystemId } from "@/lib/report-access";
import { Link } from "@tanstack/react-router";
import {
  buildIndianReading,
  buildPalmReading,
  buildQizhengReading,
  buildWesternReading,
  buildZiweiReading,
  type SpecialistReading,
} from "@/lib/specialist-reading";

type ReportSection = { title: string; body: string[]; notes?: PlainItem[] };

function sectionBody(reading: SpecialistReading, title: RegExp, fallback = "") {
  return reading.sections.find((section) => title.test(section.title))?.body.trim() || fallback;
}

function numberedBody(reading: SpecialistReading, index: number) {
  return reading.sections.find((section) => section.title === String(index))?.body.trim() || "";
}

function tableInterpretations(reading: SpecialistReading, title: RegExp, rows: number[]) {
  const table = reading.sections.find((section) => title.test(section.title))?.table;
  if (!table) return [];
  return rows.map((rowIndex) => table.rows[rowIndex]?.at(-1)?.trim() || "").filter(Boolean);
}

function unique(lines: string[], locale: Locale) {
  return [...new Set(lines.map((line) => withoutMethodLabels(line, locale)).filter(Boolean))];
}

function withoutMethodLabels(text: string, locale: Locale) {
  const internal = locale === "en" ? "internal cross-check" : locale === "zh-Hans" ? "内部交叉校验" : "內部交叉校驗";
  const timeDetail = locale === "en" ? "time-sensitive detail" : locale === "zh-Hans" ? "时间敏感细分层" : "時間敏感細分層";
  return text
    .replace(/印度古法占星|Classical Indian Astrology|Indian astrology/gi, internal)
    .replace(/紫微斗數|紫微斗数|Zi Wei Dou Shu/gi, internal)
    .replace(/七政四餘|七政四余|Seven Luminaries/gi, internal)
    .replace(/西洋星座|Western astrology/gi, internal)
    .replace(/達摩一掌經|达摩一掌经|一掌經|一掌经|Dharma One-Palm Classic/gi, internal)
    .replace(/生命靈數|生命灵数|Numerology/gi, internal)
    .replace(/D60/gi, timeDetail)
    .replace(/本卷/g, locale === "zh-Hans" ? "本报告" : "本報告")
    .replace(/\s+/g, " ")
    .trim();
}

function reportCopy(locale: Locale) {
  if (locale === "en") return {
    title: "Your ZHAOWU Destiny Book",
    bodyStage: "Body areas to watch",
    bodyFallback: "Birth-time detail is not complete enough for house-based body symbolism. Keep this section to daily workload, sleep and recovery; persistent symptoms need qualified medical assessment.",

    basis: "Core structure",
    readingBasis: "How to read these findings",
    nature: "Temperament and inner rhythm",
    relation: "Relationships and interaction",
    work: "Work, resources and real-world direction",
    timing: "Life phase and timing",
    lesson: "Recurring lesson and practical move",
    structureRule: "This reading does not try to make the five elements equal or use a ‘replace what is missing’ rule. It reads season, structure, functional remedy, flow and capacity first; a natural bias is not a defect by itself.",
    imageryRule: "No Heavenly Stem is inherently better or worse. Stem imagery translates function into a picture; it never overrides the full-chart judgement.",
    specialistTitle: "Six supporting systems",
    numerology: "Life-path numerology",
    freeChart: "Open free basic chart",
    bodyCare: "Body notes here are about daily load, sleep and recovery, not disease judgement. Persistent or worsening symptoms need a qualified medical assessment.",
    freeNote: "The basic chart is free. Interpretation after the chart is paid per reading.",
    openLabels: { ziwei: "Open my Zi Wei chart", qizheng: "Open my Seven Luminaries chart", western: "Open my Western chart", indian: "Open my karma chart", palm: "Open my past-life reading", numerology: "Open my numerology" } as Record<string, string>,
  };
  if (locale === "zh-Hans") return {
    title: "你的昭梧命书",
    bodyStage: "身体需要注意的地方",
    bodyFallback: "出生时间不足时，不做依赖宫位的身体细分；这里只保留日常负荷、睡眠与恢复的观察。持续或加重的不适，以实际医疗检查为准。",

    basis: "核心底盘",
    readingBasis: "判读说明",
    nature: "性格与内在节奏",
    relation: "关系与互动方式",
    work: "事业、资源与现实方向",
    timing: "人生阶段与时间重点",
    lesson: "反复课题与现实行动",
    structureRule: "这份命书不把五行凑平均，也不按“缺什么补什么”处理；先看月令、格局、病药、流通与承载，偏向本身不是缺陷。",
    imageryRule: "十干没有高下。天干图像只是把功能翻成容易理解的画面，不替代整局判断。",
    specialistTitle: "六个辅助系统",
    numerology: "生命灵数",
    freeChart: "查看免费基本盘",
    bodyCare: "身体提醒以日常负荷、睡眠与恢复为主，不作疾病判断；持续或加重的不适，请以实际医疗检查为准。",
    freeNote: "基本盘免费公开；盘后解读按次付费。",
    openLabels: { ziwei: "看我的紫微命盘", qizheng: "看我的七政命盘", western: "看我的西洋星盘", indian: "看我的业力分盘", palm: "看我的前世今生", numerology: "看我的灵数盘" } as Record<string, string>,
  };
  return {
    title: "你的昭梧命書",
    bodyStage: "身體需要注意的地方",
    bodyFallback: "出生時間不足時，不做依賴宮位的身體細分；這裡只保留日常負荷、睡眠與恢復的觀察。持續或加重的不適，以實際醫療檢查為準。",

    basis: "核心底盤",
    readingBasis: "判讀說明",
    nature: "性格與內在節奏",
    relation: "關係與互動方式",
    work: "事業、資源與現實方向",
    timing: "人生階段與時間重點",
    lesson: "反覆課題與現實行動",
    structureRule: "這份命書不把五行湊平均，也不按「缺什麼補什麼」處理；先看月令、格局、病藥、流通與承載，偏向本身不是缺陷。",
    imageryRule: "十干沒有高下。天干圖像只是把功能翻成容易理解的畫面，不替代整局判斷。",
    specialistTitle: "六個輔助系統",
    numerology: "生命靈數",
    freeChart: "查看免費基本盤",
    bodyCare: "身體提醒以日常負荷、睡眠與恢復為主，不作疾病判斷；持續或加重的不適，請以實際醫療檢查為準。",
    freeNote: "基本盤免費公開；盤後解讀按次付費。",
    openLabels: { ziwei: "看我的紫微命盤", qizheng: "看我的七政命盤", western: "看我的西洋星盤", indian: "看我的業力分盤", palm: "看我的前世今生", numerology: "看我的靈數盤" } as Record<string, string>,
  };
}

const modes = ["formal", "professional"] as const;

export function UnifiedBirthReport({ birth, locale, dayMaster, notes, termsLabel, terms }: {
  birth: SharedBirthRecord;
  locale: Locale;
  dayMaster: string;
  notes: PlainItem[];
  termsLabel: string;
  terms: ReactNode;
}) {
  const copy = reportCopy(locale);
  const views = baziReportViews(locale);
  const panelId = useId();
  const [mode, setMode] = useState<(typeof modes)[number]>("formal");
  const sections = useMemo<ReportSection[]>(() => {
    const western = buildWesternReading(birth, locale);
    const ziwei = buildZiweiReading(birth, locale);
    const qizheng = buildQizhengReading(birth, locale);
    const palm = buildPalmReading(birth, locale);
    const lifeNumber = calculateLifeNumber(birth.year, birth.month, birth.day).number;
    const numberProfile = NUMEROLOGY_PROFILES[lifeNumber];

    const chapterNotes = (...keys: string[]) => notes.filter(note => keys.includes(note.key));
    const seen = new Set<string>();
    const chapters: ReportSection[] = [
      {
        title: copy.basis,
        notes: chapterNotes("helps", "drains"),
        body: unique([
          tx(locale, numberProfile.core),
        ], locale),
      },
      {
        title: copy.nature,
        body: unique([
          sectionBody(qizheng, /命局性情|Core temperament/i),
          sectionBody(qizheng, /思考與表達|思考与表达|Thinking/),
          ...tableInterpretations(western, /七曜|planet/i, [0, 1, 2]),
          numberedBody(ziwei, 4),
        ], locale),
      },
      {
        title: copy.relation,
        notes: chapterNotes("inner"),
        body: unique([
          sectionBody(qizheng, /關係與選擇|关系与选择|Relationship/),
          numberedBody(ziwei, 3),
          ...tableInterpretations(western, /四軸|axis/i, [1]),
        ], locale),
      },
      {
        title: copy.work,
        body: unique([
          numberedBody(ziwei, 1),
          numberedBody(ziwei, 2),
          sectionBody(qizheng, /機會與成長|机会与成长|Opportunity|Growth/),
        ], locale),
      },
      {
        title: copy.timing,
        notes: chapterNotes("decade", "time"),
        body: unique([
          numberedBody(ziwei, 5),
          sectionBody(qizheng, /行動與壓力|行动与压力|Action|Pressure/),
        ], locale),
      },
      {
        title: copy.lesson,
        body: unique([
          birth.timeUnknown && birth.gender !== "unspecified" ? palm.warning ?? "" : "",
          sectionBody(palm, /重複出現|重复出现|Repeated/),
          sectionBody(palm, /今生怎麼用|今生怎么用|How to use/),
          tx(locale, numberProfile.challenge),
          tx(locale, numberProfile.lesson),
          tx(locale, numberProfile.action),
        ], locale),
      },
    ];
    return chapters.map(chapter => ({
      ...chapter,
      body: chapter.body.filter(line => {
        if (seen.has(line)) return false;
        seen.add(line);
        return true;
      }),
    }));
  }, [birth, copy.basis, copy.lesson, copy.nature, copy.relation, copy.timing, copy.work, locale, notes]);

  const bodyLines = useMemo(() => unique(
    tableInterpretations(buildWesternReading(birth, locale), /十二宮|十二宫|twelve houses/i, [5]), locale
  ), [birth, locale]);
  const readingLines = [
    ...sections.flatMap(section => [...section.body, ...(section.notes ?? []).map(note => note.body)]),
    ...bodyLines,
  ];

  return (
    <section data-reading-prose className="zhaowu-unified-birth-report" data-unified-birth-report aria-label={copy.title}>
      <div className="zhaowu-report-mode-switch" role="group" aria-label={copy.title}>
        {modes.map(view => (
          <button key={view} type="button" aria-pressed={mode === view} aria-controls={panelId} onClick={() => setMode(view)}>
            <strong>{views[view].label}</strong>
            <span>{views[view].description}</span>
          </button>
        ))}
      </div>
      <div id={panelId} className="zhaowu-report-panel">
        {mode === "formal" ? (
          <div className="zhaowu-unified-report-flow" data-report-mode="formal">
            {sections.map((section, index) => (
              <article key={section.title}>
                <h4>{section.title}</h4>
                <div className="zhaowu-chapter-illustration" data-comic-scene={index + 1}>
                  <img src={`/comic/story-v2/scene-${index + 1}.webp`} alt="" loading="lazy" decoding="async" width="940" height="279" />
                </div>
                {section.body.map(line => <p key={line}>{line}</p>)}
                {section.notes?.map(note => (
                  <div key={note.key} data-plain-item={note.key}>
                    <h5>{note.title}</h5>
                    <p>{note.body}</p>
                  </div>
                ))}
                {index === 0 ? <SongComicReportInsert dayMaster={dayMaster} locale={locale} /> : null}
              </article>
            ))}
            <article>
              <h4>{copy.bodyStage}</h4>
              {bodyLines.length ? bodyLines.map(line => <p key={line}>{line}</p>) : <p>{copy.bodyFallback}</p>}
              {bodyLines.length ? <p>{copy.bodyCare}</p> : null}
            </article>
            <SongComicShareCard dayMaster={dayMaster} locale={locale} />
          </div>
        ) : (
          <div data-report-mode="professional" className="zhaowu-report-professional">
            <section>
              <h4>{termsLabel}</h4>
              {terms}
            </section>
            <SpecialistHub birth={birth} locale={locale} copy={copy} readingLines={readingLines} />
            <details className="zhaowu-report-method">
              <summary>{copy.readingBasis}</summary>
              <p>{copy.structureRule}</p>
              <p>{copy.imageryRule}</p>
            </details>
          </div>
        )}
      </div>
    </section>
  );
}

// The hub lists the six specialist systems only; BaZi is sold and unlocked separately.
type SpecialistSystemId = Exclude<ReportSystemId, "bazi">;

type SpecialistEntry = { id: SpecialistSystemId; route: string; title: string; headline: string; alternate?: string };

const SPECIALIST_ROUTES: Record<SpecialistSystemId, string> = {
  ziwei: "/ziwei",
  qizheng: "/qizheng",
  western: "/astrology",
  indian: "/indian-astrology",
  palm: "/yizhangjing",
  numerology: "/numerology",
};

function fromReading(id: SpecialistSystemId, reading: SpecialistReading, locale: Locale): SpecialistEntry {
  return {
    id,
    route: SPECIALIST_ROUTES[id],
    title: reading.title,
    headline: specialistHeadline(id, reading, locale) || reading.lead || reading.sections[0]?.body || "",
    alternate: reading.lead,
  };
}

function SpecialistHub({ birth, locale, copy, readingLines }: {
  birth: SharedBirthRecord;
  locale: Locale;
  copy: ReturnType<typeof reportCopy>;
  readingLines: string[];
}) {
  const entries = useMemo<SpecialistEntry[]>(() => {
    const lifeNumber = calculateLifeNumber(birth.year, birth.month, birth.day).number;
    const profile = NUMEROLOGY_PROFILES[lifeNumber];
    return [
      fromReading("ziwei", buildZiweiReading(birth, locale), locale),
      fromReading("qizheng", buildQizhengReading(birth, locale), locale),
      fromReading("western", buildWesternReading(birth, locale), locale),
      fromReading("indian", buildIndianReading(birth, locale), locale),
      fromReading("palm", buildPalmReading(birth, locale), locale),
      {
        id: "numerology",
        route: SPECIALIST_ROUTES.numerology,
        title: copy.numerology,
        alternate: locale === "en" ? `Life path ${lifeNumber}` : `${copy.numerology} ${lifeNumber}`,
        headline: specialistHeadline("numerology", { title: copy.numerology, lead: "", sections: [{ title: copy.numerology, body: tx(locale, profile.core) }] }, locale),
      },
    ];
  }, [birth, copy.numerology, locale]);

  const readingParagraphs = readingLines.map(line => withoutMethodLabels(line, locale));
  const lead = locale === "en" ? "Supporting perspectives with links to the free basic charts."
    : locale === "zh-Hans" ? "六个系统提供辅助视角，各有免费基本盘入口。"
    : "六個系統提供輔助視角，各有免費基本盤入口。";

  return (
    <section className="zhaowu-specialist-hub" data-specialist-hub>
      <header>
        <h4>{copy.specialistTitle}</h4>
        <span>{lead}</span>
      </header>
      <div className="zhaowu-specialist-hub__grid">
        {entries.map(entry => {
          const summary = [entry.headline, entry.alternate].find(line => {
            const normalized = withoutMethodLabels(line ?? "", locale);
            return normalized && !readingParagraphs.some(paragraph => paragraph.includes(normalized));
          });
          return (
            <article key={entry.id} className="zhaowu-specialist-hub__card" data-specialist-node={entry.id}>
              <h5>{entry.title}</h5>
              {summary ? <p>{summary}</p> : null}
              <Link className="zhaowu-specialist-free-link" to={entry.route}>{copy.openLabels[entry.id] ?? copy.freeChart} →</Link>
            </article>
          );
        })}
      </div>
      <p className="zhaowu-specialist-hub__note">{copy.freeNote}</p>
    </section>
  );
}
