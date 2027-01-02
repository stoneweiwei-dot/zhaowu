/**
 * Pure Dharma One-Palm (達摩一掌經) rule tables & Traditional Chinese copy.
 *
 * Guardrails:
 * - Pure Dharma One-Palm terminology only (十二支、十二星曜、六道、年／月／日／時四宮).
 * - Zero BaZi / Ziwei / Qizheng / Western / Indian / Numerology terms.
 * - Attribution rule: verses are strictly labeled as 「傳統口訣」; NEVER fabricate
 *   book titles or chapter numbers.
 * - Zero English letters or abbreviations in Chinese customer copy.
 * - Zero internal/developer tone, zero fatalistic threats or guarantees (never use
 *   「必」「一定」「注定」「大凶」「剋親」「災厄必至」「孤老終生」).
 */

import type { DaoName, PalmPalace } from "@/lib/core/types";

export type PalmStageKey = PalmPalace["key"];

export const DAO_ORDER: readonly DaoName[] = [
  "佛道", "仙道", "人道", "修羅道", "鬼道", "畜生道",
];

export const DAO_SHORT_ZH: Record<DaoName, string> = {
  佛道: "佛",
  仙道: "仙",
  人道: "人",
  修羅道: "修羅",
  鬼道: "鬼",
  畜生道: "畜生",
};

export const DAO_SHORT_EN: Record<DaoName, string> = {
  佛道: "Buddha",
  仙道: "Immortal",
  人道: "Human",
  修羅道: "Asura",
  鬼道: "Ghost",
  畜生道: "Animal",
};

export const DAO_EN: Record<DaoName, string> = {
  佛道: "Buddha realm",
  仙道: "Immortal realm",
  人道: "Human realm",
  修羅道: "Asura realm",
  鬼道: "Ghost realm",
  畜生道: "Animal realm",
};

export const BRANCH_EN: Record<string, string> = {
  子: "Zi", 丑: "Chou", 寅: "Yin", 卯: "Mao",
  辰: "Chen", 巳: "Si", 午: "Wu", 未: "Wei",
  申: "Shen", 酉: "You", 戌: "Xu", 亥: "Hai",
};

export const STAR_EN: Record<string, string> = {
  子: "Noble Grace", 丑: "Adversity", 寅: "Authority", 卯: "Breaking",
  辰: "Strategy", 巳: "Scholarship", 午: "Fortune", 未: "Journey",
  申: "Solitude", 酉: "Edge", 戌: "Craft", 亥: "Longevity",
};

export const STAR_CORE_EN: Record<string, string> = {
  子: "clarity, learning and thoughtful care for others",
  丑: "sensitivity to strain and quiet endurance",
  寅: "ownership, structure and decisive direction",
  卯: "resilience through rupture and rebuilding",
  辰: "sharp strategic reading and strong boundaries",
  巳: "scholarship, aesthetics and clear expression",
  午: "warm generosity and steady goodwill",
  未: "adaptability, movement and practical support",
  申: "lucid independence and deep focus",
  酉: "clean judgment, precision and swift action",
  戌: "high craft standards and self-reliance",
  亥: "calm recovery, empathy and long-horizon thinking",
};

export const STAGE_LABEL_ZH: Record<PalmStageKey, { palace: string; life: string; focus: string }> = {
  year: { palace: "年宮", life: "前四世", focus: "原生根基與幼年氛圍" },
  month: { palace: "月宮", life: "前三世", focus: "早年成長節奏與人群互動" },
  day: { palace: "日宮", life: "前二世", focus: "中年行事核心與親密合作" },
  time: { palace: "時宮", life: "前一世", focus: "最近一世起手慣性與晚景收束" },
};

export const STAGE_LABEL_EN: Record<PalmStageKey, string> = {
  year: "Year palace (4th prior life)",
  month: "Month palace (3rd prior life)",
  day: "Day palace (2nd prior life)",
  time: "Hour palace (most recent prior life)",
};

