/**
 * Rule-driven Qizheng Siyu (七政四餘) paid reading generator.
 * Pure Chinese star-destiny tradition (Guolao lineage framing) — zero Bazi, Zi Wei,
 * or Indian astrology terminology, zero fatalistic guarantees, zero internal dev tone.
 */

import type { Locale } from "@/lib/i18n";
import type { SpecialistSection } from "@/lib/specialist-reading";
import { toSimplifiedCustomerText } from "@/lib/report/reading-locale";
import type { QizhengBody, QizhengBodyKey, QizhengResult } from "./engine";
import {
  BODY_TRAIT,
  DIGNITY_BY_BODY,
  DIGNITY_DESC,
  ELEMENT_TEMPERAMENT,
  MANSION_GROUP_TONE,
  MANSION_IMAGE,
  PALACE_SCENE,
  RELATION_MEANING,
  SURPLUS_CO_PALACE_TONE,
} from "./paid-reading-rules";
import {
  BODY_ELEMENT,
  BODY_NAME_ZH,
  computeMansionBoundaries,
  computeQizhengAscendant,
  elementRelationToSelf,
  getBodyDignity,
  locateMansion,
  PALACE_DOMICILE_LORD,
  palaceOfLongitude,
  palaceRelationKind,
  QIZHENG_BRANCHES,
  type MansionBoundary,
  type MansionPlacement,
  type QizhengElement,
  type RelationBucket,
} from "./mansions";
import { getSyncAstronomy, type QizhengAstronomyApi } from "./astronomy";

export type QizhengPaidContext = {
  chart: QizhengResult;
  latitude: number;
  longitude: number;
  timeUnknown?: boolean;
  astronomy?: QizhengAstronomyApi | null;
};

export type QizhengPaidReading = {
  overview: string;
  sections: SpecialistSection[];
  meta: {
    hasLifeDegree: boolean;
    lifePalace: string | null;
    lifeDegreeMansion: string | null;
    lifeDegreeValue: number | null;
    lifeLordKey: QizhengBodyKey | null;
    bodyDegreeMansion: string | null;
    bodyDegreeValue: number | null;
    bodyLordKey: QizhengBodyKey | null;
    boundariesCount: number;
  };
};

const EXTRA_HANS: Array<[string, string]> = [
  ["宮", "宫"], ["餘", "余"], ["計", "计"], ["羅", "罗"], ["氣", "气"],
  ["廟", "庙"], ["陰", "阴"], ["陽", "阳"], ["剋", "克"], ["洩", "泄"],
  ["順", "顺"], ["參", "参"], ["虛", "虚"], ["婁", "娄"], ["畢", "毕"],
  ["張", "张"], ["軫", "轸"], ["緯", "纬"], ["曆", "历"], ["節", "节"],
  ["點", "点"], ["組", "组"], ["體", "体"], ["調", "调"], ["穩", "稳"],
  ["養", "养"], ["變", "变"], ["轉", "转"], ["壓", "压"], ["實", "实"],
  ["處", "处"], ["際", "际"], ["覺", "觉"], ["讓", "让"], ["與", "与"],
  ["為", "为"], ["個", "个"], ["這", "这"], ["會", "会"], ["對", "对"],
  ["來", "来"], ["見", "见"], ["說", "说"], ["長", "长"], ["經", "经"],
  ["時", "时"], ["動", "动"], ["機", "机"], ["開", "开"], ["關", "关"],
  ["準", "准"], ["斷", "断"], ["顯", "显"], ["應", "应"], ["帶", "带"],
  ["進", "进"], ["協", "协"], ["過", "过"], ["達", "达"], ["離", "离"],
  ["斂", "敛"], ["細", "细"], ["靈", "灵"], ["專", "专"], ["學", "学"],
  ["習", "习"], ["積", "积"], ["層", "层"], ["獨", "独"], ["難", "难"],
  ["雙", "双"], ["盤", "盘"], ["書", "书"], ["號", "号"], ["擇", "择"],
  ["檢", "检"], ["核", "核"], ["確", "确"], ["認", "认"], ["頭", "头"],
  ["緒", "绪"], ["緣", "缘"], ["勢", "势"], ["質", "质"], ["邊", "边"],
  ["際", "际"], ["歸", "归"], ["護", "护"], ["顧", "顾"], ["歷", "历"],
];

function toHans(text: string): string {
  let out = toSimplifiedCustomerText(text);
  for (const [src, dst] of EXTRA_HANS) out = out.replaceAll(src, dst);
  return out;
}

