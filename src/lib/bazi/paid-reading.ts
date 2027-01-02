import { HIDDEN, diShi, tenGod } from "./calendar";
import { analyzeBranchRelations, natalBranchPoints, type BranchRelation } from "./branch-relations";
import { BRANCH_ELEMENT, ELEMENT_CONTROLS, ELEMENT_GENERATES, ELEMENT_MOTHER, STEM_ELEMENT } from "./constants";
import {
  BRANCH_RELATION_NOTE,
  CLIMATE_TABLE,
  DAY_STEM_TEMPERAMENT,
  ELEMENT_DRAIN_STRATEGY,
  ELEMENT_HELP_STRATEGY,
  ELEMENT_WELLNESS_NOTE,
  HIDDEN_ROLE_LABELS,
  SPOUSE_PALACE_TEN_GOD,
  STRUCTURE_GUIDE,
  TEN_GOD_ANNUAL_FOCUS,
  TEN_GOD_PRACTICE_GUIDE,
  TWELVE_STAGE_BRIEF,
  type ClimateBucket,
} from "./paid-reading-rules";
import { analyzeStructure, completionPhrase, type StructureSummary } from "./structure";
import type { Chart, DayunPeriod, Element, Pillar } from "./types";
import { toSimplifiedCustomerText } from "@/lib/report/reading-locale";

export type PaidReadingLocale = "zh-Hant" | "zh-Hans" | "en";

export type PaidReadingChapterKey = "basis" | "structure" | "balance" | "dayPillar" | "timing" | "practice";

export type PaidReadingNote = { key: string; title: string; body: string };

export type PaidReadingChapter = {
  key: PaidReadingChapterKey;
  title: string;
  body: string[];
  notes?: PaidReadingNote[];
};

export type YongshenPriority = "climate" | "strength";

export type YongshenDecision = {
  season: "春" | "夏" | "秋" | "冬";
  priority: YongshenPriority;
  hasClimateRegulator: boolean;
  climateRegulatorHits: string[];
  preliminaryUseful: Element[];
  finalUseful: Element[];
  finalDrain: Element[];
  structureAdjusted: boolean;
  replacedElements: Element[];
  addedElements: Element[];
  structureCheckNote: string;
};

export type BaziPaidReading = {
  chapters: PaidReadingChapter[];
  bodyStageTitle: string;
  bodyStageLines: string[];
  yongshenDecision: YongshenDecision;
};

const STEM_COMBINE_PAIRS: Array<[string, string]> = [
  ["甲", "己"],
  ["乙", "庚"],
  ["丙", "辛"],
  ["丁", "壬"],
  ["戊", "癸"],
];

const BRANCH_CLASH_PAIRS: Array<[string, string]> = [
  ["子", "午"],
  ["丑", "未"],
  ["寅", "申"],
  ["卯", "酉"],
  ["辰", "戌"],
  ["巳", "亥"],
];

const BRANCH_HARMONY_PAIRS: Array<[string, string]> = [
  ["子", "丑"],
  ["寅", "亥"],
  ["卯", "戌"],
  ["辰", "酉"],
  ["巳", "申"],
  ["午", "未"],
];

function pairHit(a: string, b: string, pairs: Array<[string, string]>): boolean {
  return pairs.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
}

function stemControls(a: string, b: string): boolean {
  const ea = STEM_ELEMENT[a];
  const eb = STEM_ELEMENT[b];
  if (!ea || !eb) return false;
  return ELEMENT_CONTROLS[ea] === eb || ELEMENT_CONTROLS[eb] === ea;
}

function seasonFourOf(monthBranch: string): "春" | "夏" | "秋" | "冬" {
  if (monthBranch === "寅" || monthBranch === "卯" || monthBranch === "辰") return "春";
  if (monthBranch === "巳" || monthBranch === "午" || monthBranch === "未") return "夏";
  if (monthBranch === "申" || monthBranch === "酉" || monthBranch === "戌") return "秋";
  return "冬";
}

function clearStrengthLabel(chart: Chart): string {
  const raw = chart.strength?.tendency ?? "";
  if (raw === "偏旺" || raw === "偏弱") return raw;
  if (raw.includes("或")) {
    if (chart.strength.deLing) return "中和偏旺";
    if (chart.strength.deDi) return "中和";
    return "中和偏弱";
  }
  return raw || "中和";
}

function findStrongRegulatorHits(pillars: Pillar[], targets: ReadonlySet<string>, regulatorElement: Element): string[] {
  const hits: string[] = [];
  const allHiddenElements = pillars.flatMap((col) => (HIDDEN[col.zhi] ?? []).map((stem) => STEM_ELEMENT[stem]));
  const totalSameElRoots = allHiddenElements.filter((el) => el === regulatorElement).length;

  for (const col of pillars) {
    // 1. 透出天干：年／月／時干直接見調候之神即算有力；
    //    孤立無根的日干本身不算已自調，必須地支有同五行根氣才計入。
    if (targets.has(col.gan)) {
      if (col.key !== "day") {
        hits.push(`${col.label}天干${col.gan}`);
      } else if (totalSameElRoots > 0) {
        hits.push(`日主${col.gan}（地支有根）`);
      }
    }
    // 2. 地支藏干中為本氣且有根：必須在本氣位，且局中另有同五行根氣或透干呼應。
    const mainQi = (HIDDEN[col.zhi] ?? [])[0];
    if (mainQi && targets.has(mainQi)) {
      const revealedSameEl = pillars.some((p) => p.key !== "day" && STEM_ELEMENT[p.gan] === regulatorElement);
      if (revealedSameEl || totalSameElRoots >= 2) {
        hits.push(`${col.label}支本氣${mainQi}`);
      }
    }
  }
  return hits;
}

function strengthFallbackUseful(dayEl: Element, strengthLabel: string): Element[] {
  if (strengthLabel.includes("偏旺") || strengthLabel.includes("旺") || strengthLabel.includes("強")) {
    return [ELEMENT_GENERATES[dayEl], ELEMENT_CONTROLS[dayEl]];
  }
  if (strengthLabel.includes("偏弱") || strengthLabel.includes("弱")) {
    return [ELEMENT_MOTHER[dayEl], dayEl];
  }
  return [];
}

function resolveDrainElements(chart: Chart, finalUseful: Element[]): Element[] {
  const fromChart = (chart.drain ?? []).filter(
    (e): e is Element => Boolean(ELEMENT_DRAIN_STRATEGY[e]) && !finalUseful.includes(e),
  );
  const pool = (["木", "火", "土", "金", "水"] as Element[]).filter((e) => !finalUseful.includes(e));
  return [...new Set([...fromChart, ...pool])].slice(0, 2);
}

function reconcileClimateNoteWithFinal(
  note: string,
  climate: { primaryElement: Element; secondaryElement: Element | null },
  finalUseful: Element[],
  finalDrain: Element[],
): string {
  const candidates = [...new Set([climate.primaryElement, climate.secondaryElement].filter((e): e is Element => Boolean(e)))];
  const conflicting = candidates.filter((e) => finalDrain.includes(e));
  const neutralPrimary = !finalUseful.includes(climate.primaryElement) && !finalDrain.includes(climate.primaryElement);
  const tail: string[] = [];
  if (conflicting.length) {
    tail.push(`惟${elementListZh(conflicting)}在本局屬忌神，只宜作少量調節輔助，不宜多用，主軸仍以最終用神「${elementListZh(finalUseful)}」為準。`);
  }
  if (neutralPrimary) {
    tail.push(`${climate.primaryElement}在本局既非用神亦非忌神，屬中性閒神，只作氣候調節輔助，不列為用神。`);
  }
  return tail.length ? `${note}${tail.join("")}` : note;
}

