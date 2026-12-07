import { useEffect, useMemo, useState } from "react";
import type { AnalysisResult, Element } from "@/lib/bazi/types";
import { useI18n, type Locale } from "@/lib/i18n";
import { buildReportVisualModel, type ReportVisualTab } from "@/lib/report/report-visual-model";
import { getReportVisualAsset, REPORT_OVERVIEW_ASSET } from "@/lib/report/report-visual-assets";
import { getReportAtlasAsset } from "@/lib/report/free-stem-branch-atlas";
import { ReportSpriteArtwork, toViewerItem } from "@/components/report-sprite-artwork";

const COPY: Record<Locale, {
  kicker: string;
  title: string;
  lead: string;
  overview: string;
  day: string;
  season: string;
  elements: string;
  structure: string;
  structurePending: string;
  imageFallback: string;
  period: string;
  ratio: string;
  active: string;
  flowTitle: string;
  flowNote: string;
}> = {
  "zh-Hant": {
    kicker: "ZHAOWU · 命之書",
    title: "命之書",
    lead: "同一套版式，由排盤結果自動替換內容；文字與圖表由網站生成，古畫只負責意象。",
    overview: "總覽",
    day: "日主命象",
    season: "月令時節",
    elements: "五行與流通",
    structure: "格局病藥",
    structurePending: "正式病藥判定尚未通過完整驗證，暫不以模板猜結果。",
    imageFallback: "母圖載入失敗，已使用宣紙山水備援；文字判定不受影響。",
    period: "節氣區間",
    ratio: "五行氣勢",
    active: "目前閱讀",
    flowTitle: "相生路徑",
    flowNote: "此處只顯示五行相生順序與原局比例；是否真正流通，仍須看月令、根氣、透藏與實際合沖制化，不能由強弱程度單獨決定。",
  },
  "zh-Hans": {
    kicker: "ZHAOWU · 命之书",
    title: "命之书",
    lead: "同一套版式，由排盘结果自动替换内容；文字与图表由网站生成，古画只负责意象。",
    overview: "总览",
    day: "日主命象",
    season: "月令时节",
    elements: "五行与流通",
    structure: "格局病药",
    structurePending: "正式病药判定尚未通过完整验证，暂不以模板猜结果。",
    imageFallback: "母图载入失败，已使用宣纸山水备援；文字判断不受影响。",
    period: "节气区间",
    ratio: "五行气势",
    active: "目前阅读",
    flowTitle: "相生路径",
    flowNote: "此处只显示五行相生顺序与原局比例；是否真正流通，仍须看月令、根气、透藏与实际合冲制化，不能由强弱程度单独决定。",
  },
  en: {
    kicker: "ZHAOWU · VISUAL READING",
    title: "Your visual reading",
    lead: "One interface, filled from your calculated chart. Text and charts are rendered by the site; artwork is symbolic only.",
    overview: "Overview",
    day: "Core nature",
    season: "Birth season",
    elements: "Elements & flow",
    structure: "Structure & remedy",
    structurePending: "A formal structure-and-remedy result is not shown until that calculation layer has been fully verified.",
    imageFallback: "The matching artwork did not load, so the paper-landscape fallback is shown. Your calculated text is unaffected.",
    period: "Seasonal interval",
    ratio: "Element pattern",
    active: "Current view",
    flowTitle: "Generating sequence",
    flowNote: "This line shows only the generating order and natal proportions. Whether the chart actually flows cleanly still depends on seasonal strength, roots, visible/hidden stems and verified interactions; strength levels alone do not decide it.",
  },
};

const ELEMENT_CLASS: Record<Element, string> = {
  木: "is-wood",
  火: "is-fire",
  土: "is-earth",
  金: "is-metal",
  水: "is-water",
};

const WHEEL_POINTS: Record<Element, { x: number; y: number }> = {
  木: { x: 160, y: 40 },
  火: { x: 264, y: 116 },
  土: { x: 224, y: 240 },
  金: { x: 96, y: 240 },
  水: { x: 56, y: 116 },
};

const FLOW_ORDER: Element[] = ["木", "火", "土", "金", "水"];