function fmtDeg(deg: number): string {
  return `${deg.toFixed(1)}°`;
}

function bodyOf(chart: QizhengResult, key: QizhengBodyKey): QizhengBody {
  return chart.bodies.find((b) => b.key === key) ?? chart.bodies[0];
}

function motionWord(body: QizhengBody): string {
  return body.retrograde ? "逆行" : "順行";
}

function buildLifeSection(
  chart: QizhengResult,
  boundaries: MansionBoundary[],
  ascLon: number | null,
  lifeMansion: MansionPlacement | null,
  lifePalace: string | null,
): string {
  if (ascLon === null || !lifeMansion || !lifePalace) {
    return "因缺少出生時辰，東方上升點無法推算，本卷暫不確立命度與命度主；不依賴時辰的身度、各曜落宿與四餘氣數仍依當日天象照常列出。";
  }
  const lifePalDeg = palaceOfLongitude(ascLon).degree;
  const lord = bodyOf(chart, lifeMansion.lordKey);
  const lordMansion = locateMansion(lord.longitude, boundaries);
  const lordDignity = getBodyDignity(lord.key, lord.palace);
  const rel = palaceRelationKind(lifePalace, lord.palace);
  const relText = rel === "同宮"
    ? "命度主正居命宮，表裡呼應集中，主軸感鮮明"
    : rel === "對宮"
      ? "命度主坐命宮對宮遙照，常透過外部回應與人我互動顯現自身走向"
      : rel === "三合"
        ? "命度主與命宮成三合呼應，資源與步調容易互相接應"
        : rel === "相鄰"
          ? "命度主落在命宮鄰宮，影響偏溫和漸進，多見於日常細節"
          : `命度主居${lord.palace}宮，與命宮相隔較遠，重心分散在不同生活場景`;

  const sameInLife = chart.bodies.filter((b) => !b.virtual && b.palace === lifePalace).map((b) => BODY_NAME_ZH[b.key]);
  const oppIdx = (QIZHENG_BRANCHES.indexOf(lifePalace as (typeof QIZHENG_BRANCHES)[number]) + 6) % 12;
  const oppPalace = QIZHENG_BRANCHES[oppIdx];
  const oppInLife = chart.bodies.filter((b) => !b.virtual && b.palace === oppPalace).map((b) => BODY_NAME_ZH[b.key]);
  const lifeGuardText = sameInLife.length
    ? `命宮內直坐${sameInLife.join("、")}，性格與行事風格多直接受其氣質染色。`
    : oppInLife.length
      ? `命宮無七曜直駐，而對宮${oppPalace}宮坐${oppInLife.join("、")}遙照，對外表現易在互動與處境中被引動。`
      : `命宮與對宮${oppPalace}宮皆無七曜直駐，立身處事更仰賴命度主${lifeMansion.lordLabel}的落宮導引。`;

  const lordHostRel = lordMansion.lordKey === lord.key
    ? `正坐本曜所管宿度，氣機格外純一`
    : (() => {
      const r = elementRelationToSelf(BODY_ELEMENT[lord.key], lordMansion.lordElement);
      const desc = r === "生我" ? `得宿度主${lordMansion.lordLabel}生助`
        : r === "剋我" ? `受宿度主${lordMansion.lordLabel}約束，步調宜穩`
          : r === "我生" ? `氣勢向宿度主${lordMansion.lordLabel}輸洩`
            : r === "我剋" ? `對宿度主${lordMansion.lordLabel}需費神駕馭`
              : `與宿度主${lordMansion.lordLabel}同氣相應`;
      return `該宿由${lordMansion.lordLabel}掌管，${desc}`;
    })();

  return [
    `以出生當刻東方上升點定命宮於${lifePalace}宮 ${fmtDeg(lifePalDeg)}，落${lifeMansion.group}「${lifeMansion.name}宿」${fmtDeg(lifeMansion.degree)}（本宿寬約 ${fmtDeg(lifeMansion.width)}），${MANSION_GROUP_TONE[lifeMansion.group]}；${lifeMansion.name}宿${MANSION_IMAGE[lifeMansion.name] ?? ""}。`,
    `${lifeMansion.name}宿屬${lifeMansion.lordLabel}度，故以${lifeMansion.lordLabel}為本盤命度主，五行歸「${lifeMansion.lordElement}」，${ELEMENT_TEMPERAMENT[lifeMansion.lordElement]}。`,
    `命度主${lifeMansion.lordLabel}落${lord.palace}宮 ${fmtDeg(lord.palaceDegree)}、${lordMansion.name}宿 ${fmtDeg(lordMansion.degree)}，運行呈${motionWord(lord)}，論宮位狀態為「${lordDignity}」，${DIGNITY_DESC[lordDignity]}。`,
    `${lordHostRel}；${relText}，對應「${PALACE_SCENE[lord.palace] ?? lord.palace}」一類處事節奏。${lifeGuardText}`,
  ].join("");
}