function resolveYongshenDecision(
  chart: Chart,
  pillars: Pillar[],
  structure: StructureSummary,
  outcome: ReturnType<typeof classifyOutcome>,
  climate: { primaryElement: Element; secondaryElement: Element | null },
  usefulFromChart: Element[],
  strengthLabel: string,
): YongshenDecision {
  const monthBranch = chart.monthBranch;
  const season = seasonFourOf(monthBranch);
  const isWinter = season === "冬";
  const isSummer = season === "夏";
  const targetStems = isWinter ? new Set(["丙", "丁"]) : isSummer ? new Set(["壬", "癸"]) : new Set<string>();
  const regulatorElement: Element | null = isWinter ? "火" : isSummer ? "水" : null;
  const climateRegulatorHits = (isWinter || isSummer) && regulatorElement
    ? findStrongRegulatorHits(pillars, targetStems, regulatorElement)
    : [];
  const hasClimateRegulator = isWinter || isSummer ? climateRegulatorHits.length > 0 : false;

  // 本站採用之取用次序：先看月令定季節旺衰；冬月缺有力丙丁或夏月缺有力壬癸則調候優先；其餘採扶抑優先；最後依格局成敗救應驗證或修正。
  const priority: YongshenPriority = (isWinter || isSummer) && !hasClimateRegulator ? "climate" : "strength";

  let preliminaryUseful: Element[];
  if (priority === "climate" && regulatorElement) {
    const rest = [climate.secondaryElement, ...usefulFromChart].filter(
      (el): el is Element => Boolean(el) && el !== regulatorElement,
    );
    preliminaryUseful = [regulatorElement, ...new Set(rest)].slice(0, 2);
  } else {
    const fallback = strengthFallbackUseful(chart.dayMasterElement, strengthLabel);
    preliminaryUseful = usefulFromChart.length ? [...new Set(usefulFromChart)] : fallback.length ? fallback : [climate.primaryElement];
  }

  // 第 4 步：依《子平真詮》格局成敗救應驗證或修正用神（明示被換掉的元素、新增元素與最終用神）
  let finalUseful = [...preliminaryUseful];
  let structureAdjusted = false;
  let structureCheckNote = "";

  const monthEl = BRANCH_ELEMENT[monthBranch];
  const dayEl = chart.dayMasterElement;
  const outputEl = ELEMENT_GENERATES[dayEl];
  const wealthEl = ELEMENT_CONTROLS[dayEl];
  const sealEl = ELEMENT_MOTHER[dayEl];

  const describeSwap = (before: Element[], after: Element[]) => {
    const removed = before.filter((e) => !after.includes(e));
    const added = after.filter((e) => !before.includes(e));
    return { removed, added };
  };

  if (priority === "climate" && regulatorElement) {
    if (outcome === "broken" && (structure.label === "正官格" || structure.label === "七殺格") && !finalUseful.includes(sealEl) && sealEl !== regulatorElement) {
      finalUseful = [regulatorElement, sealEl];
      const { removed, added } = describeSwap(preliminaryUseful, finalUseful);
      structureAdjusted = removed.length > 0 || added.length > 0;
      structureCheckNote = `再依《子平真詮》核對「${structure.label}」成敗：因局中牽制較重，維持首重調候之${regulatorElement}不變，${removed.length ? `將原本輔助的${elementListZh(removed)}換為` : "輔助順位改納入"}${elementListZh(added)}（印星）以兼顧承接，最終用神定為「${elementListZh(finalUseful)}」。`;
    } else if ((outcome === "broken" || outcome === "rescued") && (structure.label === "正財格" || structure.label === "偏財格") && !finalUseful.includes(outputEl) && outputEl !== regulatorElement) {
      finalUseful = [regulatorElement, outputEl];
      const { removed, added } = describeSwap(preliminaryUseful, finalUseful);
      structureAdjusted = removed.length > 0 || added.length > 0;
      structureCheckNote = `再依《子平真詮》核對「${structure.label}」成敗：財星局帶拉扯，維持調候之${regulatorElement}為首選，${removed.length ? `將原本輔助的${elementListZh(removed)}調整換為` : "輔助順位改納入"}${elementListZh(added)}以協助流通，最終用神定為「${elementListZh(finalUseful)}」。`;
    } else {
      structureCheckNote = `再依《子平真詮》核對「${structure.label}${structure.established ? "" : "方向"}」（${outcomeLabelZh(outcome)}）：與調候首重之${regulatorElement}無衝突，故維持最終用神「${elementListZh(finalUseful)}」，不作修正。`;
    }
  } else {
    if ((outcome === "broken" || outcome === "rescued") && structure.label === "七殺格" && !finalUseful.includes(sealEl)) {
      finalUseful = [sealEl, ...finalUseful.filter((e) => e !== sealEl)].slice(0, 2);
      const { removed, added } = describeSwap(preliminaryUseful, finalUseful);
      structureAdjusted = removed.length > 0 || added.length > 0;
      structureCheckNote = `再依《子平真詮》核對「${structure.label}」成敗：因壓力線需要印星承接，${removed.length ? `將原擬的${elementListZh(removed)}換為` : "改納入"}${elementListZh(added)}（印星）並排入首位，最終用神調整為「${elementListZh(finalUseful)}」。`;
    } else if ((outcome === "broken" || outcome === "rescued") && structure.label === "食神格" && !finalUseful.includes(wealthEl)) {
      finalUseful = [wealthEl, ...finalUseful.filter((e) => e !== wealthEl)].slice(0, 2);
      const { removed, added } = describeSwap(preliminaryUseful, finalUseful);
      structureAdjusted = removed.length > 0 || added.length > 0;
      structureCheckNote = `再依《子平真詮》核對「${structure.label}」成敗：為疏通輸出受抑之象，${removed.length ? `將原擬的${elementListZh(removed)}換為` : "改納入"}${elementListZh(added)}（財星）作引導，最終用神調整為「${elementListZh(finalUseful)}」。`;
    } else if (monthEl && (structure.label === "建祿格" || structure.label === "月刃格") && !structure.established) {
      structureCheckNote = `再依《子平真詮》核對「${structure.label}」：此類同氣月令須配合局中財、官、食傷運用，驗證後維持最終用神「${elementListZh(finalUseful)}」，不另行改動。`;
    } else {
      structureCheckNote = `再依《子平真詮》核對「${structure.label}${structure.established ? "" : "方向"}」（${outcomeLabelZh(outcome)}）：與扶抑參考相符，維持最終用神「${elementListZh(finalUseful)}」，不作修正。`;
    }
  }

  const { removed: replacedElements, added: addedElements } = describeSwap(preliminaryUseful, finalUseful);
  const finalDrain = resolveDrainElements(chart, finalUseful);

  return {
    season,
    priority,
    hasClimateRegulator,
    climateRegulatorHits,
    preliminaryUseful,
    finalUseful,
    finalDrain,
    structureAdjusted,
    replacedElements,
    addedElements,
    structureCheckNote,
  };
}

