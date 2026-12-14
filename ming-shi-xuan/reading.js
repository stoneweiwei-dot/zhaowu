import { buildChart } from "../src/lib/bazi/chart";
import { buildPlainChartSummary } from "../src/lib/bazi/plain-summary";
import { analyzeStructure } from "../src/lib/bazi/structure";
import { FEATURED_CITIES, localizeCityHit } from "../src/lib/bazi/cities";
import {
  chartTerm,
  ganzhiLabel,
  pillarName,
} from "../src/lib/bazi/presentation";
import { normalizeZiweiCalendarBirth } from "../src/lib/ziwei/calendar-normalization";
import { buildZiweiCoreChart } from "../src/lib/ziwei/core";
import { ZHAOWU_ZIWEI_CALCULATION_PROFILE as profile } from "../src/lib/ziwei/profiles";
import {
  calculateLifeNumber,
  NUMEROLOGY_PROFILES,
  tx,
} from "../src/lib/numerology";
import prices from "../src/lib/public-report-prices.json";

export const currentPrice = prices.systems.find((s) => s.path === "/").amount;
export const bundle = prices.bundle;
export const cities = (locale) =>
  FEATURED_CITIES.map((city) => localizeCityHit(city, locale).display);
export function calculate({ date, time, city, gender }) {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const civilDate = { year, month, day, hour, minute };
  const chart = buildChart({
    ...civilDate,
    city: FEATURED_CITIES[city],
    gender,
    timeSource: "family-memory",
    timeUnknown: false,
    useTrueSolar: true,
    ziPolicy: "midnight",
    question: "",
    relation: "unset",
  });
  return { civilDate, chart, structure: analyzeStructure(chart) };
}