function buildBodySection(
  chart: QizhengResult,
  boundaries: MansionBoundary[],
  bodyMansion: MansionPlacement,
  lifeLordKey: QizhengBodyKey | null,
): string {
  const moon = bodyOf(chart, "moon");
  const bodyLord = bodyOf(chart, bodyMansion.lordKey);
  const bodyLordMansion = locateMansion(bodyLord.longitude, boundaries);
  const bodyLordDignity = getBodyDignity(bodyLord.key, bodyLord.palace);
  const moonDignity = getBodyDignity("moon", moon.palace);

  let linkLine = "";
  if (lifeLordKey === null) {
    linkLine = "本盤暫無命度主，內在節奏與對外取捨皆暫以身度主作為主要參照。";
  } else if (lifeLordKey === bodyLord.key) {
    linkLine = `身度主與命度主同為${BODY_NAME_ZH[bodyLord.key]}，外在行事主軸與內在情緒需求走向一致，專注度高，唯慣性亦較集中。`;
  } else {
    const rel = elementRelationToSelf(BODY_ELEMENT[lifeLordKey], BODY_ELEMENT[bodyLord.key]);
    const lifeLord = bodyOf(chart, lifeLordKey);
    const pairPalRel = palaceRelationKind(lifeLord.palace, bodyLord.palace);
    const pairRelText = pairPalRel === "他宮"
      ? `兩星分居${lifeLord.palace}宮與${bodyLord.palace}宮，各司不同面向`
      : `兩星分居${lifeLord.palace}宮與${bodyLord.palace}宮，呈${pairPalRel}呼應`;
    const pairDesc = rel === "生我"
      ? "身度主生助命度主，內心感受多能滋養外在推進"
      : rel === "我生"
        ? "命度主生助身度主，外在投入常會回流到情緒與日常安頓"
        : rel === "剋我"
          ? "身度主對命度主帶檢核壓力，想法與心情偶爾需要多一層折衷"
          : rel === "我剋"
            ? "命度主主導身度主，理性步調較常先行梳理感受"
            : "命度主與身度主五行同類，彼此氣脈相近，易在相似主題反覆著力";
    linkLine = `相較命度主${BODY_NAME_ZH[lifeLordKey]}，${pairDesc}；${pairRelText}。`;
  }

  const sun = bodyOf(chart, "sun");
  const sunMoonRel = palaceRelationKind(sun.palace, moon.palace);
  const sunMoonLine = sunMoonRel === "同宮"
    ? `日月同駐${sun.palace}宮，外在志趣與內在情緒高度疊合，步調集中而鮮明。`
    : sunMoonRel === "對宮"
      ? `太陽居${sun.palace}宮、太陰居${moon.palace}宮，兩曜遙遙相對，外放與內收之間常需留出換氣空間。`
      : sunMoonRel === "三合"
        ? `太陽（${sun.palace}宮）與太陰（${moon.palace}宮）成三合之勢，理智安排與情緒安頓較易互相接應。`
        : sunMoonRel === "他宮"
          ? `太陽居${sun.palace}宮、太陰居${moon.palace}宮，公開角色與私人節奏各有所重。`
          : `太陽居${sun.palace}宮、太陰居${moon.palace}宮，呈${sunMoonRel}呼應，公開角色與私人節奏各有所重。`;

  const bodyLordBrief: Record<typeof bodyLordDignity, string> = {
    入廟: "坐守本位、節奏篤定",
    同氣: "與宮勢合拍、呼應自然",
    得生: "得環境助力、銜接平順",
    洩氣: "付出偏多、回收宜看長線",
    耗力: "需多費心經營、留住餘力",
    受制: "外部框架較明、宜先定界線",
  };
  return [
    `身度以太陰所臨宿位為據：太陰落${moon.palace}宮 ${fmtDeg(moon.palaceDegree)}（${moonDignity}），入${bodyMansion.group}「${bodyMansion.name}宿」${fmtDeg(bodyMansion.degree)}（本宿寬約 ${fmtDeg(bodyMansion.width)}），${bodyMansion.name}宿${MANSION_IMAGE[bodyMansion.name] ?? ""}。`,
    `${bodyMansion.name}宿配${bodyMansion.lordLabel}度，故身度主為${bodyMansion.lordLabel}（五行屬${bodyMansion.lordElement}），現居${bodyLord.palace}宮 ${fmtDeg(bodyLord.palaceDegree)}、${bodyLordMansion.name}宿 ${fmtDeg(bodyLordMansion.degree)}，運行${motionWord(bodyLord)}，狀態為「${bodyLordDignity}」，意指在該宮位${bodyLordBrief[bodyLordDignity]}。`,
    linkLine,
    sunMoonLine,
  ].join("");
}