function sanitizeRemedyForCustomer(text: string, allGods: Set<string>): string {
  let out = text
    .replaceAll("維持月令—格局—病藥—流通—承載的順序，", "判讀上先回到月令與格局穩定度，")
    .replaceAll("不為了湊答案硬指定用神", "現階段順勢維持流通與承載平衡，待歲運出現明確牽動再調整重心")
    .replaceAll("不把「有食傷」直接等同制殺成功", "仍須配合所在位置與根氣是否穩固來看效果")
    .replaceAll("不能把『有食傷』直接等同制殺成功", "仍須配合所在位置與根氣是否穩固來看效果")
    .replaceAll("不把『有路』誤寫成有效流通", "還須視根氣與位置能否真正銜接")
    .replaceAll("不虛構已成立的藥", "未完整前不急著下定論")
    .replaceAll("不為了湊答案", "無須急著套用單一標籤")
    .replaceAll("不強行升格成『七殺成勢』", "因此先當作潛在線索觀察");
  if (!allGods.has("食神")) {
    out = out.replaceAll("食神／傷官", "具體吐秀十神");
  }
  return out;
}

function climateBucketOf(monthBranch: string): ClimateBucket {
  if (monthBranch === "辰" || monthBranch === "丑") return "濕土";
  if (monthBranch === "戌" || monthBranch === "未") return "燥土";
  if (monthBranch === "寅" || monthBranch === "卯") return "春";
  if (monthBranch === "巳" || monthBranch === "午") return "夏";
  if (monthBranch === "申" || monthBranch === "酉") return "秋";
  return "冬";
}

function readyPillars(chart: Chart): Pillar[] {
  return chart.pillars.filter((p) => p.ready !== false && !(chart.timeUnknown && p.key === "time") && Boolean(p.gan) && Boolean(p.zhi));
}

function elementListZh(elements: Element[]): string {
  return [...new Set(elements)].join("、");
}

function elementRelationZh(dayEl: Element, otherEl: Element): string {
  if (dayEl === otherEl) return "與日主同氣（比劫）";
  if (ELEMENT_MOTHER[dayEl] === otherEl) return "生扶日主（印星）";
  if (ELEMENT_GENERATES[dayEl] === otherEl) return "洩秀日主（食傷）";
  if (ELEMENT_CONTROLS[dayEl] === otherEl) return "耗身日主（財星）";
  return "約束日主（官殺）";
}

function cycleTone(ganZhi: string, useful: Element[], drain: Element[]): "support" | "press" | "mixed" | "neutral" {
  const gEl = STEM_ELEMENT[ganZhi[0]];
  const zEl = BRANCH_ELEMENT[ganZhi[1]];
  const gGood = gEl ? useful.includes(gEl) : false;
  const gBad = gEl ? drain.includes(gEl) : false;
  const zGood = zEl ? useful.includes(zEl) : false;
  const zBad = zEl ? drain.includes(zEl) : false;
  const goodCount = Number(gGood) + Number(zGood);
  const badCount = Number(gBad) + Number(zBad);
  if (goodCount > 0 && badCount === 0) return "support";
  if (badCount > 0 && goodCount === 0) return "press";
  if (goodCount > 0 && badCount > 0) return "mixed";
  return "neutral";
}

function cycleToneLabel(tone: ReturnType<typeof cycleTone>): string {
  if (tone === "support") return "助用順行";
  if (tone === "press") return "磨礪內修";
  if (tone === "mixed") return "喜忌互見";
  return "平穩過渡";
}

function describeCycleInfluence(ganZhi: string, useful: Element[], drain: Element[], dayMaster: string): string {
  const gan = ganZhi[0] ?? "";
  const zhi = ganZhi[1] ?? "";
  const gEl = STEM_ELEMENT[gan];
  const zEl = BRANCH_ELEMENT[zhi];
  const gGod = gan ? tenGod(dayMaster, gan) : "";
  const tone = cycleTone(ganZhi, useful, drain);
  const parts: string[] = [];
  if (gEl && gGod) {
    const tag = useful.includes(gEl) ? "偏向喜用" : drain.includes(gEl) ? "偏向忌神" : "屬中性過渡";
    parts.push(`天干${gan}屬${gEl}（${gGod}，${tag}）`);
  }
  if (zEl) {
    const tag = useful.includes(zEl) ? "偏向喜用" : drain.includes(zEl) ? "偏向忌神" : "屬中性過渡";
    parts.push(`地支${zhi}屬${zEl}（${tag}）`);
  }
  const summary =
    tone === "support"
      ? "整體氣勢與原局喜用方向相呼應，推進重點事務時阻力相對較小，適合趁勢累積成果。"
      : tone === "press"
        ? "這段氣勢對原局偏向忌神有所加重，容易覺得要求多或周轉緊，宜重守成、打磨底盤，不宜盲目加碼。"
        : tone === "mixed"
          ? "干支各有利弊、拉鋸並存，代表這段時間同時帶來機遇與調整成本，宜邊做邊核對條件。"
          : "對喜用與忌神的直接牽動不算強烈，屬於常態蓄積與修整架構的平穩階段。";
  return `${parts.join("，")}，判為「${cycleToneLabel(tone)}」。${summary}`;
}

/**
 * Strictly checks which ten-god pairings ACTUALLY exist in the chart.
 * Never mentions an absent ten god (even in a negation) so E1/E2-style errors
 * and misleading pattern labels can never appear.
 */