export const PALM_STAR_RULES: Record<string, {
  star: string;
  dao: DaoName;
  verse: string;
  core: string;
  practice: string;
  stageReading: Record<PalmStageKey, string>;
}> = {
  子: {
    star: "天貴星",
    dao: "佛道",
    verse: "天貴紫垣星，人人不可輕；聰明兼富貴，一世足豐榮。",
    core: "重清明與學習，心懷善意且願意提攜他人",
    practice: "讓善意帶著清楚原則，避免過度替別人吸收情緒",
    stageReading: {
      year: "幼年氛圍裡常帶讀書、守禮與被期待懂事的氣味，學得快也早早懂得看分寸。",
      month: "早年走進群體時，擅長靠條理、誠信與教養贏得信任，常被託付需要細心的差事。",
      day: "中年做決定重視正道與體面，合作關係偏好彼此尊重、言出有信的互動方式。",
      time: "最近一世留下的起手習慣是先講道理再行動，晚景適合把所學化為安穩傳承。",
    },
  },
  丑: {
    star: "天厄星",
    dao: "鬼道",
    verse: "天厄多憂煎，勞心又費力；先苦後甘來，堅心渡難關。",
    core: "對壓力與細節匱乏敏感，耐得住長期磨練",
    practice: "把警惕用在提早準備，別把承擔勞苦當成唯一安全感",
    stageReading: {
      year: "原生環境裡多見務實操勞或早熟體諒，讓你很小就懂得留意資源是否足夠。",
      month: "早年摸索容易先碰到慢熱與阻力，反倒磨出能扛重擔、在緊繃裡保持清醒的耐力。",
      day: "中年處理難題時格外警覺，容易在合作裡悄悄先補位，提醒自己留出喘息空間。",
      time: "最近一世帶來的慣性是未雨綢繆、遇事先想最壞可能，晚景宜學會適度鬆手。",
    },
  },
  寅: {
    star: "天權星",
    dao: "人道",
    verse: "天權掌樞機，號令能服人；善用成大器，妄用反自傷。",
    core: "有主見與擔當，慣在混亂中迅速抓出秩序",
    practice: "區分帶領與包攬，把選擇權還給同行的人",
    stageReading: {
      year: "幼年便有自己的主意與骨氣，在家庭或師長眼前常展現想把事情管好的企圖。",
      month: "青年進入團體容易被推向統籌位置，擅長分派工作、推進進度與守住目標。",
      day: "中年處事講究效率與權責清楚，關係裡宜多聽對方步調，少把關心變成指導。",
      time: "最近一世留下的慣性是習慣站出來扛局面，晚景若懂得退一步成全他人更從容。",
    },
  },
  卯: {
    star: "天破星",
    dao: "畜生道",
    verse: "天破主耗散，破後方能立；韌性在重建，莫戀已碎局。",
    core: "直面變動與重新開始的韌性強，能從碎局再起身",
    practice: "看懂何時該停損換路，別讓重複消耗取代真正的整理",
    stageReading: {
      year: "早年環境或家計偶有起伏，養出你比同齡人更早適應變動的求生彈性。",
      month: "青年歷程不愛照舊路走，常在推翻舊方法後才真正找準自己的專長方向。",
      day: "中年面對關係或合作變化時能快速重整，但需留意別在氣頭上輕易推翻累積。",
      time: "最近一世帶來的慣性是遇事想立刻打掉重練，晚景宜練習修補而非次次重來。",
    },
  },
  辰: {
    star: "天奸星",
    dao: "修羅道",
    verse: "天奸主機變，計謀百出全；善用成大器，妄用惹愆尤。",
    core: "看局快、判斷鋒利，面對複雜規則懂得靈活應對",
    practice: "把敏銳度留給拆解問題，少把日常互動當成攻防戰",
    stageReading: {
      year: "原生環境教會你觀察眼神與利害，早早練就靠頭腦保護自己的習慣。",
      month: "早年進入競爭場合反應靈敏，懂得借勢與盤算，但不喜被空洞規矩約束。",
      day: "中年做事講究策略與邊界，合作時先把規則攤開說透，最能免去多餘猜忌。",
      time: "最近一世留下的起手慣性是先防備再交心，晚景若能慢慢卸下戒備更見安穩。",
    },
  },
  巳: {
    star: "天文星",
    dao: "仙道",
    verse: "天文主才學，筆下生光華；技藝能立身，心思宜落地。",
    core: "重知識、審美與靈感，擅長把感受化為清晰表達",
    practice: "給好點子訂出完成期限，讓才情化為看得到的實績",
    stageReading: {
      year: "幼年氣質偏愛閱讀、想像或靜心觀察，容易靠才藝與聰慧獲得長輩青睞。",
      month: "青年時期在學習、創作與文字表達上頗有靈氣，挑選能深耕的領域最見長處。",
      day: "中年重視心靈共鳴與審美品質，在合作裡需要被理解想法，而非只談瑣碎產出。",
      time: "最近一世帶來的慣性是遇事先往內思考找脈絡，晚景宜維持創作與分享讓心氣流通。",
    },
  },
  午: {
    star: "天福星",
    dao: "佛道",
    verse: "天福主厚澤，慷慨能照人；惜福方綿長，過享反折福。",
    core: "溫厚慷慨、重視和氣，常能帶動身邊人的善意回流",
    practice: "珍惜資源並保有節制，別用無條件付出交換安心",
    stageReading: {
      year: "幼年氛圍相對溫和有照應，容易感受到長輩庇護，也養成樂於分享的性子。",
      month: "早年人緣與協助運多從厚道而來，擅長替團隊緩衝氣氛、凝聚彼此好感。",
      day: "中年處事講究體恤與長遠情誼，但需留意別因顧全和氣而拖延該立的界線。",
      time: "最近一世留下的慣性是總想先把人照顧妥當，晚景守住惜福與簡樸更能長久。",
    },
  },
  未: {
    star: "天驛星",
    dao: "鬼道",
    verse: "天驛主遷動，奔走為他人；適應是本事，莫讓自己無家。",
    core: "適應環境與機動配合能力強，常在變動裡替人補位",
    practice: "奔忙之餘先替自己留一個固定錨點與休息角落",
    stageReading: {
      year: "幼年多見搬遷、換校或家人忙碌往返，練就你不怕陌生環境的適應力。",
      month: "青年階段常在外奔走、轉換跑道或支援他人需求，眼界也因此在移動中拉開。",
      day: "中年行事重協調與服務，關係裡容易主動遷就，記得問自己真正想停在哪裡。",
      time: "最近一世帶來的慣性是閒不下來、總想先替眾人跑腿，晚景宜培養安居與慢活。",
    },
  },
  申: {
    star: "天孤星",
    dao: "人道",
    verse: "天孤主獨立，分析能入微；專注成一家，疏離是代價。",
    core: "獨立清醒、能長時間專注鑽研，擅長看穿細微盲點",
    practice: "在獨處深耕之外，刻意保留穩定且真誠的交流窗口",
    stageReading: {
      year: "早年習慣自己消化心事，不太吵鬧，卻對周遭事情有很清楚的判斷。",
      month: "青年摸索期不愛盲從團體，寧願靠單點深度與專業工夫建立自己的位置。",
      day: "中年行事冷靜克制，合作與伴侶關係重視互不干擾的空間與理性溝通。",
      time: "最近一世留下的慣性是凡事寧願自己來，晚景適度接受旁人善意反而更自在。",
    },
  },
  酉: {
    star: "天刃星",
    dao: "畜生道",
    verse: "天刃主決斷，鋒利能成事；剛烈宜有度，傷人先傷己。",
    core: "下手俐落、講求精準與效率，遇拖延容易果斷收尾",
    practice: "先確認情境再出招，讓鋒利成為技術而非情緒出口",
    stageReading: {
      year: "原生環境重視實幹與直接說話，讓你早早養成不繞彎子、重結果的性格。",
      month: "早年學藝或處事步調明快，適合需要手藝精度與臨場判斷的環境。",
      day: "中年處理難關乾淨俐落，但親密關係裡少用硬碰硬，多留兩分轉圜更好談。",
      time: "最近一世帶來的慣性是遇事想快刀解決，晚景學會慢半拍傾聽能少掉許多摩擦。",
    },
  },
  戌: {
    star: "天藝星",
    dao: "修羅道",
    verse: "天藝主藝能，巧技藝隨身；百藝可謀生，到處可安身。",
    core: "對專業完成度與審美有堅持，習慣靠真工夫證明自己",
    practice: "把好勝心轉化為持續精進手藝，少與無謂眼光較勁",
    stageReading: {
      year: "幼年便有不服輸的勁頭，對感興趣的技藝或興趣肯花時間反覆練習。",
      month: "青年時期憑一技之長與高標準站穩腳步，在專業比拼中尤其亮眼。",
      day: "中年經營關係與事業都看重質感與實力，提醒自己別用同樣嚴苛的尺量旁人。",
      time: "最近一世留下的慣性是總想做到最好才肯交件，晚景學會欣賞不完美更輕鬆。",
    },
  },
  亥: {
    star: "天壽星",
    dao: "仙道",
    verse: "天壽主長年，慈心且良善；晚景福祿全，安然享高壽。",
    core: "重視感受與休養，氣韻溫潤且擅長做長線經營",
    practice: "把隨和與自由接上明確日常節奏，不讓好時光滑走",
    stageReading: {
      year: "幼年氛圍多見包容與人情味，使你對善惡冷暖敏感，也懂得替他人留退路。",
      month: "早年在團隊裡讓人覺得好相處，適合慢慢打基礎，不宜被迫走急就章路線。",
      day: "中年處事講究細水長流與身心餘裕，合作時看重長期信任勝過一時得失。",
      time: "最近一世帶來的慣性是順勢而行、不喜硬爭，晚景宜保有規律生活與心靈寄託。",
    },
  },
};