function buildSevenLuminariesSection(
  chart: QizhengResult,
  boundaries: MansionBoundary[],
  priorMansionNames: Set<string>,
): string {
  const keys: QizhengBodyKey[] = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn"];
  const palaceGroups = new Map<string, string[]>();
  for (const k of keys) {
    const b = bodyOf(chart, k);
    palaceGroups.set(b.palace, [...(palaceGroups.get(b.palace) ?? []), BODY_NAME_ZH[k]]);
  }
  const clusters = [...palaceGroups.entries()]
    .filter(([, list]) => list.length >= 2)
    .map(([p, list]) => `${list.join("、")}同聚${p}宮`);

  const sun = bodyOf(chart, "sun");
  const moon = bodyOf(chart, "moon");
  const mercury = bodyOf(chart, "mercury");
  const venus = bodyOf(chart, "venus");
  const mars = bodyOf(chart, "mars");
  const jupiter = bodyOf(chart, "jupiter");
  const saturn = bodyOf(chart, "saturn");

  const sm = (b: QizhengBody) => locateMansion(b.longitude, boundaries);
  const dig = (b: QizhengBody) => getBodyDignity(b.key, b.palace);
  const motionClause = (b: QizhengBody) => (b.retrograde ? BODY_TRAIT[b.key].retroHint : BODY_TRAIT[b.key].directHint);
  const palScene = (b: QizhengBody) => PALACE_SCENE[b.palace] ?? b.palace;

  const seenMansions = new Set<string>(priorMansionNames);
  const mansionText = (b: QizhengBody) => {
    const mName = sm(b).name;
    if (seenMansions.has(mName)) return `與前文${mName}宿之象彼此呼應`;
    seenMansions.add(mName);
    return `${mName}宿${MANSION_IMAGE[mName] ?? ""}`;
  };
  const starDig = (b: QizhengBody) => DIGNITY_BY_BODY[b.key as keyof typeof DIGNITY_BY_BODY][dig(b)];

  const lines = [
    // 日月雙曜
    `太陽駐${sun.palace}宮 ${fmtDeg(sun.palaceDegree)}，臨${sm(sun).name}宿 ${fmtDeg(sm(sun).degree)}（屬${sm(sun).lordLabel}度，${dig(sun)}），${BODY_TRAIT.sun.theme}；${mansionText(sun)}，${starDig(sun)}，著力於「${palScene(sun)}」。`,
    `太陰駐${moon.palace}宮 ${fmtDeg(moon.palaceDegree)}，臨${sm(moon).name}宿 ${fmtDeg(sm(moon).degree)}（屬${sm(moon).lordLabel}度，${dig(moon)}），${BODY_TRAIT.moon.theme}；${starDig(moon)}，情緒重心落在「${palScene(moon)}」。`,
    // 水金內星
    `水曜司思辨與溝通，落${mercury.palace}宮、${sm(mercury).name}宿 ${fmtDeg(sm(mercury).degree)}（${sm(mercury).lordLabel}度・${motionWord(mercury)}・${dig(mercury)}），${mansionText(mercury)}；${motionClause(mercury)}，${starDig(mercury)}，在「${palScene(mercury)}」處格外善用條理。`,
    `金曜重關係與取捨，居${venus.palace}宮、${sm(venus).name}宿 ${fmtDeg(sm(venus).degree)}（${sm(venus).lordLabel}度・${motionWord(venus)}・${dig(venus)}），${mansionText(venus)}；${motionClause(venus)}，${starDig(venus)}。`,
    // 火木土外星
    `火曜主攻堅推進，現落${mars.palace}宮、${sm(mars).name}宿 ${fmtDeg(sm(mars).degree)}（${sm(mars).lordLabel}度・${motionWord(mars)}・${dig(mars)}），${mansionText(mars)}；${motionClause(mars)}，${starDig(mars)}，對應「${palScene(mars)}」。`,
    `木曜司長線擴展，臨${jupiter.palace}宮、${sm(jupiter).name}宿 ${fmtDeg(sm(jupiter).degree)}（${sm(jupiter).lordLabel}度・${motionWord(jupiter)}・${dig(jupiter)}），${mansionText(jupiter)}；${motionClause(jupiter)}，${starDig(jupiter)}，利於耕耘「${palScene(jupiter)}」。`,
    `土曜守界築基，居${saturn.palace}宮、${sm(saturn).name}宿 ${fmtDeg(sm(saturn).degree)}（${sm(saturn).lordLabel}度・${motionWord(saturn)}・${dig(saturn)}），${mansionText(saturn)}；${motionClause(saturn)}，${starDig(saturn)}，把耐心落在「${palScene(saturn)}」。`,
  ];

  // 七曜落宮之宮主五行分布
  const elCounts: Record<QizhengElement, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  for (const k of keys) {
    const b = bodyOf(chart, k);
    const domLord = PALACE_DOMICILE_LORD[b.palace];
    const el = domLord ? BODY_ELEMENT[domLord] : "土";
    elCounts[el] += 1;
  }
  const sortedEls = (Object.entries(elCounts) as Array<[QizhengElement, number]>).sort((a, b) => b[1] - a[1]);
  const topCount = sortedEls[0][1];
  const topEls = sortedEls.filter(([, c]) => c === topCount).map(([e]) => e);
  const zeroEls = sortedEls.filter(([, c]) => c === 0).map(([e]) => e);
  const topLabel = topEls.length === 1
    ? `以「${topEls[0]}」最集中（占 ${topCount} 曜），${ELEMENT_TEMPERAMENT[topEls[0]]}`
    : `以「${topEls.join("、")}」並列最多（各占 ${topCount} 曜），兼重${topEls.map((e) => ELEMENT_TEMPERAMENT[e].replace(/^著重/, "")).join("，以及")}`;
  const distText = `七曜宮主五行分布${topLabel}${zeroEls.length ? `；無七曜落入「${zeroEls.join("、")}」氣宮位，遇相關情境宜刻意借力` : "；五行宮氣均有落點，取捨相對均衡"}。`;

  if (clusters.length) {
    lines.push(`同宮會聚處見${clusters.join("；")}，聚星所在宮位的生活課題較為醒目。${distText}`);
  } else {
    lines.push(`七曜分布於不同宮位，無多曜擠入同一宮，行事面向相對分散而均衡。${distText}`);
  }

  return lines.join("");
}