function verifiedTenGodLinks(
  structure: StructureSummary,
  visibleGods: Set<string>,
  allGods: Set<string>,
): { links: string[]; hasConflict: boolean; hasRescue: boolean } {
  const links: string[] = [];
  const hasSealVisible = visibleGods.has("正印") || visibleGods.has("偏印");
  const hasSealAny = allGods.has("正印") || allGods.has("偏印");
  const hasWealthVisible = visibleGods.has("正財") || visibleGods.has("偏財");
  const hasPeerVisible = visibleGods.has("比肩") || visibleGods.has("劫財");
  let hasConflict = false;
  let hasRescue = false;

  if (structure.supportingPattern) {
    links.push(`第二層可見「${structure.supportingPattern}」`);
    hasRescue = true;
  }

  // Strictly separate 食神 vs 傷官 and 正官 vs 七殺
  if (visibleGods.has("食神") && allGods.has("七殺") && !structure.supportingPattern?.includes("食神制殺")) {
    links.push("天干透食神而局中見七殺，存在以食神制化七殺的觀察條件");
    hasRescue = true;
  }
  if (visibleGods.has("七殺") && hasSealVisible && !structure.supportingPattern?.includes("殺印相生")) {
    links.push("天干同時見七殺與印星，呈現以印承接七殺的路徑");
    hasRescue = true;
  }
  if (visibleGods.has("正官") && hasSealVisible && !structure.supportingPattern?.includes("官殺配印")) {
    links.push("天干正官與印星並見，有利於以原則承接責任與學習");
    hasRescue = true;
  }
  if (visibleGods.has("食神") && hasWealthVisible && !structure.supportingPattern?.includes("食傷生財")) {
    links.push("天干食神與財星呼應，具備以穩定輸出轉化資源的路徑");
    hasRescue = true;
  }
  if (visibleGods.has("傷官") && hasWealthVisible && !structure.supportingPattern?.includes("食傷生財")) {
    links.push("天干傷官與財星呼應，利於把創新與表達導向務實價值");
    hasRescue = true;
  }
  if (visibleGods.has("傷官") && visibleGods.has("正官")) {
    hasConflict = true;
    if (hasWealthVisible) {
      links.push("天干傷官與正官並透，雖易生規範摩擦，但因見財星居中轉換，可借務實成果調和");
      hasRescue = true;
    } else if (hasSealVisible) {
      links.push("天干傷官與正官並透，另得印星相伴，宜以專業依據緩衝鋒芒");
      hasRescue = true;
    } else {
      links.push("天干傷官與正官並透，表達銳度與既有規範容易產生拉扯");
    }
  }
  if (visibleGods.has("偏印") && visibleGods.has("食神")) {
    hasConflict = true;
    if (hasWealthVisible) {
      links.push("天干偏印與食神相遇，思緒易受干擾，所幸見財星約束，務實目標有助拉回節奏");
      hasRescue = true;
    } else {
      links.push("天干偏印與食神並見，易出現靈感與輸出互相牽制的內耗感");
    }
  }
  if (visibleGods.has("正官") && visibleGods.has("七殺")) {
    hasConflict = true;
    links.push("天干正官與七殺同透，責任要求與外部壓力並存，更需釐清優先順序與主次界線");
  }
  if (hasPeerVisible && hasWealthVisible) {
    hasConflict = true;
    if (visibleGods.has("正官") || visibleGods.has("七殺")) {
      links.push("天干比劫與財星並見，資源競爭意味較濃，可借官殺之規範與邊界守住分配秩序");
      hasRescue = true;
    } else if (visibleGods.has("食神") || visibleGods.has("傷官")) {
      links.push("天干比劫與財星並見，競爭與分享並存，宜透過自身專長輸出拉開差異");
      hasRescue = true;
    } else {
      links.push("天干比劫與財星並見，涉及共同利益或人情往來時，務必事前寫明界線");
    }
  }
  if (!links.length && hasSealAny && visibleGods.has("七殺")) {
    links.push("局中印星潛藏而天干見七殺，壓力出現時可借經驗整理與學習沉澱作緩衝");
  }

  return { links, hasConflict, hasRescue };
}

function classifyOutcome(
  structure: StructureSummary,
  directMonthDamage: boolean,
  hasConflict: boolean,
  hasRescue: boolean,
): "clear" | "conditional" | "broken" | "rescued" {
  const remedyReady = structure.remedy.status === "clear";
  const troubled = directMonthDamage || hasConflict;
  if (troubled && (hasRescue || remedyReady)) return "rescued";
  if (troubled && !hasRescue && !remedyReady) return "broken";
  if (structure.established && !troubled && remedyReady) return "clear";
  return "conditional";
}

function outcomeLabelZh(outcome: ReturnType<typeof classifyOutcome>): string {
  if (outcome === "clear") return "成格可用";
  if (outcome === "rescued") return "破而有救";
  if (outcome === "broken") return "牽制較多";
  return "成格有條件";
}

function describeDayBranchRelations(relations: BranchRelation[], dayBranch: string): string {
  const relevant = relations.filter((r) => r.participants.some((p) => p.id === "natal:day"));
  if (!relevant.length) {
    return `日支${dayBranch}在原局地支中未見明顯的刑、沖、合、害或破，夫妻宮環境相對安靜穩定，互動變化多隨個人經營與歲運節奏逐步展開。`;
  }
  // 同一種地支關係涉及多柱時合併為一句，避免重複整段解說。
  const grouped = new Map<string, { kind: string; label: string; others: string[] }>();
  for (const rel of relevant) {
    const key = `${rel.kind}|${rel.label}`;
    const otherLabels = rel.participants
      .filter((p) => p.id !== "natal:day")
      .map((p) => `${p.label ?? ""}${p.branch}`);
    const existing = grouped.get(key);
    if (existing) {
      for (const item of otherLabels) {
        if (!existing.others.includes(item)) existing.others.push(item);
      }
    } else {
      grouped.set(key, { kind: rel.kind, label: rel.label, others: [...otherLabels] });
    }
  }
  const usedKinds = new Set<string>();
  const items = [...grouped.values()].slice(0, 3).map((group) => {
    const sameBranch = group.others.length > 1 && group.others.every((x) => x.at(-1) === group.others[0].at(-1));
    const prefix = sameBranch
      ? `與${group.others.slice(0, -1).map((x) => x.slice(0, -1)).join("、")}、${group.others.at(-1)}形成「${group.label}」`
      : `與${group.others.join("、")}形成「${group.label}」`;
    if (usedKinds.has(group.kind)) return prefix;
    usedKinds.add(group.kind);
    const note = BRANCH_RELATION_NOTE[group.kind] ?? "";
    return `${prefix}——${note}`;
  });
  return `原局日支${dayBranch}並非孤立運作：${items.join("；")}。${grouped.size > 3 ? "其餘地支牽動詳列於結構參考。" : ""}`;
}

function resolveMissingDayunText(chart: Chart): string {
  const missingTime = chart.timeUnknown;
  const missingGender = chart.gender === "unspecified";
  if (missingTime && missingGender) {
    return "這份命盤同時缺少出生時辰與排運方向（乾造／坤造），因此不排定大運，也不捏造任何十年運期。子平法中，起運歲數需由出生時刻與節氣差精算，大運順逆則依年干陰陽與乾造／坤造判定；補齊這兩項資料後，才能看到完整的十年大運推進。";
  }
  if (missingTime) {
    return "這份命盤缺少確切出生時辰，因此時柱、命宮、身宮與十年大運起運皆依法留白，絕不以正午或其他時辰代填，也不捏造大運干支。大運交脫與節氣時刻密切相關，補回出生時辰後即可展開完整大運解讀；現階段先聚焦原局前三柱與流年干支的互動。";
  }
  return "這份命盤未選擇乾造／坤造，因此無法依「陽男陰女順行、陰男陽女逆行」判定大運順逆，本報告將十年大運留白而不強行推測。若想進一步比對大運起伏，請於基本資料補選乾造或坤造後重新排盤；現階段先參考原局結構與當年流年的互動。";
}

