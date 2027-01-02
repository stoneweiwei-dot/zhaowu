/**
 * Pure Parashari Jyotish (BPHS-lineage) rule tables for the paid reading.
 *
 * Guardrails:
 * - Traditional Chinese (Taiwan usage), Parashari terminology only.
 * - Zero Western pop-astrology terms (no 相位/Placidus/元素星座性格), zero Chinese
 *   systems (no 八字/紫微/七政/四化/日主/用神).
 * - Rahu / Ketu keep Indian naming (羅睺／計都); NO exaltation/debilitation judged for nodes.
 * - No unverified classical citations or fabricated chapter numbers.
 * - No internal/developer tone, no fatalistic guarantees or threats (avoid 必/一定/注定/大凶/剋夫/短命).
 */

import type { ClassicalGraha, Graha, ZodiacSign } from "./parashari-engine";

export const SIGN_LORDS: readonly ClassicalGraha[] = [
  "Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
  "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter",
];

export const EXALTATION_SIGN: Record<ClassicalGraha, ZodiacSign> = {
  Sun: 0,     // Aries
  Moon: 1,    // Taurus
  Mars: 9,    // Capricorn
  Mercury: 5, // Virgo
  Jupiter: 3, // Cancer
  Venus: 11,  // Pisces
  Saturn: 6,  // Libra
};

export const DEBILITATION_SIGN: Record<ClassicalGraha, ZodiacSign> = {
  Sun: 6,     // Libra
  Moon: 7,    // Scorpio
  Mars: 3,    // Cancer
  Mercury: 11,// Pisces
  Jupiter: 9, // Capricorn
  Venus: 5,   // Virgo
  Saturn: 0,  // Aries
};

export const OWN_SIGNS: Record<ClassicalGraha, readonly ZodiacSign[]> = {
  Sun: [4],
  Moon: [3],
  Mars: [0, 7],
  Mercury: [2, 5],
  Jupiter: [8, 11],
  Venus: [1, 6],
  Saturn: [9, 10],
};

/** Sign -> classical planet exalted in that sign (used for Neecha Bhanga condition 2). */
export const SIGN_EXALTED_PLANET: Partial<Record<ZodiacSign, ClassicalGraha>> = {
  0: "Sun",
  1: "Moon",
  3: "Jupiter",
  5: "Mercury",
  6: "Saturn",
  9: "Mars",
  11: "Venus",
};

export type DignityState = "入廟" | "本垣" | "落陷" | "中性";

/**
 * Standard Parashari dignity (Rahu/Ketu intentionally return null because
 * lineages disagree on nodal exaltation/debilitation).
 */
export function getParashariDignity(graha: Graha, sign: ZodiacSign): DignityState | null {
  if (graha === "Rahu" || graha === "Ketu") return null;
  if (EXALTATION_SIGN[graha] === sign) return "入廟";
  if (DEBILITATION_SIGN[graha] === sign) return "落陷";
  if (OWN_SIGNS[graha].includes(sign)) return "本垣";
  return "中性";
}

export const DIGNITY_LABEL: Record<DignityState, string> = {
  入廟: "入廟",
  本垣: "本垣",
  落陷: "落陷",
  中性: "力量平穩",
};

export const SIGN_EN = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
] as const;

export const DIGNITY_EN: Record<DignityState, string> = {
  入廟: "exaltation",
  本垣: "own sign",
  落陷: "debilitation",
  中性: "neutral dignity",
};

export const SIGN_ZH = [
  "牡羊", "金牛", "雙子", "巨蟹", "獅子", "處女",
  "天秤", "天蠍", "射手", "摩羯", "水瓶", "雙魚",
] as const;

export const GRAHA_ZH: Record<Graha, string> = {
  Sun: "太陽", Moon: "月亮", Mars: "火星", Mercury: "水星",
  Jupiter: "木星", Venus: "金星", Saturn: "土星",
  Rahu: "羅睺", Ketu: "計都",
};