function buildFourSurplusSection(chart: QizhengResult, boundaries: MansionBoundary[]): string {
  const surplusKeys = ["ji", "luo", "bei", "ziqi"] as const;
  const seven = chart.bodies.filter((b) => !b.virtual);

  const notes = surplusKeys.map((k) => {
    const b = bodyOf(chart, k);
    const m = locateMansion(b.longitude, boundaries);
    const palIdx = QIZHENG_BRANCHES.indexOf(b.palace as (typeof QIZHENG_BRANCHES)[number]);
    const oppPalace = palIdx >= 0 ? QIZHENG_BRANCHES[(palIdx + 6) % 12] : null;
    const mates = seven.filter((s) => s.palace === b.palace).map((s) => BODY_NAME_ZH[s.key]);
    const oppMates = oppPalace ? seven.filter((s) => s.palace === oppPalace).map((s) => BODY_NAME_ZH[s.key]) : [];
    const tone = SURPLUS_CO_PALACE_TONE[k];
    const mateText = mates.length
      ? `與${mates.join("、")}同宮，${tone.together}`
      : `本宮無七曜直駐，${tone.alone}`;
    const oppText = oppMates.length
      ? `，對宮遙應${oppMates.join("、")}`
      : "";
    const motion = b.key === "ji" || b.key === "luo"
      ? `瞬時${motionWord(b)}`
      : motionWord(b);
    return `${BODY_NAME_ZH[k]}，屬${BODY_TRAIT[k].short}，落${b.palace}宮 ${fmtDeg(b.palaceDegree)}、${m.name}宿 ${fmtDeg(m.degree)}（${m.lordLabel}度），${motion}；${BODY_TRAIT[k].theme}，${mateText}${oppText}。`;
  });

  return `${notes.join("")}四餘屬虛點與餘氣之象，用處在於補足七曜之間的細節層次，並不單獨替代七曜主脈。`;
}