function describeAnnualInteractions(
  yearGz: string,
  dayunGz: string | null,
  pillars: Pillar[],
  dayMaster: string,
): string {
  const yStem = yearGz[0] ?? "";
  const yBranch = yearGz[1] ?? "";
  const yEl = STEM_ELEMENT[yStem];
  const yGod = yStem ? tenGod(dayMaster, yStem) : "";
  const focus = TEN_GOD_ANNUAL_FOCUS[yGod] ?? "日常事務重整與基本盤穩固。";
  const specials: string[] = [];

  if (dayunGz && dayunGz === yearGz) {
    specials.push(`流年${yearGz}與當前大運${dayunGz}干支完全相同，形成傳統所稱「歲運併臨」。這代表同類五行能量在該年高度聚集，生活環境或階段角色容易出現明顯重整，本身並非吉凶定論，關鍵在於提前保留緩衝並順勢調整。`);
  } else if (dayunGz) {
    const dStem = dayunGz[0] ?? "";
    const dBranch = dayunGz[1] ?? "";
    if (stemControls(yStem, dStem) && pairHit(yBranch, dBranch, BRANCH_CLASH_PAIRS)) {
      specials.push(`流年${yearGz}與當前大運${dayunGz}形成「天剋地沖」，大框架與當下節奏拉鋸較大，常伴隨環境轉換、任務改組或步調急促，凡重大承諾宜多留確認時間。`);
    } else if (pairHit(yStem, dStem, STEM_COMBINE_PAIRS) && pairHit(yBranch, dBranch, BRANCH_HARMONY_PAIRS)) {
      specials.push(`流年${yearGz}與當前大運${dayunGz}形成天合地合，階段主題容易與當年機會互相呼應，但合也帶牽制，宜核對承諾後再推進。`);
    }
  }

  const clashCols: string[] = [];
  const harmonyCols: string[] = [];
  for (const col of pillars) {
    if (col.ganZhi === yearGz) {
      specials.push(`流年${yearGz}與原局${col.label}干支同字（伏吟），代表${col.label}所涉領域容易被重複檢視。`);
    } else if (stemControls(yStem, col.gan) && pairHit(yBranch, col.zhi, BRANCH_CLASH_PAIRS)) {
      specials.push(`流年${yearGz}與原局${col.label}${col.ganZhi}形成「天剋地沖」，${col.label}代表的互動與節奏波動較顯，宜提前安排備案、避免倉促決策。`);
    } else if (pairHit(yBranch, col.zhi, BRANCH_CLASH_PAIRS)) {
      clashCols.push(`${col.label}${col.zhi}`);
    } else if (pairHit(yBranch, col.zhi, BRANCH_HARMONY_PAIRS)) {
      harmonyCols.push(`${col.label}${col.zhi}`);
    }
  }
  if (clashCols.length) {
    specials.push(`流年地支${yBranch}沖動原局${clashCols.join("、")}，相關日常安排可能出現調整或搬動契機，重在靈活應對。`);
  }
  if (harmonyCols.length) {
    specials.push(`流年地支${yBranch}與原局${harmonyCols.join("、")}相合，相關領域的協調與連結較為順手。`);
  }

  const head = `當前節氣流年為「${yearGz}」（天干${yStem}${yEl ?? ""}透出「${yGod}」），年度主軸多環繞於：${focus}`;
  if (!specials.length) {
    return `${head}本年流年與大運及原局四柱之間，未見劇烈的歲運併臨或天剋地沖，整體更偏向循序推進與穩步校對。`;
  }
  return `${head}${specials.slice(0, 3).join("")}`;
}

function buildNextDayunsLine(dayun: DayunPeriod[], current: DayunPeriod | null, useful: Element[], drain: Element[]): string | null {
  if (!dayun.length) return null;
  const idx = current ? dayun.findIndex((d) => d.startYear === current.startYear && d.ganZhi === current.ganZhi) : -1;
  const upcoming = idx >= 0 ? dayun.slice(idx + 1, idx + 3) : dayun.slice(0, 2);
  if (!upcoming.length) return null;
  const parts = upcoming.map((d) => {
    const tone = cycleToneLabel(cycleTone(d.ganZhi, useful, drain));
    const gEl = STEM_ELEMENT[d.ganZhi[0]] ?? "";
    const zEl = BRANCH_ELEMENT[d.ganZhi[1]] ?? "";
    return `${d.ganZhi}大運（${d.startAge}–${d.endAge}歲，${d.startYear}–${d.endYear}年，氣屬${gEl}${zEl}，傾向${tone}）`;
  });
  return `接續兩步大運前瞻：${parts.join("；")}。大運轉換往往伴隨重心移轉，提前看清下一段氣場有助及早鋪排，但仍應以當下現實條件為準。`;
}