export const DAO_GROUP_RULES: Record<DaoName, {
  tone: string;
  strength: string;
  overuse: string;
  balance: string;
  sameStarBoost: string;
  diffStarBoost: string;
}> = {
  佛道: {
    tone: "清正、學習與護持",
    strength: "重視誠信與長線福澤，願意照顧周遭並維持體面秩序",
    overuse: "容易把標準與承擔拉得過高，在無邊界付出中暗自耗神",
    balance: "把慈悲與資源先安頓在值得投入處，留一份餘裕給自己",
    sameStarBoost: "同星疊加讓學習與惜福傾向格外鮮明，需留意別一味討好或求全",
    diffStarBoost: "子天貴與午天福同屬佛道並見，兼得明辨條理與溫厚照應，重在兼顧原則與節制",
  },
  仙道: {
    tone: "才情、清氣與修復",
    strength: "感受細膩、重視靈感與品質，擅長以作品或長線思維立足",
    overuse: "容易偏向觀望抽離，想法漂亮卻遲遲不肯接上俗務進度",
    balance: "把每段靈感拆成可完成的小節點，讓清雅落地為穩定成果",
    sameStarBoost: "同星重見放大了內省與才藝濃度，規律作息與對外交流尤為重要",
    diffStarBoost: "巳天文與亥天壽同屬仙道並見，兼得創作表達與長線休養，別讓悠閒流於鬆散",
  },
  人道: {
    tone: "擔當、秩序與獨立",
    strength: "務實可靠、能扛責任，擅長透過自身紀律把局面穩穩撐住",
    overuse: "容易凡事往自己身上攬，或因過度獨立而錯過團隊支援",
    balance: "分清哪些是自己的本分、哪些該放手交給別人各自承擔",
    sameStarBoost: "同星疊加強化了主導或獨行氣質，合作前先講清分工最省摩擦",
    diffStarBoost: "寅天權與申天孤同屬人道並見，兼得統籌推進與深度分析，切忌把所有決策獨扛",
  },
  修羅道: {
    tone: "機變、鋒芒與精藝",
    strength: "反應銳利、標準鮮明，在競爭與高要求技藝中特別能出彩",
    overuse: "容易戒備過強或把日常小摩擦看成勝負輸贏，心力消耗快",
    balance: "把好勝與敏銳用在作品與解題上，對親近關係留幾分柔軟",
    sameStarBoost: "同星重見讓策略感或完美標準倍增，適時承認夠好即可能減壓許多",
    diffStarBoost: "辰天奸與戌天藝同屬修羅道並見，兼得靈活看局與紮實工夫，慎防用挑剔對待自己人",
  },
  鬼道: {
    tone: "敏銳、耐壓與服務",
    strength: "察覺問題早、能耐煩補位，在變動與緊繃情境下展現強韌適應力",
    overuse: "容易長駐在憂慮與奔忙裡，先替所有人設想卻忽略自身休息",
    balance: "先替自己安頓睡眠與穩定據點，再決定要替哪幾件事分憂",
    sameStarBoost: "同星疊加讓危機意識或奔波感更濃，固定靜心與財務安全墊最關鍵",
    diffStarBoost: "丑天厄與未天驛同屬鬼道並見，兼得耐苦深耕與機動適應，別把勞心奔走變成常態",
  },
  畜生道: {
    tone: "求生、果斷與重建",
    strength: "行動乾脆、復原速度快，遇到突變也能憑直覺迅速找到生路",
    overuse: "容易在急衝或反覆推翻中白耗氣力，忽略長線修補與緩衝",
    balance: "把俐落執行配上半拍停看聽，分清哪些值得修、哪些該放下",
    sameStarBoost: "同星重見放大了直衝與硬扛本能，做重大決定前先緩一日再拍板",
    diffStarBoost: "卯天破與酉天刃同屬畜生道並見，兼得破局韌性與精準決斷，切記收斂剛烈以免誤傷",
  },
};