// Narrative motifs belong to the design layer. Never feed them back into the chart.
const characters = [
  [
    "聽竹",
    "听竹",
    "Bamboo Listener",
    "一枝能直立，也能借風轉身。",
    "一枝能直立，也能借风转身。",
    "Stand tall and still bend with the breeze.",
    "他替人修竹籬。起初每根都紮得一樣緊，一夜春風，籬角反倒折了。後來他在繩結間留了一指空隙，連鄰家的貓也有了回家的路。",
    "他替人修竹篱。起初每根都扎得一样紧，一夜春风，篱角反倒折了。后来他在绳结间留了一指空隙，连邻家的猫也有了回家的路。",
    "He tied every reed tight. One spring gale broke the fence. Next time he left a little give between the knots. Even the neighbour’s cat found its way home.",
  ],
  [
    "拾暉",
    "拾晖",
    "Sun Catcher",
    "照見遠處，也留一盞給自己。",
    "照见远处，也留一盏给自己。",
    "Keep one light for your own way home.",
    "他每晚替渡口點燈。有一回忙到月落，回家的小徑全黑了。此後出門，他總先在窗前留一盞。",
    "他每晚替渡口点灯。有一回忙到月落，回家的小径全黑了。此后出门，他总先在窗前留一盏。",
    "He lit lamps at the ferry each night. Once he worked until moonset and walked home in darkness. Now he lights his own window first.",
  ],
  [
    "守岫",
    "守岫",
    "Hill Keeper",
    "山有定處，路有轉彎。",
    "山有定处，路有转弯。",
    "The hill stays still. The path can turn.",
    "他守著山腰一方茶寮，習慣把水缸裝滿。雨季來前，他第一次空出半缸。次晨煮茶，客人都說嘗到了昨夜的雨。",
    "他守着山腰一方茶寮，习惯把水缸装满。雨季来前，他第一次空出半缸。次晨煮茶，客人都说尝到了昨夜的雨。",
    "At his hillside tea house he always filled the water jar. One evening he left it half empty. In the morning every guest tasted the night’s rain.",
  ],
  [
    "裁雲",
    "裁云",
    "Cloud Cutter",
    "識得分寸，便知何處收筆。",
    "识得分寸，便知何处收笔。",
    "A good line knows where to end.",
    "他畫鶴，最費工夫的是羽尖。某天一隻真鶴掠過窗前，他擱下筆。畫裡那一小片空白，恰好容得下風。",
    "他画鹤，最费工夫的是羽尖。某天一只真鹤掠过窗前，他搁下笔。画里那一小片空白，恰好容得下风。",
    "Painting a crane, he spent hours on its wingtips. A real crane flew past and he set down his brush. The gap he left was just wide enough for wind.",
  ],
  [
    "觀瀾",
    "观澜",
    "Tide Reader",
    "水知深淺，舟有去時。",
    "水知深浅，舟有去时。",
    "Read the water, then choose a moment to cross.",
    "他在江邊記下三十日潮痕，只為選一個好日子渡江。船家笑著遞來竹篙。那天，他在冊末添了一行，記的是對岸的花。",
    "他在江边记下三十日潮痕，只为选一个好日子渡江。船家笑着递来竹篙。那天，他在册末添了一行，记的是对岸的花。",
    "He marked the tide for thirty days, waiting to cross. The boatman handed him a pole. That evening his last entry described flowers on the far bank.",
  ],
];
export function translate(result, locale, t) {
  const { chart: c, structure: s } = result;
  const term = (x) => chartTerm(x, locale);
  const theme = "木火土金水".indexOf(c.dayMasterElement);
  const motif = characters[theme];
  const hans = {
    銳: "锐",
    顏: "颜",
    燒: "烧",
    樹: "树",
    曬: "晒",
    紅: "红",
    乾: "干",
    黃: "黄",
    燭: "烛",
    膩: "腻",
    礦: "矿",
    廣: "广",
  };
  const plain = Object.fromEntries(
    buildPlainChartSummary(c, locale).map((item) => [
      item.key,
      locale === "zh-Hans"
        ? [...item.body].map((x) => hans[x] || x).join("")
        : item.body,
    ]),
  );
  const pillars = c.pillars.map((p) => [
    pillarName(p.key, locale),
    ganzhiLabel(p.ganZhi, locale),
  ]);
  const root = term(s.monthMainStem),
    relation = term(s.monthTenGod);
  const basis = t(
    `日主為${term(c.dayMaster)}，月令${term(c.monthBranch)}，主氣${root}，與日主的關係為${relation}。`,
    `日主为${term(c.dayMaster)}，月令${term(c.monthBranch)}，主气${root}，与日主的关系为${relation}。`,
    `The Day Master is ${term(c.dayMaster)}. The month branch ${term(c.monthBranch)} carries ${root} as its main stem. Their relationship is read as ${relation}.`,
  );
  const exposure = s.established
    ? t(
        "主氣在其餘天干也可見，立格依據較清楚。",
        "主气在其余天干也可见，立格依据较清楚。",
        "The main stem also appears among the other visible stems, supporting this pattern.",
      )
    : t(
        "主氣未透出其餘天干，只先看格局方向。",
        "主气未透出其余天干，只先看格局方向。",
        "The main stem does not appear among the other visible stems. Treat this pattern as tentative.",
      );
  const steps = [plain.nature, plain.decade || plain.energy, plain.inner];
  return {
    theme,
    name: t(...motif.slice(0, 3)),
    verse: t(...motif.slice(3, 6)),
    story: t(...motif.slice(6)),
    plain,
    pillars,
    basis,
    exposure,
    steps,
    day: term(c.dayMaster),
    relation,
    cycles: c.dayun.map((d) => [
      d.startYear + "–" + d.endYear,
      ganzhiLabel(d.ganZhi, locale),
      d.current,
    ]),
  };
}