function buildTraditionalReading(chart: Chart): BaziPaidReading {
  const structure = analyzeStructure(chart);
  const pillars = readyPillars(chart);
  const monthPillar = pillars.find((p) => p.key === "month");
  const dayPillar = pillars.find((p) => p.key === "day");
  const dayBranch = dayPillar?.zhi ?? "";
  const monthBranch = chart.monthBranch;
  const dayEl = chart.dayMasterElement;
  const relations = analyzeBranchRelations(natalBranchPoints(chart));

  // Collect exact ten gods present (strictly separating every pair)
  const visibleGods = new Set<string>(
    pillars.filter((p) => p.key !== "day").map((p) => tenGod(chart.dayMaster, p.gan)),
  );
  const allGods = new Set<string>([...visibleGods]);
  for (const p of pillars) {
    for (const h of HIDDEN[p.zhi] ?? []) {
      allGods.add(tenGod(chart.dayMaster, h));
    }
  }

  // Chapter 1: 原局底盤與四柱提要
  const pillarLine = chart.pillars
    .map((p) => (p.ready && !(chart.timeUnknown && p.key === "time") ? `${p.label}${p.ganZhi}（${p.shiShenGan}）` : `${p.label}未定`))
    .join("、");
  const monthHidden = HIDDEN[monthBranch] ?? [];
  const monthHiddenDesc = monthHidden
    .map((stem, idx) => {
      const role = HIDDEN_ROLE_LABELS[idx] ?? "餘氣";
      const god = tenGod(chart.dayMaster, stem);
      const revealed = pillars.filter((p) => p.key !== "day" && p.gan === stem).map((p) => p.label);
      const exp = revealed.length ? `已透於${revealed.join("、")}` : "伏藏支內";
      return `${role}${stem}（${god}，${exp}）`;
    })
    .join("；");
  const threeYuanLine = chart.timeUnknown
    ? `三垣參考方面，胎元為${chart.taiyuan}（依月柱固定推得）；命宮與身宮因出生時辰未定而留白。`
    : `三垣參考方面，胎元${chart.taiyuan}、命宮${chart.minggong}${chart.shengong ? `、身宮${chart.shengong}` : ""}，作為觀察底蘊的輔助線索，主線仍以四柱為準。`;
  const missingTimeBasisNote = chart.timeUnknown
    ? "由於時柱未定，本份命書嚴格只依年、月、日三柱論述結構與性情，凡依賴時柱的細部與大運節奏一律保守標示，不補造假時辰。"
    : "四柱干支已依出生資料排定，閱讀時仍以「原局定結構、大運給背景、流年作觸發」的層次為準。";
  const basisBody = [
    `本造四柱：${pillarLine}。日主「${chart.dayMaster}${dayEl}」，生於${monthBranch}月，${chart.lunarDate}。${missingTimeBasisNote}`,
    `月令${monthBranch}藏干由重至輕為：${monthHiddenDesc}。透干顯示外顯線索，伏藏反映內在蓄積與遇歲運易被引動的面向。`,
    threeYuanLine,
  ];

  // Chapter 2: 月令格局與成敗
  const guide = STRUCTURE_GUIDE[structure.label] ?? STRUCTURE_GUIDE.正官格;
  const directMonthDamage = relations.some((rel) => {
    const involvesMonth = rel.participants.some((p) => p.id === "natal:month");
    return involvesMonth && (rel.kind === "六沖" || rel.kind === "相刑" || rel.kind === "相破");
  });
  const { links, hasConflict, hasRescue } = verifiedTenGodLinks(structure, visibleGods, allGods);
  const outcome = classifyOutcome(structure, directMonthDamage, hasConflict, hasRescue);
  const outcomeLabel = outcomeLabelZh(outcome);
  const outcomeProse =
    outcome === "clear"
      ? guide.clearText
      : outcome === "rescued"
        ? guide.rescuedText
        : outcome === "broken"
          ? guide.brokenText
          : guide.conditionalText;
  const structureNameDisplay = structure.established ? structure.label : `${structure.label}方向`;
  const peerPatternExtra =
    structure.label === "建祿格" || structure.label === "月刃格"
      ? "這類月令屬於日主同氣得令，不直接自帶單一用神，必須配合原局其餘天干地支的疏導、資源與規範來判成敗。"
      : "";
  const linkLine = links.length
    ? `配合透干與藏干的實際配置，盤內可見：${links.join("；")}。`
    : `目前盤面未構成額外的複合格局主線，判讀上以月令${monthPillar?.zhi ?? monthBranch}${structureNameDisplay}自身運作與病藥線索為主。`;
  const sanitizedDisease = sanitizeRemedyForCustomer(structure.remedy.disease, allGods);
  const sanitizedMedicine = sanitizeRemedyForCustomer(structure.remedy.medicine, allGods);
  const structureBody = [
    `依《子平真詮》重月令為綱，本造以月令${monthBranch}主氣${structure.monthMainStem}（${structure.monthTenGod}）立論，定為「${structureNameDisplay}」，完成度「${completionPhrase(structure.completion.label)}」。${structure.established ? guide.establishedNote : guide.directionNote}${peerPatternExtra}`,
    `這一格局${guide.essence}`,
    `成敗與救應呈現「${outcomeLabel}」：${outcomeProse}${linkLine}`,
    `病藥觀察：${sanitizedDisease}；${sanitizedMedicine}${guide.advice}`,
  ];

  // Chapter 3: 日主旺衰、調候與用神（四步取用順序）
  const bucket = climateBucketOf(monthBranch);
  const climate = CLIMATE_TABLE[chart.dayMaster]?.[bucket] ?? CLIMATE_TABLE.甲.春;
  const strengthLabel = clearStrengthLabel(chart);
  const chartUseful = (chart.useful ?? []).filter((e): e is Element => Boolean(ELEMENT_HELP_STRATEGY[e]));
  const yongshenDecision = resolveYongshenDecision(chart, pillars, structure, outcome, climate, chartUseful, strengthLabel);
  const useful = yongshenDecision.finalUseful;
  const finalDrain = yongshenDecision.finalDrain;
  const strengthChecks = `得令${chart.strength.deLing ? "成立" : "不足"}、得地${chart.strength.deDi ? "成立" : "不足"}、得勢${chart.strength.deShi ? "成立" : "不足"}`;

  const regulatorNames = yongshenDecision.season === "冬" ? "丙、丁火" : "壬、癸水";
  const climateSummaryLabel =
    (yongshenDecision.season === "冬" || yongshenDecision.season === "夏") && yongshenDecision.hasClimateRegulator
      ? yongshenDecision.season === "冬"
        ? "冬令偏寒，原局已有火氣暖局"
        : "夏令偏暖，原局已有水氣調劑"
      : climate.climateLabel;
  const climateDetailLine =
    (yongshenDecision.season === "冬" || yongshenDecision.season === "夏") && yongshenDecision.hasClimateRegulator
      ? yongshenDecision.season === "冬"
        ? `雖生於冬月，因原局火氣透出或有根，寒暖已有緩衝；日常宜維持穩定作息與節奏，避免長期陰冷閉塞${finalDrain.includes("火") ? "（惟火在本局屬忌神，無須額外偏重升溫）" : ""}。`
        : `雖生於夏月，因原局水氣透出或有根，燥熱已有緩衝；日常宜留意降溫與休息節奏，避免長時間過度耗熱${finalDrain.includes("水") ? "（惟水在本局屬忌神，調節以適度放鬆為主，不宜過度偏寒）" : ""}。`
      : reconcileClimateNoteWithFinal(climate.note, climate, useful, finalDrain);

  const priorityStepText =
    yongshenDecision.priority === "climate"
      ? `本造生於${yongshenDecision.season}季（${monthBranch}月），檢視${chart.timeUnknown ? "已知前三柱" : "原局四柱"}缺少有力的${regulatorNames}（已透干或本氣有根者），寒暖燥濕偏枯，故判為「調候優先」，用神先取${elementListZh(yongshenDecision.preliminaryUseful)}（調候參考《窮通寶鑑》《滴天髓》）。${climateDetailLine}`
      : yongshenDecision.season === "冬" || yongshenDecision.season === "夏"
        ? `本造生於${yongshenDecision.season}季（${monthBranch}月），但原局已見有力調候之神（${yongshenDecision.climateRegulatorHits.slice(0, 3).join("、")}），寒暖燥濕已有自調基礎，故不判調候優先，改採「扶抑優先」，依旺衰暫取${elementListZh(yongshenDecision.preliminaryUseful)}；調候層面（依《窮通寶鑑》《滴天髓》）僅作輔助觀察。${climateDetailLine}`
        : `本造生於${yongshenDecision.season}季（${monthBranch}月），不屬冬夏偏枯急調之令，故採「扶抑優先」，依旺衰暫取${elementListZh(yongshenDecision.preliminaryUseful)}；調候層面（依《窮通寶鑑》《滴天髓》）作為輔助觀察。${climateDetailLine}`;

  const balanceBody = [
    `第一步先看月令定季節與旺衰：日主${chart.dayMaster}${dayEl}在${monthBranch}月旺衰判為「${strengthLabel}」（${strengthChecks}），藉以衡量承擔壓力與資源的空間。`,
    `第二步檢視調候與扶抑次序：${priorityStepText}`,
    `${yongshenDecision.structureCheckNote}${chart.usefulProvisional ? "（取用建議仍可搭配自身生活感受核對。）" : ""}`,
  ];
  const balanceNotes: PaidReadingNote[] = [
    {
      key: "helps",
      title: `對你有幫助的事（最終用神：${elementListZh(useful)}｜${yongshenDecision.priority === "climate" ? "調候優先" : "扶抑優先"}）`,
      body: `${useful.map((el) => ELEMENT_HELP_STRATEGY[el].actions).join("")}日常色系參考：${useful.map((el) => ELEMENT_HELP_STRATEGY[el].color).join("；")}。`,
    },
    {
      key: "drains",
      title: `容易消耗你的事（忌神提醒：${elementListZh(finalDrain)}）`,
      body: `${finalDrain.map((el) => ELEMENT_DRAIN_STRATEGY[el]).join("")}察覺消耗時，先縮戰線、拉界線更省力。`,
    },
  ];

  // Chapter 4: 日柱性情與夫妻宮
  const stemProfile = DAY_STEM_TEMPERAMENT[chart.dayMaster] ?? DAY_STEM_TEMPERAMENT.甲;
  const dayBranchMainStem = HIDDEN[dayBranch]?.[0] ?? "";
  const dayBranchGod = dayBranchMainStem ? tenGod(chart.dayMaster, dayBranchMainStem) : "比肩";
  const spouseProfile = SPOUSE_PALACE_TEN_GOD[dayBranchGod] ?? SPOUSE_PALACE_TEN_GOD.比肩;
  const stageName = dayBranch ? diShi(chart.dayMaster, dayBranch) : "";
  const stageBrief = TWELVE_STAGE_BRIEF[stageName] ?? "";
  const dayBranchRelationText = describeDayBranchRelations(relations, dayBranch);
  const dayPillarBody = [
    `日柱「${dayPillar?.ganZhi ?? chart.dayMaster}」，日干${chart.dayMaster}象喻${stemProfile.image}，自坐「${stageName}」。${stemProfile.core}優勢：${stemProfile.strength}留意：${stemProfile.blindspot}${stageBrief}`,
    `夫妻宮（日支${dayBranch}）本氣「${dayBranchMainStem}」為「${dayBranchGod}」：${spouseProfile.trait}${spouseProfile.dynamic}建議：${spouseProfile.tip}`,
    `${dayBranchRelationText}關係品質仍取決於持續回應、對等投入與清楚邊界。`,
  ];

  // Chapter 5: 當前大運與流年
  const currentDayun = chart.currentDayun;
  const hasDayun = !chart.timeUnknown && chart.gender !== "unspecified" && chart.dayun.length > 0;
  const timingBody: string[] = [];
  if (!hasDayun) {
    timingBody.push(resolveMissingDayunText(chart));
  } else if (currentDayun) {
    const cycleText = describeCycleInfluence(currentDayun.ganZhi, useful, finalDrain, chart.dayMaster);
    timingBody.push(
      `依出生節氣順逆與三日一歲起運核算，目前正行「${currentDayun.ganZhi}」大運（虛歲${currentDayun.startAge}–${currentDayun.endAge}歲，對應西元${currentDayun.startYear}–${currentDayun.endYear}年）。${cycleText}`,
    );
  } else {
    const first = chart.dayun[0];
    const last = chart.dayun.at(-1);
    const beforeFirst = first && new Date().getFullYear() < first.startYear;
    timingBody.push(
      beforeFirst
        ? `目前尚未進入首步大運（首運「${first.ganZhi}」預計自${first.startYear}年、虛歲${first.startAge}歲開始），現階段以原局基礎與流年節奏為主，暫不強行套用大運論斷。`
        : `目前年份已超出本表所列八步大運區間（末運至${last?.endYear ?? ""}年止），因此不再延伸推估大運干支，僅就原局與當年流年作觀察。`,
    );
  }
  timingBody.push(describeAnnualInteractions(chart.currentYear, hasDayun ? (currentDayun?.ganZhi ?? null) : null, pillars, chart.dayMaster));
  const nextLine = hasDayun ? buildNextDayunsLine(chart.dayun, currentDayun, useful, finalDrain) : null;
  if (nextLine) {
    timingBody.push(nextLine);
  } else if (!hasDayun) {
    const yearEl = STEM_ELEMENT[chart.currentYear[0]] ?? dayEl;
    timingBody.push(`流年天干五行屬${yearEl}，${elementRelationZh(dayEl, yearEl)}。待出生資料補齊並確定大運後，才能完整疊加原局、大運與流年三層節奏；現階段請把這一年視為校對習慣與觀察真實反饋的參考窗。`);
  }

  // Chapter 6: 十神連動與現實調適
  const primaryPracticeGod = structure.monthTenGod !== "未定" ? structure.monthTenGod : "比肩";
  const secondaryStem = pillars.find((p) => p.key !== "day" && p.key !== "month" && tenGod(chart.dayMaster, p.gan) !== primaryPracticeGod);
  const secondaryPracticeGod = secondaryStem ? tenGod(chart.dayMaster, secondaryStem.gan) : dayBranchGod;
  const primaryPractice = TEN_GOD_PRACTICE_GUIDE[primaryPracticeGod] ?? TEN_GOD_PRACTICE_GUIDE.比肩;
  const secondaryPractice = secondaryPracticeGod !== primaryPracticeGod
    ? TEN_GOD_PRACTICE_GUIDE[secondaryPracticeGod] ?? ""
    : "由於其餘顯著十神與月令同氣，代表個人發展更忌分散，宜集中打磨單一核心專長並建立穩健護城河。";
  const firstUsefulEl = useful[0] ?? dayEl;
  const practiceBody = [
    `月令主線「${primaryPracticeGod}」提示：${primaryPractice}配合盤中「${secondaryPracticeGod}」：${secondaryPractice}`,
    `重大取捨可依「${ELEMENT_HELP_STRATEGY[firstUsefulEl].tone}」校對：先比對責任、資源、時間與退出成本，再決定加速或守穩。命書標記結構傾向，結局仍由清醒選擇決定。`,
  ];

  // Closing pure Ziping wellness & pace observation (replaces legacy Western 6th-house section)
  const drainFirst = finalDrain[0] ?? dayEl;
  const bodyStageLines = [
    `依寒暖燥濕看，本造屬「${climateSummaryLabel}」。${ELEMENT_WELLNESS_NOTE[drainFirst]}${chart.timeUnknown ? "時辰未定，此處僅留日常作息與恢復觀察。" : ""}`,
    "五行提醒只觀察壓力、睡眠與恢復，不作疾病診斷；不適持續請就醫評估。",
  ];

  return {
    chapters: [
      { key: "basis", title: "原局底盤與四柱提要", body: basisBody },
      { key: "structure", title: "月令格局與成敗", body: structureBody },
      { key: "balance", title: "日主旺衰、調候與用神", body: balanceBody, notes: balanceNotes },
      { key: "dayPillar", title: "日柱性情與夫妻宮", body: dayPillarBody },
      { key: "timing", title: "當前大運與流年", body: timingBody },
      { key: "practice", title: "十神連動與現實調適", body: practiceBody },
    ],
    bodyStageTitle: "作息與身心負荷提醒",
    bodyStageLines,
    yongshenDecision,
  };
}

