import type { Locale } from "@/lib/i18n";
import type { SpecialistSection } from "@/lib/specialist-reading";
import { mod12, type ZiweiCoreChart, type ZiweiPalace } from "./core";
import {
  getMajorStarBrightness,
  type ZiweiDecadal,
  type ZiweiMutagenEvent,
  type ZiweiTruthExtension,
} from "./horoscope";
import {
  AUX_BRIEF,
  BRIGHTNESS_LABEL,
  DECADAL_PALACE_THEME,
  MAJOR_STAR_TRAITS,
  MUTAGEN_TONE,
  PALACE_DOMAIN,
  SHA_AUX_LIST,
  SUPPORT_AUX_LIST,
} from "./paid-reading-rules";
import { toSimplifiedCustomerText } from "@/lib/report/reading-locale";

export type ZiweiPaidReading = {
  overview: string;
  sections: SpecialistSection[];
};

type PatternMatch = { name: string; loc?: string; condition: string; meaning: string };

const EXTRA_HANS: Array<[string, string]> = [
  ["宮", "宫"],
  ["歷", "历"],
  ["繫", "系"],
  ["脈", "脉"],
  ["雙", "双"],
  ["緊", "紧"],
  ["鬆", "松"],
  ["淺", "浅"],
  ["濃", "浓"],
  ["靈", "灵"],
  ["洩", "泄"],
  ["剋", "克"],
  ["祿", "禄"],
  ["權", "权"],
  ["廟", "庙"],
  ["輔", "辅"],
  ["鈴", "铃"],
  ["羅", "罗"],
  ["鉞", "钺"],
  ["殺", "杀"],
  ["陰", "阴"],
  ["陽", "阳"],
  ["財", "财"],
  ["遷移", "迁移"],
  ["機", "机"],
  ["貞", "贞"],
  ["軍", "军"],
  ["離", "离"],
  ["開", "开"],
  ["關", "关"],
  ["與", "与"],
  ["為", "为"],
  ["穩", "稳"],
  ["調", "调"],
  ["潤", "润"],
  ["養", "养"],
  ["壓", "压"],
  ["實", "实"],
  ["處", "处"],
  ["際", "际"],
  ["覺", "觉"],
  ["讓", "让"],
  ["變", "变"],
  ["轉", "转"],
  ["節", "节"],
  ["點", "点"],
  ["組", "组"],
  ["線", "线"],
  ["氣", "气"],
  ["體", "体"],
  ["時", "时"],
  ["個", "个"],
  ["這", "这"],
  ["會", "会"],
  ["對", "对"],
  ["來", "来"],
  ["見", "见"],
  ["說", "说"],
  ["長", "长"],
];

function toHans(text: string): string {
  let out = toSimplifiedCustomerText(text);
  for (const [src, dst] of EXTRA_HANS) out = out.replaceAll(src, dst);
  return out;
}

function palaceLabel(name: string): string {
  return name === "命" ? "命宮" : `${name}宮`;
}

function findPalace(chart: ZiweiCoreChart, name: string): ZiweiPalace {
  return chart.palaces.find((p) => p.name === name) ?? chart.palaces[0];
}

function oppositePalace(chart: ZiweiCoreChart, palace: ZiweiPalace): ZiweiPalace {
  const oppIdx = mod12(palace.branchIndex + 6);
  return chart.palaces.find((p) => p.branchIndex === oppIdx) ?? palace;
}

function majorStarsInBranch(chart: ZiweiCoreChart, branch: string): string[] {
  return Object.entries(chart.majorStars)
    .filter(([, b]) => b === branch)
    .map(([star]) => star);
}

function auxInBranch(chart: ZiweiCoreChart, branch: string): { support: string[]; sha: string[]; all: string[] } {
  const all = Object.entries(chart.auxiliaries)
    .filter(([, b]) => b === branch)
    .map(([star]) => star);
  const support = all.filter((s) => (SUPPORT_AUX_LIST as readonly string[]).includes(s));
  const sha = all.filter((s) => (SHA_AUX_LIST as readonly string[]).includes(s));
  return { support, sha, all };
}

function mutagensAtPalace(events: ZiweiMutagenEvent[], palaceName: string): ZiweiMutagenEvent[] {
  return events.filter((e) => e.natalPalaceName === palaceName);
}

function formatBrightnessCode(b: string): string {
  return b === "不" ? "不得地" : b;
}

function formatStarWithBrightness(star: string, branch: ZiweiPalace["branch"]): string {
  const b = getMajorStarBrightness(star, branch);
  return b ? `${star}（${formatBrightnessCode(b)}）` : star;
}