function buildRelationsAndNoteSection(
  chart: QizhengResult,
  boundaries: MansionBoundary[],
  lifePalace: string | null,
  lifeMansion: MansionPlacement | null,
  anchorKey: QizhengBodyKey,
  usedBodyAsAnchor: boolean,
): string {
  const anchorEl = BODY_ELEMENT[anchorKey];
  const anchorBody = bodyOf(chart, anchorKey);
  const buckets: Record<RelationBucket, string[]> = {
    生我: [], 剋我: [], 我剋: [], 我生: [], 同我: [],
  };

  for (const b of chart.bodies) {
    const rel = elementRelationToSelf(anchorEl, BODY_ELEMENT[b.key]);
    buckets[rel].push(BODY_NAME_ZH[b.key]);
  }

  const order: RelationBucket[] = ["生我", "剋我", "我剋", "我生", "同我"];
  const grouped = order
    .map((key) => `${RELATION_MEANING[key].label}：${buckets[key].length ? buckets[key].join("、") : "無"}（${RELATION_MEANING[key].hint}）`)
    .join("；");

  const sameAsLife = lifePalace
    ? chart.bodies.filter((b) => b.palace === lifePalace).map((b) => BODY_NAME_ZH[b.key])
    : [];
  const sameAsAnchor = chart.bodies
    .filter((b) => b.key !== anchorKey && b.palace === anchorBody.palace)
    .map((b) => BODY_NAME_ZH[b.key]);
  const sameMansionAsLife = lifeMansion
    ? chart.bodies
      .filter((b) => locateMansion(b.longitude, boundaries).name === lifeMansion.name)
      .map((b) => BODY_NAME_ZH[b.key])
    : [];

  const highlightParts: string[] = [];
  if (lifePalace) {
    highlightParts.push(
      sameAsLife.length
        ? `入命宮（${lifePalace}宮）者有${sameAsLife.join("、")}`
        : `命宮（${lifePalace}宮）內無曜星直入，宜多看命度主落宮`,
    );
  }
  if (sameMansionAsLife.length) {
    highlightParts.push(`與命度同落${lifeMansion!.name}宿者有${sameMansionAsLife.join("、")}`);
  }
  highlightParts.push(
    sameAsAnchor.length
      ? `與${usedBodyAsAnchor ? "身度主" : "命度主"}${BODY_NAME_ZH[anchorKey]}同宮者有${sameAsAnchor.join("、")}`
      : `${usedBodyAsAnchor ? "身度主" : "命度主"}${BODY_NAME_ZH[anchorKey]}獨居${anchorBody.palace}宮`,
  );

  const strongEn = chart.bodies.filter((b) => !b.virtual && elementRelationToSelf(anchorEl, BODY_ELEMENT[b.key]) === "生我" && ["入廟", "同氣", "得生"].includes(getBodyDignity(b.key, b.palace))).map((b) => BODY_NAME_ZH[b.key]);
  const strongNan = chart.bodies.filter((b) => !b.virtual && elementRelationToSelf(anchorEl, BODY_ELEMENT[b.key]) === "剋我" && ["入廟", "同氣", "得生"].includes(getBodyDignity(b.key, b.palace))).map((b) => BODY_NAME_ZH[b.key]);
  const balanceLine = strongEn.length && strongNan.length
    ? `生我與剋我兩端兼見有力曜星（助勢見${strongEn.join("、")}，制約見${strongNan.join("、")}），推進之際宜同時善用外援並守好邊界。`
    : strongEn.length
      ? `生我之列得${strongEn.join("、")}居廟旺或得生之宮，遇轉折時較易借到資源與支持。`
      : strongNan.length
        ? `剋我之列見${strongNan.join("、")}居有力宮位，規矩與壓力感較鮮明，提前拆解時程更能化阻力為條理。`
        : "生我與剋我皆未見過強的單邊傾斜，整體互動較偏平緩累積。";

  const anchorIntro = usedBodyAsAnchor
    ? `因缺出生時辰無命度，本段改以身度主${BODY_NAME_ZH[anchorKey]}（五行屬${anchorEl}）為「我」衡量十一曜生剋。`
    : `以命度主${BODY_NAME_ZH[anchorKey]}（五行屬${anchorEl}）為「我」，依五行生剋檢視十一曜配置：`;

  const methodNote = "排盤說明：以二十八宿距星定宿界，按出生當日的位置計算並計入歲差，古法曆書的宿度與今盤可能略有差異。計都與羅睺依當日實際運行方向標示順逆，廟旺則依通行宮主入廟口徑作相對參考。";

  return `${anchorIntro}${grouped}。落到本盤位置來看，${highlightParts.join("，")}。${balanceLine}${methodNote}`;
}