function buildEnglishReading(chart: Chart): BaziPaidReading {
  const structure = analyzeStructure(chart);
  const pillars = readyPillars(chart);
  const dayPillar = pillars.find((p) => p.key === "day");
  const dayBranch = dayPillar?.zhi ?? "";
  const monthBranch = chart.monthBranch;
  const bucket = climateBucketOf(monthBranch);
  const climate = CLIMATE_TABLE[chart.dayMaster]?.[bucket] ?? CLIMATE_TABLE.甲.春;
  const usefulFromChart = chart.useful ?? [];
  const visibleGods = new Set<string>(pillars.filter((p) => p.key !== "day").map((p) => tenGod(chart.dayMaster, p.gan)));
  const allGods = new Set<string>([...visibleGods]);
  for (const p of pillars) for (const stem of HIDDEN[p.zhi] ?? []) allGods.add(tenGod(chart.dayMaster, stem));
  const { hasConflict, hasRescue } = verifiedTenGodLinks(structure, visibleGods, allGods);
  const directMonthDamage = analyzeBranchRelations(natalBranchPoints(chart)).some(
    (rel) => rel.participants.some((p) => p.id === "natal:month") && (rel.kind === "六沖" || rel.kind === "相刑" || rel.kind === "相破"),
  );
  const outcome = classifyOutcome(structure, directMonthDamage, hasConflict, hasRescue);
  const strengthLabel = clearStrengthLabel(chart);
  const yongshenDecision = resolveYongshenDecision(chart, pillars, structure, outcome, climate, usefulFromChart, strengthLabel);
  const useful = yongshenDecision.finalUseful;
  const drain = yongshenDecision.finalDrain;
  const hasDayun = !chart.timeUnknown && chart.gender !== "unspecified" && chart.dayun.length > 0;
  const currentDayun = chart.currentDayun;

  const pillarLine = chart.pillars
    .map((p) => (p.ready && !(chart.timeUnknown && p.key === "time") ? `${p.key.toUpperCase()} ${p.ganZhi}` : `${p.key.toUpperCase()} unknown`))
    .join(" · ");

  const timingLines: string[] = [];
  if (!hasDayun) {
    timingLines.push("Because birth time or cycle direction is incomplete, ten-year luck cycles are left blank rather than fabricated. Provide both fields to calculate the exact cycle sequence.");
  } else if (currentDayun) {
    const tone = cycleTone(currentDayun.ganZhi, useful, drain);
    timingLines.push(`Active ten-year luck cycle: ${currentDayun.ganZhi} (${currentDayun.startAge}–${currentDayun.endAge}, ${currentDayun.startYear}–${currentDayun.endYear}), leaning ${tone}.`);
  } else {
    timingLines.push("The current year falls outside the listed eight luck-cycle windows, so this reading focuses on the natal chart and the annual pillar.");
  }
  timingLines.push(`Current solar-term annual pillar: ${chart.currentYear}. Read it alongside the natal pillars as a trigger rather than a fixed verdict.`);

  const enBalanceLine =
    yongshenDecision.priority === "climate"
      ? `Following the site's selection order (month command -> winter/summer missing climate regulator -> balancing -> structure check), seasonal climate takes priority (${useful.join(" / ")}; climate references: Qiong Tong Bao Jian and Di Tian Sui).`
      : `Following the site's selection order, strength balancing takes priority (${useful.join(" / ")}) because the season is not missing its primary climate regulator; climate notes serve as secondary context.`;

  return {
    chapters: [
      {
        key: "basis",
        title: "Natal chart and core overview",
        body: [
          `Pillars: ${pillarLine}. Day Master: ${chart.dayMaster} (${chart.dayMasterElement}), born in the ${monthBranch} month (${chart.lunarDate}).`,
          chart.timeUnknown
            ? "With birth time unknown, only the year, month, and day pillars are interpreted. No placeholder hour pillar is fabricated."
            : `Auxiliary references — Fetal Origin: ${chart.taiyuan}, Life Palace: ${chart.minggong}. These remain low-weight context behind the four pillars.`,
        ],
      },
      {
        key: "structure",
        title: "Month-command structure and outcome",
        body: [
          `Primary structure derived from the month branch main stem ${structure.monthMainStem} (${structure.monthTenGod}): ${structure.label}${structure.established ? "" : " (directional — main stem not revealed on stems)"}. Completion: ${completionPhrase(structure.completion.label)}.`,
          structure.supportingPattern
            ? `Secondary thread verified in the chart: ${structure.supportingPattern}.`
            : "No extra compound pattern label is added beyond the stems and roots actually present.",
          `Remedy check: ${sanitizeRemedyForCustomer(structure.remedy.disease, allGods)} — ${sanitizeRemedyForCustomer(structure.remedy.medicine, allGods)}`,
        ],
      },
      {
        key: "balance",
        title: "Day master strength, climate and useful elements",
        body: [
          `Strength baseline: ${strengthLabel} (season ${chart.strength.deLing ? "supported" : "limited"}, root ${chart.strength.deDi ? "supported" : "limited"}, stems ${chart.strength.deShi ? "supported" : "limited"}).`,
          enBalanceLine,
          yongshenDecision.structureAdjusted
            ? "Structure check (Ziping Zhenquan): refined the secondary useful element to better support the natal outcome."
            : "Structure check (Ziping Zhenquan): confirmed the preliminary direction without adjustment.",
        ],
        notes: [
          { key: "helps", title: `Supportive direction (${useful.join(" / ")})`, body: "Prioritise sustainable routines, clear commitments, and environments that reinforce your carrying capacity." },
          { key: "drains", title: `What tends to drain you (${drain.join(" / ")})`, body: "Watch for overextension, ambiguous boundaries, or looping without a concrete decision deadline." },
        ],
      },
      {
        key: "dayPillar",
        title: "Day pillar temperament and spouse palace",
        body: [
          `Day pillar: ${dayPillar?.ganZhi ?? chart.dayMaster}. Traditional Ziping symbolism reads the day stem as your core approach and the day branch ${dayBranch} as your close-relationship palace, without assuming gender roles.`,
          `Focus on mutual respect, steady follow-through, and clear boundaries rather than fixed labels.`,
        ],
      },
      {
        key: "timing",
        title: "Current luck cycle and annual pillar",
        body: timingLines,
      },
      {
        key: "practice",
        title: "Ten-god dynamics and practical adjustments",
        body: [
          `Turn the chart's structural cues into testable moves: compare responsibility, resource support, time cost, and exit terms before committing to major changes.`,
          "A traditional reading maps tendencies and timing cues; real outcomes still follow concrete choices and feedback.",
        ],
      },
    ],
    bodyStageTitle: "Rest, pace and daily load notes",
    bodyStageLines: [
      "Seasonal balance notes point to daily workload, sleep, and recovery rhythm rather than medical diagnosis.",
      "Persistent or worsening symptoms always call for qualified medical assessment.",
    ],
    yongshenDecision,
  };
}