function formatMutagenShort(events: ZiweiMutagenEvent[]): string {
  if (!events.length) return "";
  return events.map((e) => `${e.targetStar}化${e.transformation}`).join("、");
}

function trineFourBranches(chart: ZiweiCoreChart, centerPalace: ZiweiPalace): Set<string> {
  const i = centerPalace.branchIndex;
  const targets = new Set([i, mod12(i + 4), mod12(i + 6), mod12(i + 8)]);
  return new Set(chart.palaces.filter((p) => targets.has(p.branchIndex)).map((p) => p.branch));
}

function detectVerifiedPatterns(chart: ZiweiCoreChart): PatternMatch[] {
  const matches: PatternMatch[] = [];
  const life = findPalace(chart, "命");
  const trineBranches = trineFourBranches(chart, life);
  const trineStars = new Set(
    Object.entries(chart.majorStars)
      .filter(([, b]) => trineBranches.has(b))
      .map(([star]) => star),
  );
  const trineAux = new Set(
    Object.entries(chart.auxiliaries)
      .filter(([, b]) => trineBranches.has(b))
      .map(([star]) => star),
  );

  const palaceOfStar = (star: string) => chart.palaces.find((p) => p.branch === chart.majorStars[star]);
  const zifuA = palaceOfStar("紫微");
  const zifuB = palaceOfStar("天府");
  if (zifuA && zifuB && zifuA.branch === zifuB.branch) {
    const loc = palaceLabel(zifuA.name);
    const isLife = zifuA.name === "命";
    matches.push({
      name: isLife ? "紫府同宮坐命" : "紫府同宮",
      loc: isLife ? undefined : loc,
      condition: `${formatStarWithBrightness("紫微", zifuA.branch)}與${formatStarWithBrightness("天府", zifuB.branch)}同落${zifuA.branch}位${loc}`,
      meaning: isLife
        ? "兼有統籌遠見與守成底盤，行事講求體面與秩序。"
        : `在${loc}疊合統籌與穩盤之力，相關事務重視架構與長期價值。`,
    });
  }

  const ziPoA = palaceOfStar("紫微");
  const ziPoB = palaceOfStar("破軍");
  if (ziPoA && ziPoB && ziPoA.branch === ziPoB.branch) {
    const loc = palaceLabel(ziPoA.name);
    const isLife = ziPoA.name === "命";
    matches.push({
      name: isLife ? "紫破同宮坐命" : "紫破同宮",
      loc: isLife ? undefined : loc,
      condition: `${formatStarWithBrightness("紫微", ziPoA.branch)}與${formatStarWithBrightness("破軍", ziPoB.branch)}同落${ziPoA.branch}位${loc}`,
      meaning: "同時具備掌舵主見與破舊立新的衝勁，不甘於長期僵化。",
    });
  }

  const jiYinA = palaceOfStar("天機");
  const jiYinB = palaceOfStar("太陰");
  if (jiYinA && jiYinB && jiYinA.branch === jiYinB.branch) {
    const loc = palaceLabel(jiYinA.name);
    const isLife = jiYinA.name === "命";
    matches.push({
      name: isLife ? "機陰同宮坐命" : "機陰同宮",
      loc: isLife ? undefined : loc,
      condition: `${formatStarWithBrightness("天機", jiYinA.branch)}與${formatStarWithBrightness("太陰", jiYinB.branch)}同落${jiYinA.branch}位${loc}`,
      meaning: "思慮細緻敏銳、擅長規劃與觀察細節，在該宮領域重視穩妥與彈性。",
    });
  }

  if (trineStars.has("七殺") && trineStars.has("破軍") && trineStars.has("貪狼")) {
    const splStars = ["七殺", "破軍", "貪狼"] as const;
    const splDetail = splStars.map((s) => formatStarWithBrightness(s, chart.majorStars[s])).join("、");
    const hasDim = splStars.some((s) => !isBright(s, chart.majorStars[s]));
    matches.push({
      name: "殺破狼",
      condition: `命、財帛、官祿、遷移三方四正齊會${splDetail}`,
      meaning: hasDim
        ? "人生節奏偏向主動開創與階段轉型，惟部分星曜亮度偏斂，轉型前宜多備緩衝與退路。"
        : "人生節奏偏向主動開創與階段轉型，較能在變動與新局裡展現魄力。",
    });
  }
  if (trineStars.has("天機") && trineStars.has("太陰") && trineStars.has("天同") && trineStars.has("天梁")) {
    const jytlStars = ["天機", "太陰", "天同", "天梁"] as const;
    const jytlDetail = jytlStars.map((s) => formatStarWithBrightness(s, chart.majorStars[s])).join("、");
    const hasDim = jytlStars.some((s) => !isBright(s, chart.majorStars[s]));
    matches.push({
      name: "機月同梁",
      condition: `命、財帛、官祿、遷移三方四正齊會${jytlDetail}`,
      meaning: hasDim
        ? "擅長策劃、整理制度與穩定深耕，惟部分星曜亮度偏斂，宜按節奏穩步累積。"
        : "擅長策劃、整理制度與穩定深耕，適合在專業分工清楚的體系中累積。",
    });
  }
  const fu = palaceOfStar("天府");
  const xiang = palaceOfStar("天相");
  const career = findPalace(chart, "官祿");
  const wealth = findPalace(chart, "財帛");
  if (
    fu && xiang &&
    ((fu.branch === career.branch && xiang.branch === wealth.branch) ||
      (fu.branch === wealth.branch && xiang.branch === career.branch))
  ) {
    matches.push({
      name: "府相朝垣",
      condition: `${formatStarWithBrightness("天府", fu.branch)}、${formatStarWithBrightness("天相", xiang.branch)}分守財帛與官祿會照命宮`,
      meaning: "外圍資源與協作秩序並重，適合靠口碑、穩健制度與長期合作放大價值。",
    });
  }

  const sunBranch = chart.majorStars.太陽;
  const moonBranch = chart.majorStars.太陰;
  if (
    sunBranch && moonBranch &&
    ["寅", "卯", "辰", "巳", "午"].includes(sunBranch) &&
    ["申", "酉", "戌", "亥", "子"].includes(moonBranch) &&
    isBright("太陽", sunBranch) &&
    isBright("太陰", moonBranch)
  ) {
    const sunB = getMajorStarBrightness("太陽", sunBranch) ?? "";
    const moonB = getMajorStarBrightness("太陰", moonBranch) ?? "";
    matches.push({
      name: "日月並明",
      condition: `太陽居${sunBranch}（${formatBrightnessCode(sunB)}）、太陰居${moonBranch}（${formatBrightnessCode(moonB)}）`,
      meaning: "外在擔當與內在細膩兼備，較能在公開責任與日常照護之間取得平衡。",
    });
  }

  if (trineAux.has("左輔") && trineAux.has("右弼")) {
    matches.push({ name: "輔弼會照", condition: "左輔、右弼齊會命宮三方四正", meaning: "團隊協力與實務支援較易串接。" });
  }
  if (trineAux.has("文昌") && trineAux.has("文曲")) {
    matches.push({ name: "昌曲會照", condition: "文昌、文曲齊會命宮三方四正", meaning: "條理表達與審美整合兼備，宜將想法落成具體作品。" });
  }
  if (trineAux.has("天魁") && trineAux.has("天鉞")) {
    matches.push({ name: "魁鉞會照", condition: "天魁、天鉞齊會命宮三方四正", meaning: "轉折時刻常有機會借前輩經驗或人脈引介打通關口。" });
  }

  return matches;
}