function buildTraditionalQizhengPaid(ctx: QizhengPaidContext): QizhengPaidReading {
  const api = ctx.astronomy ?? getSyncAstronomy();
  if (!api) {
    throw new Error("Astronomy Engine is required to compute Qizheng 28-mansion boundaries.");
  }
  const utc = new Date(ctx.chart.utcIso);
  const boundaries = computeMansionBoundaries(api, utc);
  const moon = bodyOf(ctx.chart, "moon");
  const bodyMansion = locateMansion(moon.longitude, boundaries);

  const ascLon = ctx.timeUnknown
    ? null
    : computeQizhengAscendant(utc, ctx.latitude, ctx.longitude);
  const lifePalace = ascLon === null ? null : palaceOfLongitude(ascLon).palace;
  const lifeMansion = ascLon === null ? null : locateMansion(ascLon, boundaries);
  const lifeLordKey = lifeMansion ? lifeMansion.lordKey : null;

  const anchorKey = lifeLordKey ?? bodyMansion.lordKey;
  const usedBodyAsAnchor = lifeLordKey === null;

  const overview = lifeMansion && lifePalace
    ? (() => {
      const lord = bodyOf(ctx.chart, lifeMansion.lordKey);
      const lordMansion = locateMansion(lord.longitude, boundaries);
      const lordDig = getBodyDignity(lord.key, lord.palace);
      const retroCount = ctx.chart.bodies.filter((b) => !b.virtual && b.retrograde).length;
      const surplusInLife = ctx.chart.bodies
        .filter((b) => b.virtual && b.palace === lifePalace)
        .map((b) => BODY_NAME_ZH[b.key]);
      return `本盤命度立於${lifePalace}宮、${lifeMansion.name}宿 ${fmtDeg(lifeMansion.degree)}，命度主為${lifeMansion.lordLabel}（現居${lord.palace}宮 ${lordMansion.name}宿，${lordDig}・${motionWord(lord)}）；身度見太陰臨${bodyMansion.name}宿 ${fmtDeg(bodyMansion.degree)}，身度主為${bodyMansion.lordLabel}。七曜中${retroCount ? `有 ${retroCount} 曜逆行，偏重沉澱校對` : "全數順行，氣機偏明快外展"}${surplusInLife.length ? `；命宮同會四餘${surplusInLife.join("、")}，細節層次尤為鮮明` : ""}。`;
    })()
    : `因缺少出生時辰，本盤暫不立命度；身度見太陰臨${bodyMansion.name}宿 ${fmtDeg(bodyMansion.degree)}，身度主為${bodyMansion.lordLabel}。以下依不仰賴時刻的天象整理身度、七曜、四餘與五行生剋。`;

  const sections: SpecialistSection[] = [
    {
      title: "命度與命度主",
      body: buildLifeSection(ctx.chart, boundaries, ascLon, lifeMansion, lifePalace),
    },
    {
      title: "身度與身度主",
      body: buildBodySection(ctx.chart, boundaries, bodyMansion, lifeLordKey),
    },
    {
      title: "七政落宮落宿與廟旺",
      body: buildSevenLuminariesSection(
        ctx.chart,
        boundaries,
        new Set([lifeMansion?.name, bodyMansion.name].filter((x): x is string => Boolean(x))),
      ),
    },
    {
      title: "四餘入宮入宿",
      body: buildFourSurplusSection(ctx.chart, boundaries),
    },
    {
      title: "生剋關係與排盤說明",
      body: buildRelationsAndNoteSection(ctx.chart, boundaries, lifePalace, lifeMansion, anchorKey, usedBodyAsAnchor),
    },
  ];

  return {
    overview,
    sections,
    meta: {
      hasLifeDegree: lifeMansion !== null,
      lifePalace,
      lifeDegreeMansion: lifeMansion?.name ?? null,
      lifeDegreeValue: lifeMansion?.degree ?? null,
      lifeLordKey,
      bodyDegreeMansion: bodyMansion.name,
      bodyDegreeValue: bodyMansion.degree,
      bodyLordKey: bodyMansion.lordKey,
      boundariesCount: boundaries.length,
    },
  };
}

