/**
 * Pure Tropical Western Astrology rule tables & Chinese copy for paid readings.
 *
 * Dignity mapping follows the classic Ptolemaic system specified for this volume:
 * - domicile    -> 入廟 (ruler's own sign)
 * - exaltation  -> 曜升 (planet's sign of exaltation)
 * - detriment   -> 落陷 (opposite of domicile)
 * - fall        -> 失勢 (opposite of exaltation)
 * - peregrine   -> 平常 (no essential dignity or debility listed above)
 *
 * Guardrails:
 * - Pure Traditional Chinese (Taiwan usage) in customer copy; zero English labels
 *   or abbreviations (no ASC/MC/domicile/conjunction/Placidus/Whole Sign).
 * - Pure Western astrology only; zero Chinese or Indian astrology or numerology terms.
 * - Zero internal/developer tone, zero fatalistic threats or guarantees.
 * - Avoid the character 「必」 even in compounds so automated checks stay strict.
 */

import type {
  AspectName,
  ClassicalPlanetKey,
  Dignity,
  ElementName,
  HouseSystem,
  ModalityName,
  ModernPlanetKey,
} from "./engine";

export const SIGN_ZH = [
  "牡羊", "金牛", "雙子", "巨蟹", "獅子", "處女",
  "天秤", "天蠍", "射手", "摩羯", "水瓶", "雙魚",
] as const;

export const SIGN_EN = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
] as const;

export const PLANET_ZH: Record<ModernPlanetKey, string> = {
  Sun: "太陽",
  Moon: "月亮",
  Mercury: "水星",
  Venus: "金星",
  Mars: "火星",
  Jupiter: "木星",
  Saturn: "土星",
  Uranus: "天王星",
  Neptune: "海王星",
  Pluto: "冥王星",
};

export const PLANET_EN: Record<ModernPlanetKey, string> = {
  Sun: "Sun",
  Moon: "Moon",
  Mercury: "Mercury",
  Venus: "Venus",
  Mars: "Mars",
  Jupiter: "Jupiter",
  Saturn: "Saturn",
  Uranus: "Uranus",
  Neptune: "Neptune",
  Pluto: "Pluto",
};

export const HOUSE_SYSTEM_ZH: Record<HouseSystem, string> = {
  placidus: "普拉西德制",
  whole: "整宮制",
  equal: "等宮制",
};

export const HOUSE_SYSTEM_EN: Record<HouseSystem, string> = {
  placidus: "Placidus",
  whole: "Whole Sign",
  equal: "Equal",
};

export const ASPECT_ZH: Record<AspectName, string> = {
  conjunction: "合相",
  sextile: "六合",
  square: "刑相",
  trine: "拱相",
  opposition: "沖相",
};

export const ASPECT_EN: Record<AspectName, string> = {
  conjunction: "conjunction",
  sextile: "sextile",
  square: "square",
  trine: "trine",
  opposition: "opposition",
};

export const DIGNITY_ZH: Record<Dignity, string> = {
  domicile: "入廟",
  exaltation: "曜升",
  detriment: "落陷",
  fall: "失勢",
  peregrine: "平常",
};

export const DIGNITY_EN: Record<Dignity, string> = {
  domicile: "domicile",
  exaltation: "exaltation",
  detriment: "detriment",
  fall: "fall",
  peregrine: "peregrine",
};

export const ELEMENT_ZH: Record<ElementName, string> = {
  fire: "火象",
  earth: "土象",
  air: "風象",
  water: "水象",
};

export const MODALITY_ZH: Record<ModalityName, string> = {
  cardinal: "開創",
  fixed: "固定",
  mutable: "變動",
};

export const SIGN_STYLE: readonly string[] = [
  "直率破題、反應敏銳，傾向先行動再微調",
  "沉穩務實、重視手感與可持續的資源累積",
  "靈活善思、喜歡交換觀點並串聯多元線索",
  "重情護持、重視歸屬感與熟悉的安心空間",
  "氣場鮮明、追求真心認同與創造性表達",
  "講求秩序、精細校對並持續改善實際流程",
  "注重比例、善於協商並追求對等合作關係",
  "專注深挖、耐受張力並直面核心利害",
  "視野開闊、追求意義與跨領域的探索空間",
  "講究結構、承擔長線責任並重視實質成果",
  "重獨立思考、看重群體理念與制度革新",
  "感受細微、富有想像力並善於柔性轉圜",
];