function describePalaceStars(chart: ZiweiCoreChart, palace: ZiweiPalace): {
  stars: string[];
  borrowed: boolean;
  sourcePalace: ZiweiPalace;
  starText: string;
} {
  const exact = majorStarsInBranch(chart, palace.branch);
  if (exact.length) {
    return {
      stars: exact,
      borrowed: false,
      sourcePalace: palace,
      starText: exact.map((s) => formatStarWithBrightness(s, palace.branch)).join("、"),
    };
  }
  const opp = oppositePalace(chart, palace);
  const oppStars = majorStarsInBranch(chart, opp.branch);
  return {
    stars: oppStars,
    borrowed: true,
    sourcePalace: opp,
    starText: oppStars.length
      ? `空宮，借對宮${palaceLabel(opp.name)}${oppStars.map((s) => formatStarWithBrightness(s, opp.branch)).join("、")}`
      : "空宮",
  };
}

function isBright(star: string, branch: ZiweiPalace["branch"]): boolean {
  const b = getMajorStarBrightness(star, branch);
  return b === "廟" || b === "旺" || b === "得" || b === "利";
}

function buildLifeAndBodySection(
  chart: ZiweiCoreChart,
  extension: ZiweiTruthExtension,
  patterns: PatternMatch[],
): string {
  const life = findPalace(chart, "命");
  const body = chart.palaces.find((p) => p.isBodyPalace) ?? findPalace(chart, "福德");
  const lifeStars = describePalaceStars(chart, life);
  const bodyStars = describePalaceStars(chart, body);
  const lifeAux = auxInBranch(chart, life.branch);
  const lifeMutagens = mutagensAtPalace(extension.natalMutagens, "命");
  const bodyMutagens = body.name !== "命" ? mutagensAtPalace(extension.natalMutagens, body.name) : [];

  const mainTrait = lifeStars.stars
    .slice(0, 2)
    .map((s) => {
      const t = MAJOR_STAR_TRAITS[s];
      if (!t) return "";
      const bCode = getMajorStarBrightness(s, lifeStars.sourcePalace.branch) ?? "";
      const tone = isBright(s, lifeStars.sourcePalace.branch) ? t.brightTone : t.dimTone;
      return `${s}（${bCode ? BRIGHTNESS_LABEL[bCode].replace("（", "・").replace("）", "") : "平"}）${t.essence}，${tone}`;
    })
    .filter(Boolean)
    .join("；");

  const auxParts: string[] = [];
  if (lifeAux.support.length) {
    auxParts.push(`吉輔見${lifeAux.support.join("、")}（${lifeAux.support.slice(0, 2).map((a) => AUX_BRIEF[a]).join("；")}）`);
  }
  if (lifeAux.sha.length) {
    auxParts.push(`煞星見${lifeAux.sha.join("、")}（${lifeAux.sha.slice(0, 2).map((a) => AUX_BRIEF[a]).join("；")}）`);
  }
  const lifeMutText = lifeMutagens.length
    ? `生年四化落命宮見${formatMutagenShort(lifeMutagens)}，放大本宮主軸。`
    : "命宮未直接坐生年四化，性情更看主星與三方會照。";

  const bodyText = body.name === "命"
    ? `身宮與命宮同落${body.stem}${body.branch}，內外行為一致性高。`
    : `身宮落${body.stem}${body.branch}${palaceLabel(body.name)}，坐${bodyStars.starText}${bodyMutagens.length ? `，兼帶${formatMutagenShort(bodyMutagens)}` : ""}，後天行動重心會隨年歲逐漸向${PALACE_DOMAIN[body.name]?.label ?? body.name}靠攏。`;

  const patternText = patterns.length
    ? `格局檢視：${patterns.slice(0, 4).map((p) => `「${p.name}」${p.loc ? `，落於${p.loc}` : ""}：${p.condition}——${p.meaning.replace(/。$/, "")}`).join("；")}。`
    : "本盤未形成典型複合大格，以命宮與身宮主星配合輔煞四化的獨立風格為判準。";

  return [
    `本盤五行局為「${chart.fiveElementsBureau.name}」，命宮設於${life.stem}${life.branch}，主星為${lifeStars.starText}。`,
    mainTrait ? `${mainTrait}。` : "",
    auxParts.length ? `同宮輔煞：${auxParts.join("；")}。` : "命宮無六吉與六煞同宮，氣質較純粹，受三方四正牽動更明顯。",
    lifeMutText,
    bodyText,
    patternText,
  ].filter(Boolean).join("");
}