// Requested only when the reader opens a deeper preview. Secondary sources never gate the free text.
export function supporting({ civilDate }, locale, t) {
  const { year, month, day } = civilDate;
  const n = calculateLifeNumber(year, month, day).number;
  const profileName = tx(locale, NUMEROLOGY_PROFILES[n].name);
  let palace = t("無法核對，暫留白", "无法核对，暂留白", "Unavailable");
  try {
    const norm = normalizeZiweiCalendarBirth({
      civilDate,
      timeConfidence: "certain",
      profile: { ...profile.calendar, id: profile.id },
    });
    if (norm.coreInput) {
      const zi = buildZiweiCoreChart(norm.coreInput, {
        mutagenProfile: profile.mutagen,
        kuiYueProfile: profile.kuiYue,
      });
      palace = chartTerm(zi.soulPalace, locale);
    }
  } catch {
    /* No inferred palace. */
  }
  return [
    t("紫微命宮", "紫微命宫", "Zi Wei life palace") + " · " + palace,
    t("生命靈數", "生命灵数", "Life path") + " · " + n + " / " + profileName,
  ];
}
// Pair a practical question with a relationship already identified by the core.
export function practice(result, t) {
  const god = result.structure.monthTenGod;
  if (["正印", "偏印"].includes(god))
    return t(
      "先學再做，還是先做再學？回看一項擱置的計畫，分清缺的是資料，還是一次小試。",
      "先学再做，还是先做再学？回看一项搁置的计划，分清缺的是资料，还是一次小试。",
      "Learn first or try first? Revisit a stalled project. Do you need more information, or one small experiment?",
    );
  if (["比肩", "劫財"].includes(god))
    return t(
      "一起做事時，哪些決定需要共識？下次動手前，先各自寫下答案，再對照差異。",
      "一起做事时，哪些决定需要共识？下次动手前，先各自写下答案，再对照差异。",
      "Which choices need agreement? Write your answers separately before your next collaboration, then compare.",
    );
  if (["食神", "傷官"].includes(god))
    return t(
      "有好點子時，你先說明原理，還是先做出小樣？下次拿一份草稿給人看，記下對方最先問的問題。",
      "有好点子时，你先说明原理，还是先做出小样？下次拿一份草稿给人看，记下对方最先问的问题。",
      "When an idea comes, do you explain it or make a sample? Show someone a rough draft and note the first question they ask.",
    );
  if (["正財", "偏財"].includes(god))
    return t(
      "看一眼上週的行程，花最多時間的事，也是你最重視的事嗎？挑一個時段重新分配。",
      "看一眼上周的行程，花最多时间的事，也是你最重视的事吗？挑一个时段重新分配。",
      "Look at last week. Did your most time-consuming task matter most to you? Reassign one block of time.",
    );
  return t(
    "最近一次趕期限，哪些要求來自別人，哪些是自己加上的？找對方核實一項。",
    "最近一次赶期限，哪些要求来自别人，哪些是自己加上的？找对方核实一项。",
    "Recall your last deadline. Which requirements came from others, and which did you add yourself? Verify one with a colleague.",
  );
}
export function patternNotes({ chart, structure }, locale, t) {
  const terms = t(
    ["六合", "六沖", "六害", "相破", "相刑", "自刑", "三合", "三會"],
    ["六合", "六冲", "六害", "相破", "相刑", "自刑", "三合", "三会"],
    [
      "Pairing",
      "Clash",
      "Harm",
      "Break",
      "Penalty",
      "Self-penalty",
      "Trine",
      "Seasonal meeting",
    ],
  );
  const kind = ["六合", "六沖", "六害", "相破", "相刑", "自刑", "三合", "三會"];
  const pairs = structure.branchRelations.map(
    (rel) =>
      terms[kind.indexOf(rel.kind)] +
      " · " +
      rel.branches.map((x) => chartTerm(x, locale).split(" · ")[0]).join(" / "),
  );
  const visible = chart.pillars
    .filter((p) => p.key !== "day")
    .map(
      (p) =>
        pillarName(p.key, locale) + " · " + chartTerm(p.shiShenGan, locale),
    );
  return { visible, pairs };
}