export const SIGN_TRAIT: readonly string[] = [
  "直進開創、反應明快，講求當機立斷",
  "沉穩務實、重視實質積累與安頓",
  "靈活多思、善於轉換與資訊串接",
  "細膩護持、重視歸屬感與情緒安全",
  "氣度鮮明、追求主導與被看見的擔當",
  "講求秩序、精細校對與實用改善",
  "著重對等協商、比例分寸與關係平衡",
  "專注深挖、耐受高壓且不輕易妥協",
  "視野遠闊、重視信念原則與持續拓展",
  "耐力紮實、講求責任結構與長期成果",
  "重系統理念、群體連結與獨立判斷",
  "包容感受、直覺細微且善於轉圜",
];

export const HOUSE_SCENE: readonly string[] = [
  "自身定位、身體底子與對外起手式",
  "個人資源、言語風格與早年蓄養",
  "勇氣行動、同輩互動與技藝磨練",
  "居住環境、情緒根基與家庭照護",
  "創意表達、學習思辨與長期志趣",
  "日常職責、競爭處理與作息調整",
  "親密伴侶、對等合作與外部往來",
  "深層轉化、共同資源與隱性課題",
  "信念傳承、師長指導與遠行進修",
  "事業責任、社會角色與公開建樹",
  "社群資源、盟友協助與長遠目標",
  "獨處沉澱、遠方發展與奉獻收束",
];

export const GRAHA_THEME: Record<Graha, {
  focus: string;
  strong: string;
  weak: string;
  steady: string;
  dashaFocus: string;
  dashaAction: string;
}> = {
  Sun: {
    focus: "自我擔當、志向與面對權威時的姿態",
    strong: "立場清楚且承擔力足，適合正面接下核心責任",
    weak: "對肯定與規矩敏感，先穩住自我標準再談外在評價",
    steady: "以穩健誠信累積份量，比一時高調更能服眾",
    dashaFocus: "個人定位、長輩權威與社會能見度容易升溫",
    dashaAction: "把精力收斂在能長期代表自己的核心角色上",
  },
  Moon: {
    focus: "情緒安全、生活節奏與對人情的感應",
    strong: "感受細膩且調適力好，能自然照顧自己與身邊人",
    weak: "易受周遭氣氛牽動，先守住睡眠與作息邊界最安穩",
    steady: "憑規律日常與溫和回應，慢慢養出穩定心緒",
    dashaFocus: "居所安排、親情互動與身心恢復成為階段主軸",
    dashaAction: "優先調整日常節律與安心環境，再推重大決定",
  },
  Mars: {
    focus: "行動決斷、邊界捍衛與抗壓執行力",
    strong: "魄力俐落且攻堅速度佳，遇阻力能迅速釐清重點",
    weak: "急迫或壓抑交替出現，宜先拆解步驟再集中發力",
    steady: "維持適度挑戰與清楚分工，能把衝勁轉為耐用產出",
    dashaFocus: "行動加速、競爭情境與邊界確認的議題更為突出",
    dashaAction: "預留冷靜評估空間，把力氣放在真正關鍵的任務",
  },
  Mercury: {
    focus: "分析判斷、文字溝通與資訊整理",
    strong: "思緒清晰且表達準確，擅長梳理複雜規則與數據",
    weak: "資訊過載時易反覆琢磨，以文字清單收束最省心力",
    steady: "重驗證與具體例證，長期累積的專業說服力穩定",
    dashaFocus: "學習進修、合約文書與協作往來頻繁浮上檯面",
    dashaAction: "先核對條款細節與優先順序，避免同時開太多支線",
  },
  Jupiter: {
    focus: "信念方向、指導緣分與長遠培育",
    strong: "眼界寬闊且善於整合資源，能以原則帶動周圍信任",
    weak: "標準與期待偶爾拉得太高，切分成可檢驗的進度更踏實",
    steady: "靠持續學習與誠實合作，一點一滴擴充可用舞台",
    dashaFocus: "進修成長、師友引薦與價值觀重整最易推進",
    dashaAction: "選擇值得長線投入的主題，兼顧理想與現實資源",
  },
  Venus: {
    focus: "伴侶互動、審美取捨與資源調和",
    strong: "待人接物得體圓融，懂得在舒適與原則間取得平衡",
    weak: "為顧全氣氛偶爾委屈自己，提前說清底線反而更長久",
    steady: "重質感與互惠默契，關係與合作皆以穩妥累積見長",
    dashaFocus: "伴侶默契、合夥協商與財務配置成為觀察焦點",
    dashaAction: "釐清彼此期待與對等分工，讓善意建立在清楚條件上",
  },
  Saturn: {
    focus: "耐力紀律、承擔邊界與時間淬鍊",
    strong: "沉著有章法且抗壓穩健，越往長線越見結構厚度",
    weak: "壓力拉長易感拘謹遲緩，將大目標分段推進較易見效",
    steady: "以日常紀律和可驗證進度換取長久安心的底盤",
    dashaFocus: "責任加碼、制度考驗與基礎重整顯著浮現",
    dashaAction: "少求速成，把作息、財務與核心承諾一步步打實",
  },
  Rahu: {
    focus: "跨界渴望、新環境適應與突破舊框的張力",
    strong: "擅長探索未知與捕捉新機會",
    weak: "易被新鮮事物分散",
    steady: "在陌生的賽道上動能鮮明，宜以現實成果作為校準尺",
    dashaFocus: "角色轉換、跨圈嘗試與對未來的企圖明顯升溫",
    dashaAction: "設定階段驗證期限，避免在資訊未明時急著加碼",
  },
  Ketu: {
    focus: "向內抽離、舊習檢視與本質沉澱",
    strong: "洞察細微、能去蕪存菁",
    weak: "容易對外在事務興趣轉淡",
    steady: "重清靜與去繁就簡，擅長放下不再合適的舊包袱",
    dashaFocus: "回顧整理、獨處進修與簡化人際事務的傾向加深",
    dashaAction: "主動替冗餘事務減量，把注意力留給真正重要的核心",
  },
};