function buildSanfangSection(chart: ZiweiCoreChart, extension: ZiweiTruthExtension): string {
  const keys = ["命", "官祿", "財帛", "遷移"] as const;
  const parts = keys.map((name) => {
    const p = findPalace(chart, name);
    const info = describePalaceStars(chart, p);
    const aux = auxInBranch(chart, p.branch);
    const mut = mutagensAtPalace(extension.natalMutagens, name);
    const firstStar = info.stars[0];
    const cue = firstStar ? MAJOR_STAR_TRAITS[firstStar]?.palaceCue ?? "" : "";
    const extra = [
      aux.support.length ? `輔星${aux.support.join("、")}` : "",
      aux.sha.length ? `煞星${aux.sha.join("、")}` : "",
      mut.length ? `生年${formatMutagenShort(mut)}` : "",
    ].filter(Boolean).join("、");
    return `${palaceLabel(name)}（${p.stem}${p.branch}）坐${info.starText}${extra ? `，會${extra}` : ""}${cue ? `，${cue}` : ""}`;
  });
  const totalMutagens = keys.flatMap((name) => mutagensAtPalace(extension.natalMutagens, name));
  const mutSummary = totalMutagens.length
    ? `三方四正匯聚之生年四化為：${formatMutagenShort(totalMutagens)}。${totalMutagens.slice(0, 2).map((m) => `化${m.transformation}在${palaceLabel(m.natalPalaceName ?? "")}，${MUTAGEN_TONE[m.transformation]}`).join("；")}。`
    : "生年四化未直接落入命財官遷四宮，事業與財務節奏偏向平穩累積，受大限與流年四化引動時變化更鮮明。";
  const allTrineStars = keys.flatMap((name) => {
    const p = findPalace(chart, name);
    const info = describePalaceStars(chart, p);
    return info.stars.map((s) => ({ star: s, branch: info.sourcePalace.branch, palace: name }));
  });
  const brightCount = allTrineStars.filter((x) => isBright(x.star, x.branch)).length;
  const dimCount = allTrineStars.length - brightCount;
  const allTrineAux = keys.map((name) => auxInBranch(chart, findPalace(chart, name).branch));
  const supCount = allTrineAux.reduce((sum, a) => sum + a.support.length, 0);
  const shaCount = allTrineAux.reduce((sum, a) => sum + a.sha.length, 0);
  const brightnessSummary = dimCount === 0
    ? `三方四正所會 ${allTrineStars.length} 顆主星全數位於廟旺得利區間，整體推進底氣充沛，工作與資源之間的呼應較為直接。`
    : brightCount === 0
      ? `三方四正所會主星多落在平、不得地或陷的區間，初期容易覺得付出較多而回饋較慢，重視節奏規劃與長期累積更能站穩位置。`
      : `三方四正所會主星之中，${brightCount} 顆明亮得位、${dimCount} 顆偏於收斂，呈現強弱互見之勢，適合借明亮宮位帶動較吃力的環節。`;
  const auxSummary = supCount > 0 && shaCount > 0
    ? `輔煞配置為吉輔 ${supCount} 顆並會煞星 ${shaCount} 顆，顯示機會與壓力往往結伴出現，推進前先把分工與停損條件定好最穩。`
    : supCount > 0
      ? `輔煞以吉輔 ${supCount} 顆為主、無煞星直衝，協作與外部資源較容易順勢串接。`
      : shaCount > 0
        ? `輔煞見煞星 ${shaCount} 顆而無吉輔同會，面對競爭或突發變數時宜留出應變餘裕，親力親為前先核對成本。`
        : "四宮皆未直接會入六吉六煞，事業與財務節奏偏向照著主星本性穩步展開。";

  return `${parts.join("；")}。${mutSummary}${brightnessSummary}${auxSummary}`;
}