function buildEnglishQizhengPaid(ctx: QizhengPaidContext): QizhengPaidReading {
  const api = ctx.astronomy ?? getSyncAstronomy();
  if (!api) {
    throw new Error("Astronomy Engine is required to compute Qizheng 28-mansion boundaries.");
  }
  const utc = new Date(ctx.chart.utcIso);
  const boundaries = computeMansionBoundaries(api, utc);
  const moon = bodyOf(ctx.chart, "moon");
  const bodyMansion = locateMansion(moon.longitude, boundaries);
  const ascLon = ctx.timeUnknown ? null : computeQizhengAscendant(utc, ctx.latitude, ctx.longitude);
  const lifePalace = ascLon === null ? null : palaceOfLongitude(ascLon).palace;
  const lifeMansion = ascLon === null ? null : locateMansion(ascLon, boundaries);

  const overview = lifeMansion && lifePalace
    ? `Life degree falls in ${lifePalace} palace, ${lifeMansion.name} mansion (${fmtDeg(lifeMansion.degree)}), ruled by ${lifeMansion.lordKey}. Body degree (Moon) falls in ${bodyMansion.name} mansion (${fmtDeg(bodyMansion.degree)}), ruled by ${bodyMansion.lordKey}.`
    : `Birth time is unknown, so the Life degree is withheld. Body degree (Moon) falls in ${bodyMansion.name} mansion (${fmtDeg(bodyMansion.degree)}), ruled by ${bodyMansion.lordKey}.`;

  const sevenList = ctx.chart.bodies.filter((b) => !b.virtual).map((b) => {
    const m = locateMansion(b.longitude, boundaries);
    return `${b.key}: ${b.palace} ${fmtDeg(b.palaceDegree)}, ${m.name} ${fmtDeg(m.degree)} (${b.retrograde ? "R" : "D"}, ${getBodyDignity(b.key, b.palace)})`;
  }).join("; ");

  const surplusList = ctx.chart.bodies.filter((b) => b.virtual).map((b) => {
    const m = locateMansion(b.longitude, boundaries);
    return `${b.key}: ${b.palace} ${fmtDeg(b.palaceDegree)}, ${m.name} ${fmtDeg(m.degree)} (${b.retrograde ? "R" : "D"})`;
  }).join("; ");

  return {
    overview,
    sections: [
      { title: "Life degree & lord", body: lifeMansion && lifePalace ? `Ascendant in ${lifePalace}, ${lifeMansion.name} ${fmtDeg(lifeMansion.degree)}, lord ${lifeMansion.lordKey}.` : "Withheld because birth time is unknown." },
      { title: "Body degree & lord", body: `Moon in ${moon.palace}, ${bodyMansion.name} ${fmtDeg(bodyMansion.degree)}, lord ${bodyMansion.lordKey}.` },
      { title: "Seven luminaries", body: sevenList },
      { title: "Four surplus points", body: surplusList },
      { title: "Method note", body: "Tropical twelve equal palaces paired with 28 lunar mansions defined by determinative stars at the birth-date ecliptic (precession included; classical almanac degrees may differ slightly)." },
    ],
    meta: {
      hasLifeDegree: lifeMansion !== null,
      lifePalace,
      lifeDegreeMansion: lifeMansion?.name ?? null,
      lifeDegreeValue: lifeMansion?.degree ?? null,
      lifeLordKey: lifeMansion?.lordKey ?? null,
      bodyDegreeMansion: bodyMansion.name,
      bodyDegreeValue: bodyMansion.degree,
      bodyLordKey: bodyMansion.lordKey,
      boundariesCount: boundaries.length,
    },
  };
}

export function buildQizhengPaidReading(ctx: QizhengPaidContext, locale: Locale): QizhengPaidReading {
  if (locale === "en") return buildEnglishQizhengPaid(ctx);
  const trad = buildTraditionalQizhengPaid(ctx);
  if (locale === "zh-Hans") {
    return {
      ...trad,
      overview: toHans(trad.overview),
      sections: trad.sections.map((s) => ({ title: toHans(s.title), body: toHans(s.body) })),
    };
  }
  return trad;
}