export const DAO_PAIR_INTERACTION: Record<DaoName, Record<DaoName, string>> = {
  佛道: {
    佛道: "兩宮同屬佛道，寬厚與條理高度疊加，做事重視信譽，但需防對自己人太過寬容而累積委屈",
    仙道: "佛道與仙道相逢，內修與審美氣韻契合，適合把善良化為長線創作或教育分享，別停在空想",
    人道: "佛道配人道，善意配上責任骨幹，工作裡容易成為可靠支柱，提醒自己保留個人休息配額",
    修羅道: "佛道的溫厚遇上修羅道的鋒芒，軟硬並濟，能微笑堅持原則，慎防外和內緊暗中累積壓力",
    鬼道: "佛道與鬼道相接，格外懂得體恤他人的不易，若缺少界線容易過度幫人善後，宜先顧好自己",
    畜生道: "佛道的寬緩配上畜生道的俐落，既想顧全情義又求快收尾，決策時宜先把先後順序寫明白",
  },
  仙道: {
    佛道: "仙道的清氣遇上佛道的厚澤，重視意義與人情溫度，把靈感整理成對人有益的內容最見長處",
    仙道: "兩宮同屬仙道，感受力與才情格外細膩，適合靜心打磨作品，但務必接上固定作息與交付期限",
    人道: "仙道配人道，理想氣質落在務實架構上，既懂品味也能推進，留意別在完美主義裡拖慢開工",
    修羅道: "仙道與修羅道交會，兼得想像力與狠準技藝，作品常有鮮明辨識度，記得別因批評急著反擊",
    鬼道: "仙道的抽離遇上鬼道的敏感，容易一次感受過多環境雜訊，固定獨處充電對身心恢復最關鍵",
    畜生道: "仙道愛悠緩而畜生道求果斷，內心常在慢慢醞釀與立刻行動間拉扯，分階段執行最順手",
  },
  人道: {
    佛道: "人道的擔當加上佛道的溫厚，在團隊與家庭都容易被依賴，主動拒絕不合理託付才能走得遠",
    仙道: "人道配仙道，骨架穩而思緒靈，適合把抽象構想轉成可執行的制度，工作之外宜留藝文喘息",
    人道: "兩宮同屬人道，自主與責任意識格外鮮明，凡事想自己掌握，學會信任分工反能放大影響力",
    修羅道: "人道與修羅道同在，判斷快且行動硬朗，擅長攻堅難題，親密溝通時記得把語氣放輕兩分",
    鬼道: "人道想扛局面、鬼道又看得見隱憂，容易習慣超前操心，把責任名單縮減到核心事項最踏實",
    畜生道: "人道的秩序遇上畜生道的破立衝勁，執行力極強，但急著推進時別忘了檢查他人的接受度",
  },
  修羅道: {
    佛道: "修羅道的銳利遇上佛道的仁厚，既看清現實門道又保有善念，用來護住重要的人與原則最有力",
    仙道: "修羅道的專精配上仙道的才情，擅長把一門技藝練到極致，記得在成果之外享受創作本身",
    人道: "修羅道配人道，目標感與抗壓性俱佳，適合面對高難度任務，留意別把伴侶相處也當作專案檢討",
    修羅道: "兩宮同屬修羅道，勝負心與高標準雙重疊加，極易做出亮眼工夫，平時宜刻意放緩比較心態",
    鬼道: "修羅道的機警遇上鬼道的敏銳，察覺風吹草動比人快，別因一時緊繃就先築起厚重防線",
    畜生道: "修羅道與畜生道並行，快準狠的實戰氣味濃厚，適合解決危機，日常相處則要練習緩口氣說話",
  },
  鬼道: {
    佛道: "鬼道的敏銳遇上佛道的寬厚，對弱勢與細節充滿體貼，把協助設成有時間上限的範圍最健康",
    仙道: "鬼道的承壓感配上仙道的修復力，經歷忙碌後透過靜態興趣或書寫沉澱，特別容易重整心氣",
    人道: "鬼道看見隱患、人道立刻補位，容易把自己磨成萬用幫手，練習說出我也需要幫忙格外重要",
    修羅道: "鬼道的警覺加上修羅道的防衛，遇事反應飛快且不易吃虧，提醒自己給值得信任的人留餘地",
    鬼道: "兩宮同屬鬼道，敏感與奔走傾向上疊加，耐力雖強卻容易長期繃緊，先把睡眠與定居感顧穩",
    畜生道: "鬼道擅長耐苦適應、畜生道敢於斷捨重來，韌性極高，留意別在情緒低谷時倉促切斷舊緣",
  },
  畜生道: {
    佛道: "畜生道的直接遇上佛道的溫潤，既能果決行動又懂得照顧旁人，多聽一輪回饋能讓判斷更周全",
    仙道: "畜生道重實際手感、仙道重靈感想像，把靈動想法交給俐落執行力，反而容易做出驚豔成果",
    人道: "畜生道的乾脆加上人道的負責，能迅速把混亂理順，日常裡記得給夥伴留出磨合與發言空間",
    修羅道: "畜生道的衝勁遇上修羅道的謀略，突破阻力效率驚人，但合作中若太快下定論容易錯過折衷方案",
    鬼道: "畜生道的行動力配上鬼道的危機感，適應力與應變極強，別把每一次小波動都當成需要應戰",
    畜生道: "兩宮同屬畜生道，求生韌性與決斷力極為鮮明，適合在變動中闖路，重大轉折宜留一夜冷靜期",
  },
};