export const PLANET_ROLE: Record<ModernPlanetKey, {
  role: string;
  strong: string;
  weak: string;
  steady: string;
}> = {
  Sun: {
    role: "核心意志與自我認同",
    strong: "立場明確、存在感穩健，容易在主場展現帶領力",
    weak: "容易過度在意他人評價或框架，宜先確認自己的價值準則",
    steady: "透過持續選擇與日常承擔，逐步凝聚穩定的自我重心",
  },
  Moon: {
    role: "情緒需求與安全習慣",
    strong: "感受與照護能力自然流暢，面對變動較快找回安頓感",
    weak: "情緒容易受環境拉扯或過度緊繃，宜先顧好作息與邊界",
    steady: "藉由規律生活與真實傾聽，慢慢養出平穩的情緒節奏",
  },
  Mercury: {
    role: "思辨分析與語言表達",
    strong: "思路俐落、拆解精準，善於把複雜資訊化為清楚脈絡",
    weak: "資訊過多時容易反覆盤算或失焦，用清單收斂最省心力",
    steady: "重視實證與來回確認，適合以穩健溝通建立長期信任",
  },
  Venus: {
    role: "情感喜好、審美與資源調和",
    strong: "待人融洽且重視質感，容易在互惠合作中取得平衡",
    weak: "有時為維持和諧而壓低自身需求，提前說清底線更長久",
    steady: "重視實際相處的舒適度與對等交換，關係走得較紮實",
  },
  Mars: {
    role: "行動推進、欲望與防線",
    strong: "決斷俐落、執行有勁，遇阻力能正面推進關鍵突破",
    weak: "衝勁與猶豫容易交替拉扯，宜先排好優先序再集中發力",
    steady: "適合在清楚的規則與目標下穩步攻堅，把力氣花在刀口上",
  },
  Jupiter: {
    role: "視野擴張、信念與成長機會",
    strong: "格局開闊且善於整合資源，容易在學習與協作中獲得助力",
    weak: "預期容易拉得偏高或顧此失彼，切分為階段目標更穩當",
    steady: "憑持續求知與務實判斷，穩步拓寬原本的生活半徑",
  },
  Saturn: {
    role: "現實結構、界線與長期功課",
    strong: "自律穩重、抗壓耐力足，越往長線越見紮實底盤",
    weak: "自我要求容易顯得沉重急促，學會分階段減壓反而走更遠",
    steady: "靠持續修整制度與承諾，慢慢築起可靠的安全結構",
  },
  Uranus: {
    role: "突破慣性與獨立變革",
    strong: "對僵化流程敏銳，容易提出新鮮解法",
    weak: "突如其來的轉向容易拉高不安",
    steady: "在穩固基礎上留出實驗空間，更能收穫靈活度",
  },
  Neptune: {
    role: "直覺想像與消融邊界",
    strong: "審美與共感細緻，適合創意與人文探索",
    weak: "期待與現實間容易起霧，重大決定前先核對事實",
    steady: "將靈感落到具體日常，能兼顧溫柔與清醒",
  },
  Pluto: {
    role: "深層重塑與掌控張力",
    strong: "洞察問題本質並有毅力徹底更新",
    weak: "執著與放手之間張力明顯，宜保留轉圜餘地",
    steady: "透過誠實面對脆弱，逐步換回更真實的掌控感",
  },
};

export const HOUSE_INFO: readonly {
  name: string;
  scene: string;
  rulerHint: string;
}[] = [
  { name: "第 1 宮", scene: "自我形象、身體狀態與人生起手式", rulerHint: "定調個人迎向世界的方式" },
  { name: "第 2 宮", scene: "財務資源、價值衡量與安全蓄養", rulerHint: "牽動收入節奏與自我價值感" },
  { name: "第 3 宮", scene: "日常交流、學習吸收與近距離往來", rulerHint: "影響表達效率與資訊篩選" },
  { name: "第 4 宮", scene: "家庭根基、居住環境與內心歸屬", rulerHint: "關乎情緒恢復與私人基礎" },
  { name: "第 5 宮", scene: "創意作品、熱情投入與情感表達", rulerHint: "點亮喜悅來源與個人風格" },
  { name: "第 6 宮", scene: "日常工作、服務流程與身心節律", rulerHint: "決定耗能方式與長期作息" },
  { name: "第 7 宮", scene: "伴侶關係、一對一合作與公開對等", rulerHint: "塑形互動模式與合作承諾" },
  { name: "第 8 宮", scene: "共享財務、深層信任與轉化課題", rulerHint: "考驗資源分配與界線透明度" },
  { name: "第 9 宮", scene: "長遠信念、高等進修與遠行視野", rulerHint: "牽動世界觀與跨界成長方向" },
  { name: "第 10 宮", scene: "事業位置、社會責任與公共能見度", rulerHint: "反映外部期待與職涯累積" },
  { name: "第 11 宮", scene: "群體盟友、長期願景與社群參與", rulerHint: "帶入團隊資源與未來規劃" },
  { name: "第 12 宮", scene: "獨處沉澱、幕後醞釀與無意識習慣", rulerHint: "提醒休息留白與隱性負荷" },
];