/** Editorial names only: these do not change element shares, favourability or BaZi judgements. */
const ELEMENT_POETIC_COPY: Record<Locale, {
  heading: string;
  note: string;
  entries: Record<Element, { name: string; theme: string }>;
}> = {
  "zh-Hant": {
    heading: "五行五象",
    note: "雅稱只作五行意象的文字詮釋，不代表個人性格、財運或喜用神；仍須依完整命局判斷。",
    entries: {
      木: { name: "青木", theme: "生發之機" },
      火: { name: "曜火", theme: "顯化之勢" },
      土: { name: "厚土", theme: "承載之基" },
      金: { name: "清金", theme: "裁成之度" },
      水: { name: "玄水", theme: "通變之智" },
    },
  },
  "zh-Hans": {
    heading: "五行五象",
    note: "雅称只作五行意象的文字诠释，不代表个人性格、财运或喜用神；仍须依完整命局判断。",
    entries: {
      木: { name: "青木", theme: "生发之机" },
      火: { name: "曜火", theme: "显化之势" },
      土: { name: "厚土", theme: "承载之基" },
      金: { name: "清金", theme: "裁成之度" },
      水: { name: "玄水", theme: "通变之智" },
    },
  },
  en: {
    heading: "The five elemental motifs",
    note: "These are poetic labels, not personality, wealth or favourable-element predictions. Any judgement requires the full chart.",
    entries: {
      木: { name: "Verdant Wood", theme: "Growth and emergence" },
      火: { name: "Radiant Fire", theme: "Expression and action" },
      土: { name: "Grounded Earth", theme: "Support and integration" },
      金: { name: "Clear Metal", theme: "Discernment and refinement" },
      水: { name: "Deep Water", theme: "Reflection and adaptability" },
    },
  },
};