function buildSpouseAndFortuneSection(chart: ZiweiCoreChart, extension: ZiweiTruthExtension): string {
  const compose = (name: "夫妻" | "福德") => {
    const p = findPalace(chart, name);
    const info = describePalaceStars(chart, p);
    const aux = auxInBranch(chart, p.branch);
    const mut = mutagensAtPalace(extension.natalMutagens, name);
    const starNotes = info.stars.slice(0, 2).map((s) => {
      const trait = MAJOR_STAR_TRAITS[s];
      if (!trait) return "";
      const tone = isBright(s, info.sourcePalace.branch) ? trait.brightTone : trait.dimTone;
      return `${s}偏重${trait.essence.replace(/^重/, "")}，${tone}`;
    }).filter(Boolean).join("；");
    const shaNote = aux.sha.length
      ? `${name}宮見${aux.sha.join("、")}，${AUX_BRIEF[aux.sha[0]]}。`
      : `${name}宮無煞星同宮，波動相對和緩。`;
    const supNote = aux.support.length ? `另有${aux.support.join("、")}相助（${AUX_BRIEF[aux.support[0]]}）。` : "";
    const mutNote = mut.length
      ? `生年${formatMutagenShort(mut)}入${palaceLabel(name)}，${MUTAGEN_TONE[mut[0].transformation]}。`
      : "";
    return `${palaceLabel(name)}（${p.stem}${p.branch}）坐${info.starText}${starNotes ? `：${starNotes}。` : "。"}${shaNote}${supNote}${mutNote}`;
  };
  return `${compose("夫妻")}${compose("福德")}`;
}