export const RULER_SOURCE_FOCUS: Record<2 | 6 | 7 | 10, string> = {
  2: "個人財務與價值累積",
  6: "日常工作與身心節律",
  7: "伴侶關係與重要合作",
  10: "事業方向與社會角色",
};

export const RULER_DEST_LINK: Record<2 | 6 | 7 | 10, readonly string[]> = {
  2: [
    "錢財與安全感高度繫於個人實力與直接開拓，獨立運作的回報感最強",
    "資源偏好穩健累積與長期經營，對價格、品質與實用度格外講究",
    "收入機會常來自寫作、溝通、教學或靈活的短期合作渠道",
    "財務與家庭、居所或不動產議題相連，安穩的後勤基地能放大蓄財力",
    "資源容易透過創意作品、品牌表現或個人特色被看見並轉換",
    "收入仰賴穩定的專業服務、流程改善與日常技藝累積",
    "財富多與一對一合夥、顧問往來或伴侶共同規劃息息相關",
    "資金配置常涉及共享資源、長期契約、稅務或深層的財務重整",
    "財務成長與進修、跨區發展、出版或專業知識授權連結緊密",
    "收入與社會聲望、職位累積相互帶動，長線表現值得期待",
    "資源常透過社群網絡、團隊專案或共同願景逐步匯聚",
    "財務易出現幕後籌備、隱性支出或彈性遠距收入，宜保留清楚帳務",
  ],
  6: [
    "日常工作與身心狀態直接反映在自身活力上，過度硬撐會先表現在精神與步調",
    "工作模式講求實際產出與穩定節奏，照顧身體也離不開飲食與物質舒適",
    "日常任務常圍繞協調、文書、學習與頻繁溝通，腦力消耗比體力更明顯",
    "工作環境與居家品質息息相關，安靜可控的空間能明顯提升續航力",
    "投入帶有創意或表現感的工作時效率最高，死板重複則容易消磨幹勁",
    "對流程細節與健康作息格外敏感，擅長優化制度，但需防對自己太嚴格",
    "工作常需要大量合作與客戶對接，良好分工能替身心節省許多摩擦",
    "容易承接高壓力或需要深層排錯的工作，宜定期清空情緒負荷",
    "工作常與進修、跨文化交流或長遠規劃重疊，保有視野能避免職業倦怠",
    "日常執行力直接支撐事業高度，但也容易把工作帶離下班界線",
    "重視團隊協作與彈性工具，適合在互助社群裡維持規律的工作節律",
    "身心容易受隱性壓力與睡眠品質牽動，固定留白與離線休息十分關鍵",
  ],
  7: [
    "關係與合作常由自己率先定義節奏，重視對等，也需要保有個體自主空間",
    "伴侶與夥伴關係看重實際承諾、財務穩妥與長久陪伴的踏實感",
    "吸引你的互動離不開順暢對話、想法交流與彼此是否聊得來",
    "親密關係重視家的感覺、情緒照應與彼此能否共同打造安穩生活",
    "關係需要真心欣賞、玩心與被看見的溫度，太公式化的互動難以維持",
    "夥伴相處重視日常分工、實際支援與細水長流的互相照顧",
    "關係本身佔據重要重心，容易反覆練習如何在妥協與底線間找到平衡",
    "一對一關係偏好深度信任與誠實面對，共同財務與隱私界線尤其關鍵",
    "關係與共同學習、遠行視野或價值觀契合度緊密相連",
    "合作夥伴常與事業舞台或社會角色互相映照，看重彼此的責任與方向",
    "伴侶往往從朋友、同好或共同理想中發展，保留自由感更能走得長遠",
    "關係裡容易出現同理過度或界線模糊，把期待說清楚能減少誤會",
  ],
  10: [
    "個人志業與自身形象高度合一，越能走出獨特路線越容易被辨識",
    "事業重視實質價值累積與財務永續，偏好把專業轉化為可衡量的成果",
    "職涯舞台多建立在溝通表達、資訊整合、教學或連結不同圈層的能力上",
    "事業基礎與家庭環境、私人支持或居住領域有關，內外兼顧才走得穩",
    "事業渴望融入創意與個人光彩，帶領風格鮮明的專案特別能發揮",
    "職業聲望靠紮實專業、解決細節問題與穩定交付一步步累積起來",
    "事業成長常藉助關鍵夥伴、公開合約或面對客戶的協商能力",
    "職涯容易接觸資源重整、深度研究、風控或協助他人度過轉折的角色",
    "事業方向與高等進修、國際視野、理念傳播或顧問角色相輔相成",
    "社會責任與長線抱負明確，願意承擔高要求，但也別讓成就感只剩職銜",
    "事業多在社群、團隊平台與創新計畫中展開，同路人的連結是重要推力",
    "職涯帶有幕後策劃、創意醞釀或跨界服務特質，需要安靜空間沉澱方向",
  ],
};