function ElementPoeticNames({ locale, compact = false }: { locale: Locale; compact?: boolean }) {
  const copy = ELEMENT_POETIC_COPY[locale];
  if (compact) {
    return (
      <p className="mt-3 text-sm leading-relaxed" data-element-poetic-summary>
        <strong className="mr-2 font-display text-ink">{copy.heading}</strong>
        <span className="text-ink/70">{FLOW_ORDER.map((element) => copy.entries[element].name).join(" · ")}</span>
      </p>
    );
  }
  return (
    <section className="mt-4 border-t border-ink/10 pt-4" data-element-poetic-names aria-label={copy.heading}>
      <h6 className="font-display text-lg text-ink">{copy.heading}</h6>
      <dl className="mt-3 grid gap-2">
        {FLOW_ORDER.map((element) => (
          <div key={element} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <dt className="min-w-24 font-display text-base text-ink">
              {copy.entries[element].name}
              <span className="ml-2 text-xs text-ink/60">
                {locale === "en" ? { 木: "Wood", 火: "Fire", 土: "Earth", 金: "Metal", 水: "Water" }[element] : element}
              </span>
            </dt>
            <dd className="text-sm text-ink/75">{copy.entries[element].theme}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm leading-relaxed text-ink/70">{copy.note}</p>
    </section>
  );
}

function FiveElementWheel({ rows, ariaLabel }: { rows: ReturnType<typeof buildReportVisualModel>["elements"]["rows"]; ariaLabel: string }) {
  const generation: Array<[Element, Element]> = [["木", "火"], ["火", "土"], ["土", "金"], ["金", "水"], ["水", "木"]];
  const control: Array<[Element, Element]> = [["木", "土"], ["土", "水"], ["水", "火"], ["火", "金"], ["金", "木"]];

  return (
    <svg className="zhaowu-five-wheel" viewBox="0 0 320 280" role="img" aria-label={ariaLabel}>
      <g className="zhaowu-wheel-generation" aria-hidden="true">
        {generation.map(([from, to]) => <line key={`${from}-${to}`} x1={WHEEL_POINTS[from].x} y1={WHEEL_POINTS[from].y} x2={WHEEL_POINTS[to].x} y2={WHEEL_POINTS[to].y} />)}
      </g>
      <g className="zhaowu-wheel-control" aria-hidden="true">
        {control.map(([from, to]) => <line key={`${from}-${to}`} x1={WHEEL_POINTS[from].x} y1={WHEEL_POINTS[from].y} x2={WHEEL_POINTS[to].x} y2={WHEEL_POINTS[to].y} />)}
      </g>
      {rows.map((row) => {
        const point = WHEEL_POINTS[row.element];
        return (
          <g key={row.element} className={`zhaowu-wheel-node ${ELEMENT_CLASS[row.element]}`} transform={`translate(${point.x} ${point.y})`}>
            <circle r="32" />
            <text className="zhaowu-wheel-name" textAnchor="middle" y="-2">{row.label}</text>
            <g className="zhaowu-wheel-dots" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => <circle key={i} className={i < row.level ? "is-on" : ""} cx={(i - 2) * 8} cy="16" r="2.6" />)}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

function FiveElementFlow({ rows, title, note }: {
  rows: ReturnType<typeof buildReportVisualModel>["elements"]["rows"];
  title: string;
  note: string;
}) {
  const byElement = new Map(rows.map((row) => [row.element, row]));
  return (
    <div className="zhaowu-element-flow">
      <h6>{title}</h6>
      <div className="zhaowu-element-flow-track">
        {FLOW_ORDER.map((element, index) => {
          const row = byElement.get(element);
          if (!row) return null;
          return (
            <div className="zhaowu-element-flow-step" key={element}>
              <span className={`zhaowu-element-flow-node ${ELEMENT_CLASS[element]}`}>
                <b>{row.label}</b>
                <small aria-hidden="true">{"●".repeat(row.level)}{"○".repeat(5 - row.level)}</small>
              </span>
              {index < FLOW_ORDER.length - 1 ? <i aria-hidden="true">→</i> : null}
            </div>
          );
        })}
      </div>
      <p>{note}</p>
    </div>
  );
}

const GLANCE_TITLE: Record<Locale, string> = {
  "zh-Hant": "五行分布一覽",
  "zh-Hans": "五行分布一览",
  en: "Your element distribution",
};

const GLANCE_NOTE: Record<Locale, string> = {
  "zh-Hant": "五行分布只作視覺參考，不等於喜忌或用神；判斷仍須看月令、根氣、透藏與制化。",
  "zh-Hans": "五行分布只作视觉参考，不等于喜忌或用神；判断仍须看月令、根气、透藏与制化。",
  en: "These bars show the chart's element mix. More or less does not mean helpful or harmful; the reading also considers the birth season and how the chart's parts work together.",
};

/** Always-visible level meters (no numbers); the full visual book stays in the collapsed detail section. */
export function ReportElementMeters({ result }: { result: AnalysisResult }) {
  const { locale } = useI18n();
  const model = useMemo(() => buildReportVisualModel(result.chart, locale), [result.chart, locale]);
  const title = GLANCE_TITLE[locale];
  return (
    <section className="zhaowu-element-glance" aria-label={title} data-element-glance>
      <h4>{title}</h4>
      <div className="zhaowu-element-bars">
        {model.elements.rows.map((row) => (
          <div key={row.element} className={`zhaowu-element-bar ${ELEMENT_CLASS[row.element]}`}>
            <span>{row.label}</span>
            <div className="zhaowu-meter" role="img" aria-label={`${row.label}: ${row.levelLabel}`}>
              {[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= row.level ? "is-on" : ""} />)}
            </div>
            <b>{row.levelLabel}</b>
          </div>
        ))}
      </div>
      <ElementPoeticNames locale={locale} compact />
      <p className="zhaowu-visual-note">{GLANCE_NOTE[locale]}</p>
    </section>
  );
}

export function ReportVisualBook({ result }: { result: AnalysisResult }) {
  const { locale } = useI18n();
  const copy = COPY[locale];
  const model = useMemo(() => buildReportVisualModel(result.chart, locale), [result.chart, locale]);
  const dayAsset = useMemo(() => getReportAtlasAsset(model.dayMaster.stem) ?? getReportVisualAsset("day-master", model.dayMaster.visualKey), [model.dayMaster.stem, model.dayMaster.visualKey]);
  const seasonAsset = useMemo(() => getReportAtlasAsset(model.season.branch) ?? getReportVisualAsset("month", model.season.visualKey), [model.season.branch, model.season.visualKey]);
  const gallery = useMemo(() => {
    const items = [];
    items.push(toViewerItem(REPORT_OVERVIEW_ASSET, copy.title));
    if (dayAsset) items.push(toViewerItem(dayAsset, model.dayMaster.imageAlt));
    if (seasonAsset) items.push(toViewerItem(seasonAsset, model.season.imageAlt));
    return items;
  }, [copy.title, dayAsset, model.dayMaster.imageAlt, model.season.imageAlt, seasonAsset]);
  const [active, setActive] = useState<ReportVisualTab>("overview");

  useEffect(() => setActive("overview"), [result.id]);

  const tabs: Array<{ key: ReportVisualTab; label: string }> = [
    { key: "overview", label: copy.overview },
    { key: "day-master", label: copy.day },
    { key: "season", label: copy.season },
    { key: "elements", label: copy.elements },
  ];

  return (
    <section className="zhaowu-visual-book" aria-labelledby="zhaowu-visual-book-title">
      <div className="zhaowu-visual-book-head">
        <p>{copy.kicker}</p>
        <h4 id="zhaowu-visual-book-title">{copy.title}</h4>
        <span>{copy.lead}</span>
      </div>

      <div className="zhaowu-visual-tabs" role="tablist" aria-label={copy.title}>
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active === tab.key}
            className={active === tab.key ? "is-active" : ""}
            onClick={() => setActive(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="zhaowu-visual-stage" role="tabpanel" aria-live="polite">
        {active === "overview" ? (
          <article className="zhaowu-visual-card zhaowu-visual-overview">
            <ReportSpriteArtwork asset={REPORT_OVERVIEW_ASSET} alt={copy.title} fallbackText={copy.imageFallback} gallery={gallery} />
            <div className="zhaowu-visual-card-copy">
              <p className="zhaowu-visual-eyebrow">{copy.active}</p>
              <h5>{copy.title}</h5>
              <p>{copy.lead}</p>
            </div>
            <div className="zhaowu-visual-module-grid">
              <button type="button" onClick={() => setActive("day-master")}><b>{copy.day}</b><span>{model.dayMaster.title}</span></button>
              <button type="button" onClick={() => setActive("season")}><b>{copy.season}</b><span>{model.season.seasonLabel}</span></button>
              <button type="button" onClick={() => setActive("elements")}><b>{copy.elements}</b><span>{model.elements.strengthLabel}</span></button>
              <div className="is-disabled" aria-disabled="true"><b>{copy.structure}</b><span>{copy.structurePending}</span></div>
            </div>
          </article>
        ) : null}

        {active === "day-master" ? (
          <article className="zhaowu-visual-card">
            <div className="zhaowu-visual-card-title">
              <p>{copy.day}</p>
              <h5>{model.dayMaster.title}</h5>
            </div>
            <ReportSpriteArtwork asset={dayAsset} alt={model.dayMaster.imageAlt} fallbackText={copy.imageFallback} gallery={gallery} variant={dayAsset?.id.startsWith("atlas-") ? "atlas" : "sprite"} />
            <p className="zhaowu-visual-summary">{model.dayMaster.summary}</p>
            <div className="zhaowu-visual-tags">{model.dayMaster.keywords.map((keyword) => <span key={keyword}>{keyword}</span>)}</div>
            <dl className="zhaowu-visual-facts">
              <div><dt>{locale === "en" ? "Polarity" : locale === "zh-Hans" ? "阴阳" : "陰陽"}</dt><dd>{model.dayMaster.yinYangLabel}</dd></div>
              <div><dt>{locale === "en" ? "Element" : "五行"}</dt><dd>{model.dayMaster.elementLabel}</dd></div>
              <div><dt>{locale === "en" ? "Image" : "在天取象"}</dt><dd>{model.dayMaster.heavenImage}</dd></div>
            </dl>
          </article>
        ) : null}

        {active === "season" ? (
          <article className="zhaowu-visual-card">
            <div className="zhaowu-visual-card-title">
              <p>{copy.season}</p>
              <h5>{model.season.title}</h5>
              <span>{model.season.seasonLabel}</span>
            </div>
            <ReportSpriteArtwork asset={seasonAsset} alt={model.season.imageAlt} fallbackText={copy.imageFallback} gallery={gallery} variant={seasonAsset?.id.startsWith("atlas-") ? "atlas" : "sprite"} />
            <p className="zhaowu-visual-summary">{model.season.summary}</p>
            <div className="zhaowu-season-period">
              <span>{copy.period}</span>
              <b>{model.season.startTerm}</b>
              <i aria-hidden="true">→</i>
              <b>{model.season.endTerm}</b>
            </div>
          </article>
        ) : null}

        {active === "elements" ? (
          <article className="zhaowu-visual-card zhaowu-elements-card">
            <div className="zhaowu-visual-card-title">
              <p>{copy.elements}</p>
              <h5>{copy.ratio}</h5>
              <span>{model.elements.strengthLabel}</span>
            </div>
            <FiveElementWheel rows={model.elements.rows} ariaLabel={copy.ratio} />
            <div className="zhaowu-element-bars" aria-label={copy.ratio}>
              {model.elements.rows.map((row) => (
                <div key={row.element} className={`zhaowu-element-bar ${ELEMENT_CLASS[row.element]}`}>
                  <span>{row.label}</span>
                  <div className="zhaowu-meter" role="img" aria-label={`${row.label}: ${row.levelLabel}`}>
                    {[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= row.level ? "is-on" : ""} />)}
                  </div>
                  <b>{row.levelLabel}</b>
                </div>
              ))}
            </div>
            <FiveElementFlow rows={model.elements.rows} title={copy.flowTitle} note={copy.flowNote} />
            <ElementPoeticNames locale={locale} />
            <div className="zhaowu-element-judgement">
              <div><span>{model.elements.usefulLabel}</span><b>{model.elements.useful}</b></div>
              <div><span>{model.elements.restraintLabel}</span><b>{model.elements.restraint}</b></div>
            </div>
            <p className={`zhaowu-visual-note ${model.elements.provisional ? "is-provisional" : ""}`}>{model.elements.note}</p>
          </article>
        ) : null}
      </div>

      <p className="zhaowu-visual-watermark" aria-hidden="true">STONE 原創</p>
    </section>
  );
}