function buildDecadalAndYearlySection(
  chart: ZiweiCoreChart,
  extension: ZiweiTruthExtension,
  targetYear: number,
): string {
  const decadal: ZiweiDecadal | null = extension.activeDecadalIndex == null
    ? null
    : extension.decadals[extension.activeDecadalIndex] ?? null;
  const parts: string[] = [];

  if (decadal) {
    const natal = chart.palaces.find((p) => p.branch === decadal.branch);
    const natalName = natal ? natal.name : "命";
    const stars = natal ? describePalaceStars(chart, natal) : null;
    const aux = natal ? auxInBranch(chart, natal.branch) : { support: [], sha: [], all: [] };
    const decMut = decadal.mutagens
      .map((m) => `${m.targetStar}化${m.transformation}入${palaceLabel(m.natalPalaceName ?? "")}`)
      .join("、");
    parts.push(
      `當前大限為虛歲 ${decadal.ageStart}–${decadal.ageEnd} 歲，大限命宮走${decadal.stem}${decadal.branch}，疊本命${palaceLabel(natalName)}${stars ? `，宮內坐${stars.starText}` : ""}${aux.support.length || aux.sha.length ? `，同宮見${[...aux.support, ...aux.sha].join("、")}` : ""}。此十年核心課題：${DECADAL_PALACE_THEME[natalName] ?? ""}。`,
    );
    const decLu = decadal.mutagens.find((m) => m.transformation === "祿");
    const decJi = decadal.mutagens.find((m) => m.transformation === "忌");
    const decHint = [
      decLu?.natalPalaceName ? `大限化祿引動${palaceLabel(decLu.natalPalaceName)}，利於耕耘${PALACE_DOMAIN[decLu.natalPalaceName]?.label ?? decLu.natalPalaceName}` : "",
      decJi?.natalPalaceName ? `大限化忌落${palaceLabel(decJi.natalPalaceName)}，提醒在${PALACE_DOMAIN[decJi.natalPalaceName]?.label ?? decJi.natalPalaceName}保留緩衝與耐心` : "",
    ].filter(Boolean).join("；");
    parts.push(`大限四化（${decadal.stem}干）：${decMut}。${decHint ? `${decHint}。` : ""}`);
  } else {
    parts.push(`以虛歲計算，${targetYear} 年不在所列十二步大限範圍內，本段僅就流年與本命盤交互觀察。`);
  }

  if (extension.yearly) {
    const y = extension.yearly;
    const yLifeNatal = chart.palaces.find((p) => p.branch === y.lifeBranch);
    const yMut = y.mutagens
      .map((m) => `${m.targetStar}化${m.transformation}入${palaceLabel(m.natalPalaceName ?? "")}`)
      .join("、");
    const yLu = y.mutagens.find((m) => m.transformation === "祿");
    const yQuan = y.mutagens.find((m) => m.transformation === "權");
    const yKe = y.mutagens.find((m) => m.transformation === "科");
    const yJi = y.mutagens.find((m) => m.transformation === "忌");
    parts.push(
      `${targetYear} 年（${y.stem}${y.branch}流年）流年命宮落${y.lifeBranch}位${yLifeNatal ? `，疊本命${palaceLabel(yLifeNatal.name)}` : ""}。流年四化：${yMut}。`,
    );
    const hintParts: string[] = [];
    if (yLu?.natalPalaceName) {
      hintParts.push(`流年化祿落${palaceLabel(yLu.natalPalaceName)}，利於把資源集中到${PALACE_DOMAIN[yLu.natalPalaceName]?.label ?? yLu.natalPalaceName}`);
    }
    if (yQuan?.natalPalaceName) {
      hintParts.push(`化權落${palaceLabel(yQuan.natalPalaceName)}，推進力度升溫`);
    }
    if (yKe?.natalPalaceName) {
      hintParts.push(`化科落${palaceLabel(yKe.natalPalaceName)}，有助釐清條理與口碑`);
    }
    if (yJi?.natalPalaceName) {
      hintParts.push(`化忌落${palaceLabel(yJi.natalPalaceName)}，宜提早釐清預期、期限與邊界`);
    }
    if (hintParts.length) parts.push(`${hintParts.join("；")}。`);

    // 疊宮重疊四化檢核（如大限與流年同宮疊忌或疊祿）
    if (decadal) {
      const overlapPalaces = new Map<string, string[]>();
      for (const m of decadal.mutagens) {
        if (!m.natalPalaceName) continue;
        overlapPalaces.set(m.natalPalaceName, [...(overlapPalaces.get(m.natalPalaceName) ?? []), `大限${m.targetStar}化${m.transformation}`]);
      }
      for (const m of y.mutagens) {
        if (!m.natalPalaceName) continue;
        overlapPalaces.set(m.natalPalaceName, [...(overlapPalaces.get(m.natalPalaceName) ?? []), `流年${m.targetStar}化${m.transformation}`]);
      }
      const overlaps = [...overlapPalaces.entries()].filter(([, list]) => list.some((s) => s.startsWith("大限")) && list.some((s) => s.startsWith("流年")));
      if (overlaps.length) {
        const desc = overlaps.slice(0, 2).map(([pName, list]) => `${palaceLabel(pName)}同時匯聚${list.join("、")}`).join("；");
        parts.push(`歲限交會重點：${desc}，該宮位對應事務在本年特別容易被放大檢視。`);
      }
    }
  }

  return parts.join("");
}