export const ASPECT_STYLE: Record<AspectName, string> = {
  conjunction: "力量重疊放大，互動直接，優點與盲點常同步顯現",
  sextile: "彼此容易支援，只要主動搭橋就能轉成實用助力",
  square: "九十度張力明顯，推進過程需反覆協調摩擦點",
  trine: "自然流通感強，但若缺乏目標也容易停在舒適圈",
  opposition: "分居兩端拉扯，課題在於傾聽對側並取得動態平衡",
};

export const MOON_PHASE_INFO: readonly {
  name: string;
  range: string;
  trait: string;
  advice: string;
}[] = [
  { name: "新月", range: "零至四十五度", trait: "意志與情緒方向貼近，凡事喜歡從零起頭、靠直覺嘗試新路", advice: "給每個新念頭一段實驗期，再決定是否投入長期資源" },
  { name: "娥眉月", range: "四十五至九十度", trait: "在承接舊習與踏出第一步之間拉扯，蓄勢感明顯", advice: "釐清真正想留住的部分，減少無謂的心理拉回" },
  { name: "上弦月", range: "九十至一百三十五度", trait: "外在行動與內在需求常出現摩擦，反而激發解決問題的動力", advice: "把衝擊感化為具體測試，而不是急著否定自我" },
  { name: "盈凸月", range: "一百三十五至一百八十度", trait: "重視修正與打磨，習慣在正式亮相前反覆確認細節", advice: "設定明確的收尾時點，別讓追求周全拖慢節奏" },
  { name: "滿月", range: "一百八十至二百二十五度", trait: "對外在關係與他人回饋格外敏銳，容易在對照中看見自己", advice: "把衝突與差異當作校準鏡子，練習兼顧兩端需求" },
  { name: "虧凸月", range: "二百二十五至二百七十度", trait: "傾向把經驗整理後分享出來，重意義傳遞與實際貢獻", advice: "留意別替他人承擔過多，適時收回注意力整理自己" },
  { name: "下弦月", range: "二百七十至三百一十五度", trait: "善於重檢舊觀念與篩選立場，在內外標準轉換時成長最快", advice: "保留獨立判斷，放下已不符合當下的舊期待" },
  { name: "殘月", range: "三百一十五至三百六十度", trait: "直覺細微、擅長收束與沉澱，在轉場前特別需要留白", advice: "規律安排安靜充電的時段，讓新週期有餘裕展開" },
];

export const TRANSIT_PLANET_THEME: Record<"Jupiter" | "Saturn" | "Uranus" | "Neptune" | "Pluto", {
  keyword: string;
  theme: string;
  caution: string;
}> = {
  Jupiter: {
    keyword: "擴張與學習",
    theme: "放大既有實力與新選項",
    caution: "宜防戰線拉得太寬或低估實際時間成本",
  },
  Saturn: {
    keyword: "檢驗與重整",
    theme: "收斂鬆散處並打實結構",
    caution: "若壓力偏重，宜拆小進度並守住基本作息",
  },
  Uranus: {
    keyword: "變革與突破",
    theme: "鬆動慣性並帶入意外轉折視角",
    caution: "在資訊尚不明朗前保留彈性，避免衝動推翻既有架構",
  },
  Neptune: {
    keyword: "柔化與校準",
    theme: "提升感受力並重看價值邊界",
    caution: "面對合約、合作或重要承諾時，務實核對具體條件",
  },
  Pluto: {
    keyword: "深層汰換",
    theme: "把核心問題推上檯面並徹底更新",
    caution: "強求一步到位容易耗損心力，循序卸下舊執念較穩妥",
  },
};

export const TRANSIT_TARGET_THEME: Record<"Sun" | "Moon" | "Ascendant" | "MC", string> = {
  Sun: "核心目標、自信重心與自我主線",
  Moon: "情緒安全、日常作息與親密依附需求",
  Ascendant: "個人定位、外在姿態與身體節奏",
  MC: "事業舞台、社會角色與長遠志業方向",
};

export const TRANSIT_ASPECT_ACTION: Record<"conjunction" | "square" | "opposition" | "trine", string> = {
  conjunction: "開啟新週期，宜集中資源投入單一重點",
  square: "調整既有結構，正面處理浮現的瓶頸與分工",
  opposition: "權衡內外對照，在自身目標與外部要求間求平衡",
  trine: "順勢整合發揮，把握流通感主動產出並累積成果",
};

export const CLASSICAL_ORDER: readonly ClassicalPlanetKey[] = [
  "Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn",
];