export const NAKSHATRA_ZH: Record<string, { zh: string; tone: string }> = {
  Ashwini: { zh: "馬頭宿", tone: "講求起步速度與直接修復" },
  Bharani: { zh: "巴拉尼宿", tone: "擅長承載重量與經歷轉折" },
  Krittika: { zh: "克里蒂卡宿", tone: "帶銳利甄別與去蕪存菁之象" },
  Rohini: { zh: "羅希尼宿", tone: "重視滋養生長與質感安頓" },
  Mrigashira: { zh: "鹿首宿", tone: "抱持好奇心、持續尋索線索" },
  Ardra: { zh: "濕曜宿", tone: "擅於在震盪中清整重啟" },
  Punarvasu: { zh: "重返宿", tone: "具恢復彈性與再整裝能力" },
  Pushya: { zh: "滋育宿", tone: "重穩妥護持與規範累積" },
  Ashlesha: { zh: "蛇曜宿", tone: "洞察幽微、界線與防備感強" },
  Magha: { zh: "先祖宿", tone: "重視傳承分量與角色尊嚴" },
  "Purva Phalguni": { zh: "前福曜宿", tone: "偏好舒適享受與人情溫度" },
  "Uttara Phalguni": { zh: "後福曜宿", tone: "重長約互信與穩健照應" },
  Hasta: { zh: "哈斯塔宿", tone: "善於動手實作與精細調度" },
  Chitra: { zh: "明曜宿", tone: "著重結構美感與精雕細節" },
  Swati: { zh: "獨立風宿", tone: "偏好自主彈性與分散佈局" },
  Vishakha: { zh: "分枝宿", tone: "鎖定長期目標並耐住考驗" },
  Anuradha: { zh: "契合宿", tone: "重視忠誠協作與耐力守信" },
  Jyeshtha: { zh: "長兄宿", tone: "責任意識強、習慣優先把關" },
  Mula: { zh: "根源宿", tone: "喜歡追問根本、拆掉多餘表象" },
  "Purva Ashadha": { zh: "前勝宿", tone: "重視信念推動與長線號召" },
  "Uttara Ashadha": { zh: "後勝宿", tone: "著重原則落地與持久聲望" },
  Shravana: { zh: "傾聽宿", tone: "善於聽懂脈絡並吸收經驗" },
  Dhanishta: { zh: "豐韻宿", tone: "重視節奏感、資源與團隊協作" },
  Shatabhisha: { zh: "百星宿", tone: "偏好獨立思索與保持距離觀察" },
  "Purva Bhadrapada": { zh: "前賢宿", tone: "帶強烈理想性與深刻省察" },
  "Uttara Bhadrapada": { zh: "後賢宿", tone: "沉穩忍耐、善於長線收斂" },
  Revati: { zh: "富足終宿", tone: "包容照拂、擅長圓滿收尾" },
};