function buildTwelvePalacesText(chart: ZiweiCoreChart, extension: ZiweiTruthExtension): string {
  const lines = chart.palaces.map((palace) => {
    const info = describePalaceStars(chart, palace);
    const aux = auxInBranch(chart, palace.branch);
    const mut = mutagensAtPalace(extension.natalMutagens, palace.name);
    const domain = PALACE_DOMAIN[palace.name];
    const brightFlags = info.stars.map((s) => isBright(s, info.sourcePalace.branch));
    const brightWord = !brightFlags.length
      ? "平緩"
      : brightFlags.every(Boolean)
        ? "明亮得位"
        : brightFlags.some(Boolean)
          ? "明暗並見"
          : "偏於收斂";

    const auxChunk = [
      aux.support.length ? `輔星${aux.support.join("、")}` : "",
      aux.sha.length ? `煞星${aux.sha.join("、")}` : "",
    ].filter(Boolean).join("與");
    const mutChunk = mut.length ? `，帶生年${formatMutagenShort(mut)}` : "";
    const cues = info.stars
      .slice(0, 2)
      .map((s) => MAJOR_STAR_TRAITS[s]?.palaceCue.replace(/^偏向/, "") ?? "")
      .filter(Boolean);
    const bodyTag = palace.isBodyPalace ? "〔身宮〕" : "";
    const starPhrase = info.borrowed
      ? info.starText
      : `${info.starText}，整體${brightWord}`;
    const actionCue = cues.length ? `，在${domain.label}上偏向${cues.join("兼")}` : `，${domain.focus}`;

    return `【${palaceLabel(palace.name)}｜${palace.stem}${palace.branch}${bodyTag}】坐${starPhrase}${auxChunk ? `，逢${auxChunk}` : ""}${mutChunk}${actionCue}；${domain.advice}。`;
  });
  return lines.join("\n");
}

function buildTraditionalZiweiPaid(
  chart: ZiweiCoreChart,
  extension: ZiweiTruthExtension,
  targetYear: number,
): ZiweiPaidReading {
  const life = findPalace(chart, "命");
  const body = chart.palaces.find((p) => p.isBodyPalace) ?? findPalace(chart, "福德");
  const lifeStars = describePalaceStars(chart, life);
  const bodyStars = describePalaceStars(chart, body);
  const patterns = detectVerifiedPatterns(chart);
  const decadal = extension.activeDecadalIndex == null ? null : extension.decadals[extension.activeDecadalIndex] ?? null;
  const decNatal = decadal ? chart.palaces.find((p) => p.branch === decadal.branch)?.name ?? "" : "";
  const patternLead = patterns.length
    ? patterns[0].loc
      ? `形成「${patterns[0].name}」結構，落在${patterns[0].loc}，`
      : `形成「${patterns[0].name}」結構，`
    : "";

  const firstLifeStar = lifeStars.stars[0];
  const lifeCue = firstLifeStar ? MAJOR_STAR_TRAITS[firstLifeStar]?.palaceCue.replace(/^偏向/, "") ?? "" : "";
  const overview = `本命為${chart.fiveElementsBureau.name}，命宮在${life.stem}${life.branch}，坐${lifeStars.starText}；身宮落${palaceLabel(body.name)}${body.stem}${body.branch}，坐${bodyStars.starText}；${patternLead}${lifeCue ? `整體處事著重${lifeCue}` : "兼顧本命底色與後天焦點"}。${decadal ? `以 ${targetYear} 年虛歲看，現正走 ${decadal.ageStart}–${decadal.ageEnd} 歲${decadal.branch}位大限（疊本命${palaceLabel(decNatal)}），宜把重心對準${PALACE_DOMAIN[decNatal]?.label ?? decNatal}並留意當年四化引動。` : `${targetYear} 年重心以流年四化落宮為準。`}`;

  const sections: SpecialistSection[] = [
    {
      title: "命身格局與性情",
      body: buildLifeAndBodySection(chart, extension, patterns),
    },
    {
      title: "事業財帛三方四正",
      body: buildSanfangSection(chart, extension),
    },
    {
      title: "夫妻與福德",
      body: buildSpouseAndFortuneSection(chart, extension),
    },
    {
      title: "當前大限與流年",
      body: buildDecadalAndYearlySection(chart, extension, targetYear),
    },
    {
      title: "十二宮逐宮短解",
      body: buildTwelvePalacesText(chart, extension),
    },
  ];

  return { overview, sections };
}