const EXTRA_HANS_MAP: Array<[string, string]> = [
  ["乾燥", "干燥"],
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
];

function toHans(text: string): string {
  let out = toSimplifiedCustomerText(text);
  for (const [src, dst] of EXTRA_HANS_MAP) out = out.replaceAll(src, dst);
  return out;
}

function simplifyReading(reading: BaziPaidReading): BaziPaidReading {
  const s = toHans;
  return {
    chapters: reading.chapters.map((chapter) => ({
      ...chapter,
      title: s(chapter.title),
      body: chapter.body.map(s),
      ...(chapter.notes
        ? { notes: chapter.notes.map((n) => ({ ...n, title: s(n.title), body: s(n.body) })) }
        : {}),
    })),
    bodyStageTitle: s(reading.bodyStageTitle),
    bodyStageLines: reading.bodyStageLines.map(s),
    yongshenDecision: {
      ...reading.yongshenDecision,
      climateRegulatorHits: reading.yongshenDecision.climateRegulatorHits.map(s),
      structureCheckNote: s(reading.yongshenDecision.structureCheckNote),
    },
  };
}

export function buildBaziPaidReading(chart: Chart, locale: PaidReadingLocale): BaziPaidReading {
  if (locale === "en") return buildEnglishReading(chart);
  const trad = buildTraditionalReading(chart);
  if (locale === "zh-Hans") return simplifyReading(trad);
  return trad;
}