function buildEnglishZiweiPaid(
  chart: ZiweiCoreChart,
  extension: ZiweiTruthExtension,
  targetYear: number,
): ZiweiPaidReading {
  const life = findPalace(chart, "命");
  const body = chart.palaces.find((p) => p.isBodyPalace) ?? findPalace(chart, "福德");
  const lifeStars = describePalaceStars(chart, life);
  const bodyStars = describePalaceStars(chart, body);
  const decadal = extension.activeDecadalIndex == null ? null : extension.decadals[extension.activeDecadalIndex] ?? null;
  const decNatal = decadal ? chart.palaces.find((p) => p.branch === decadal.branch)?.name ?? "" : "";

  const overview = `Five-elements bureau: ${chart.fiveElementsBureau.name}. Life Palace sits at ${life.stem}${life.branch} (${lifeStars.stars.join(", ") || "empty"}), Body Palace at ${body.name} (${body.stem}${body.branch}, ${bodyStars.stars.join(", ") || "empty"}). ${decadal ? `Active ${targetYear} decadal: ages ${decadal.ageStart}–${decadal.ageEnd}, ${decadal.branch} (${decNatal}).` : `Outside listed decadal range for ${targetYear}; yearly activations apply.`}`;

  const sanfang = (["命", "官祿", "財帛", "遷移"] as const).map((name) => {
    const p = findPalace(chart, name);
    const info = describePalaceStars(chart, p);
    return `${name} (${p.stem}${p.branch}): ${info.stars.join(", ") || "empty"}`;
  }).join(" · ");

  const decText = decadal
    ? `Ages ${decadal.ageStart}–${decadal.ageEnd} (${decadal.stem}${decadal.branch}, overlaying natal ${decNatal}). Decadal mutagens: ${decadal.mutagens.map((m) => `${m.targetStar}→${m.transformation}@${m.natalPalaceName}`).join(", ")}.`
    : `No active decadal covers ${targetYear}; follow yearly signals only.`;

  const yearText = extension.yearly
    ? `${targetYear} (${extension.yearly.stem}${extension.yearly.branch}) mutagens: ${extension.yearly.mutagens.map((m) => `${m.targetStar}→${m.transformation}@${m.natalPalaceName}`).join(", ")}.`
    : "";

  const twelve = chart.palaces.map((p) => {
    const info = describePalaceStars(chart, p);
    const aux = auxInBranch(chart, p.branch);
    const mut = mutagensAtPalace(extension.natalMutagens, p.name);
    return `${p.name} (${p.stem}${p.branch}${p.isBodyPalace ? ", Body" : ""}): ${info.stars.join(", ") || "empty"}${aux.all.length ? ` | aux: ${aux.all.join(", ")}` : ""}${mut.length ? ` | natal: ${mut.map((m) => `${m.targetStar}${m.transformation}`).join(", ")}` : ""}.`;
  }).join("\n");

  return {
    overview,
    sections: [
      { title: "Life & Body pattern", body: overview },
      { title: "Career & Wealth axis", body: sanfang },
      { title: "Spouse & Fortune palaces", body: `Spouse: ${describePalaceStars(chart, findPalace(chart, "夫妻")).stars.join(", ") || "empty"}. Fortune: ${describePalaceStars(chart, findPalace(chart, "福德")).stars.join(", ") || "empty"}.` },
      { title: "Active decadal & annual triggers", body: [decText, yearText].filter(Boolean).join(" ") },
      { title: "Twelve palaces overview", body: twelve },
    ],
  };
}

export function buildZiweiPaidReading(
  chart: ZiweiCoreChart,
  extension: ZiweiTruthExtension,
  locale: Locale,
  targetYear: number,
): ZiweiPaidReading {
  if (locale === "en") return buildEnglishZiweiPaid(chart, extension, targetYear);
  const trad = buildTraditionalZiweiPaid(chart, extension, targetYear);
  if (locale === "zh-Hans") {
    return {
      overview: toHans(trad.overview),
      sections: trad.sections.map((s) => ({ title: toHans(s.title), body: toHans(s.body) })),
    };
  }
  return trad;
}
