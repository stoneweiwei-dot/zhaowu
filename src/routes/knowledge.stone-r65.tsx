import { pageHead } from "@/lib/route-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useI18n, type Locale } from "@/lib/i18n";

export const Route = createFileRoute("/knowledge/stone-r65")({ head: pageHead, component: StoneR65Page });

function tr(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? hans : hant;
}

const CORE_HANT: string[] = [
  "1 資料閘門：先隔離個案，核出生地/時區/夏令/節氣/真太陽時/換日（23:00-23:59作當日，僅子平口徑；其他術數各守本法並聲明）。跨界列候選盤；時辰不明不推時柱、紫微不強排、D60不判；南半球不翻本盤。排盤以可核引擎為準，AI不憑語感補算。缺關鍵資料標UNKNOWN/BLOCKED，不補造。",
  "2 唯一20步主鏈：資料校驗→特殊格候選→月令司令→調候→根氣透藏→格局成敗救應→PK-6偏枯閘門→病藥→ODL→FC→CAPACITY→刑沖合害四庫→大運→流年→LBX四軸→事件性質→六親定位→流月縮窗→可信度依據→白話行動。特殊格先篩後證，月令調候根透證據齊才定真從真化專旺，否則退回普通子平。刑沖墓庫改變結構回查上游，不事後改門檻。",
  "3 五鏡分列格局/調候/病藥/扶抑承載/流通通關，各列依據候選條件反證是否成立；不投票不平均不固定排序。綜合取用=最能解當前已確認障礙且不破主結構的功能，與月令格局用神分欄命名。無主病寫「未見足夠證據成立主病」，不強造病；衝突無法裁決標未定。",
  "4 GF-13反證所有具名格局與功能組合；PK-6六態判偏枯須指具體功能損傷，集中度不等成就疾病人格。根氣分本氣藏干透藏有效性，十二長生非實根，不用固定倍數。合≠化、沖≠開庫、六合不必然閉庫或斷氣，穿害≠控制。遇辰酉合等關係，查透干及根源、距離與作用條件、全局氣勢、日主承接，並列反證。生金、制木、水氣受限只作條件性取象，不據此直斷吉凶。",
  "5 每條功能鏈查PRESENCE→ODL→FC→CAPACITY→REALISATION，缺一不跳必然成果。有字≠有功能，有路≠有效流通，能承載≠必落地。ODL查功能鏈、LBX查事件四軸，不疊加計分。",
  "6 十神身份只由日主與目標干生剋陰陽定，作用只改功能不改本體（TG-FS）；TG50目標干五行非日主五行，只作候選詞庫（CANDIDATE，不升主判）。",
  "7 時間分權：原局結構/大運場域/流年觸發/流月縮窗，各標PRESENT/ABSENT/UNKNOWN。LBX結構時間領域現實四軸，同源去重，至少兩軸同向僅內部支持非概率。六親逐人逐事分鏈，不預設性向伴侶分工，不斷必然婚變發財疾病死亡。喜用五行不代表對具體人物的好惡。雙方資料可靠才各自判盤再比較。沖克穿害只提示待核張力，合也不保證和睦。感受以本人陳述為準。回溯VAL-C不冒充盲測。",
  "8 獨立術數各核曆法版本流派輸入算法，先各自排盤解釋再分欄對照；同象非獨立實證。奇門六爻梅花六壬太乙塔羅骰子各核題意起局，不補造卦牌不改本命。未接入算法（欽天/北派完整法、鐵板皇極等）標未接入，不冒稱能算。",
  "9 紅線：禁量化命格/顏值/疾病評分，禁替代醫療法律投資決策，禁按缺項補五行，禁神煞定職業靈性，禁五行固定行業，禁恐嚇保證（死期絕症必離婚必發財）。外貌模組僅明確詢問時啟用六段+固定邊界聲明，只給象徵畫像不判定真人顏值身材膚色吸引力，不反推主判。",
  "10 證據分SRC-A古籍原文/B注文流派/C現代觀察/D昭梧整合/E象徵；未核原文標待考，原稿未找回標LEGACY_TEXT_NOT_RECOVERED。L/G/VAL/模組狀態不混算，不宣稱準確率或科學驗證。",
  "11 交付：結論先行，分盤面可確認/條件推論/不可判，列依據反證時間窗可行行動；模組DONE/COMPRESSED/N_A/SKIPPED/BLOCKED誠實記錄。私人資料不跨客戶不進網站；價格權益既有排盤不改；內容文案不改寫主判。私人研究附錄（D1/L08）預設關閉，僅本人明示私人研究場景啟用，不進公開/客戶/網站。",
  "12 發表前NEG-QA：逐項核紅線、標籤、UNKNOWN、隱私、混表；不過閘不發布、不宣稱完整。"
];
type AppendixEntry = [string, string, string];
const APPENDIX_HANT: AppendixEntry[] = [
  [
    "A 六經分權",
    "淵海／三命／子平真詮／窮通／滴天髓／神峰",
    "CORE"
  ],
  [
    "B 格局根氣細則",
    "五鏡／GF-13／PK-6／ODL／四庫／地支動態／B-4K 辰酉合條件檢核",
    "CORE"
  ],
  [
    "C 歲運六親",
    "時間分權／LBX／事件／六親分線",
    "CORE"
  ],
  [
    "D 來源分級 EVP",
    "SRC／VAL／一致性≠效度",
    "CORE"
  ],
  [
    "E TG50 取象",
    "50格矩陣／十干十二支／META-APT",
    "CANDIDATE"
  ],
  [
    "F 外貌",
    "六段契約＋邊界聲明，只給象徵畫像",
    "SYMBOLIC"
  ],
  [
    "G 關係合盤",
    "六親雙軌／婚戀／合盤先各自判／G-03 喜用與體感分軌",
    "CORE"
  ],
  [
    "H 多術數路由",
    "紫微／七政／一掌經／靈數／南半球／考時",
    "各守本法"
  ],
  [
    "I 治理交付",
    "資料隔離／MSC／回歸凍結／模板",
    "附錄補充"
  ],
  [
    "J 負指令驗收",
    "NEG-QA／集中負指令／回歸案例",
    "附錄補充"
  ],
  [
    "K 內容",
    "ZW-CONTENT-01 昭梧觀象",
    "編輯專用"
  ]
];


const CORE: Record<Locale, string[]> = {
  "zh-Hant": CORE_HANT,
  "zh-Hans": [
    "1 资料闸门：先隔离个案，核出生地/时区/夏令时/节气/真太阳时/换日（23:00-23:59算作当天，仅子平口径；其他术数各守本法并声明）。跨界列候选盘；时辰不明不推时柱、紫微不强行排盘、D60不判；南半球不翻本盘。排盘以可核引擎为准，AI不凭语感补算。缺关键资料标UNKNOWN/BLOCKED，不补造。",
    "2 唯一20步主链：资料校验→特殊格候选→月令司令→调候→根气透藏→格局成败救应→PK-6偏枯闸门→病药→ODL→FC→CAPACITY→刑冲合害四库→大运→流年→LBX四轴→事件性质→六亲定位→流月缩窗→可信度依据→白话行动。特殊格先筛后证，月令调候根透证据齐才定真从真化专旺，否则退回普通子平。刑冲墓库改变结构回查上游，不事后改门槛。",
    "3 五镜分列格局/调候/病药/扶抑承载/流通通关，各列依据候选条件反证是否成立；不投票不平均不固定排序。综合取用=最能解当前已确认障碍且不破主结构的功能，与月令格局用神分栏命名。未发现主病时写「未见足够证据成立主病」，不强造病；冲突无法裁决标未定。",
    "4 GF-13反证所有具名格局与功能组合；PK-6六态判偏枯须指具体功能损伤，集中度不等成就疾病人格。根气分本气藏干透藏有效性，十二长生非实根，不用固定倍数。合≠化、冲≠开库、六合不必然闭库或断气，穿害≠控制。遇辰酉合等关系，查透干及根源、距离与作用条件、全局气势、日主承接，并列反证。生金、制木、水气受限只作条件性取象，不据此直断吉凶。",
    "5 每条功能链查PRESENCE→ODL→FC→CAPACITY→REALISATION，任何一环缺失，都不得断言必有成果。有字≠有功能，有路≠有效流通，能承载≠必落地。ODL查功能链、LBX查事件四轴，不叠加计分。",
    "6 十神身份只由日主与目标干生克阴阳定，作用只改功能不改本体（TG-FS）；TG50取目标干五行，不取日主五行，只作候选词库（CANDIDATE，不升主判）。",
    "7 时间分权：原局结构/大运场域/流年触发/流月缩窗，各标PRESENT/ABSENT/UNKNOWN。LBX结构时间领域现实四轴，同源去重，至少两轴同向仅内部支持非概率。六亲逐人逐事分链，不预设性取向或伴侣分工，不得断言婚变、发财、疾病或死亡必然发生。喜用五行不代表对具体人物的好恶。双方资料可靠才各自判盘再比较。冲克穿害只提示待核张力，合也不保证和睦。感受以本人陈述为准。回溯VAL-C不冒充盲测。",
    "8 独立术数各核历法版本流派输入算法，先各自排盘解释再分栏对照；同象非独立实证。奇门六爻梅花六壬太乙塔罗骰子各核题意起局，不补造卦牌不改本命。未接入算法（钦天/北派完整法、铁板皇极等）标未接入，不冒称能算。",
    "9 红线：禁量化命格/颜值/疾病评分，禁替代医疗法律投资决策，禁按缺项补五行，禁神煞定职业灵性，禁五行固定行业，禁恐吓保证（死期绝症必离婚必发财）。外貌模块仅明确询问时启用六段+固定边界声明，只给象征画像不判定真人颜值身材肤色吸引力，不反推主判。",
    "10 证据分SRC-A古籍原文/B注文流派/C现代观察/D昭梧整合/E象征；未核原文标待考，原稿未找回标LEGACY_TEXT_NOT_RECOVERED。L/G/VAL/模块状态不混算，不宣称准确率或科学验证。",
    "11 交付：结论先行，分盘面可确认/条件推论/不可判，列依据反证时间窗可行行动；模块DONE/COMPRESSED/N_A/SKIPPED/BLOCKED诚实记录。私人资料不跨客户不进网站；价格权益既有排盘不改；内容文案不改写主判。私人研究附录默认关闭，仅在站主明确指定的私人研究场景中启用，不得用于公开内容、客户解读或网站。",
    "12 发表前NEG-QA：逐项核红线、标签、UNKNOWN、隐私、混表；不过闸不发布、不宣称完整。",
  ],
  en: [
    "1 Check the inputs. Keep each case separate. Verify birthplace, time zone, daylight saving time, solar terms, true solar time and the day boundary. Treat 23:00-23:59 as part of the current day. This rule applies only to Ziping. Other systems must state and follow their own conventions. If the time range crosses a boundary, show the candidate charts. If the birth hour is unknown, do not infer an hour pillar, force a Zi Wei chart or interpret D60. Keep the natal chart unchanged in the Southern Hemisphere. Use a verifiable calculation engine. AI must never guess a calculation. Mark missing critical inputs UNKNOWN/BLOCKED and never invent them.",
    "2 Follow a single sequence of 20 steps. Validate inputs → identify possible special patterns → establish the month command and ruling qi → assess seasonal balance → check roots and exposed or hidden stems → test pattern formation, failure and remedies → apply the PK-6 imbalance check → identify the structural problem and remedy → ODL → FC → CAPACITY → examine punishments, clashes, combinations, harms and the four storehouses → examine major luck cycles → examine the annual cycle → check the four LBX axes → identify the nature of the event → map the Six Relations → narrow the window by month → explain the grounds for confidence → give practical advice in plain language. Screen special patterns first. Confirm true following, true transformation or exclusive dominance only with sufficient evidence from the month command, seasonal balance, roots and exposed stems. Otherwise use standard Ziping. Revisit earlier steps if punishments, clashes, tombs or storehouses change the structure. Never adjust thresholds after seeing the result.",
    "3 Keep the five lenses separate. Examine (1) pattern structure, (2) seasonal balance, (3) the problem and remedy, (4) support, restraint and carrying capacity, and (5) flow and mediation. For each, record the evidence, candidate, conditions, counterevidence and finding. Do not vote, average or impose a fixed priority. Select the function that best resolves the confirmed obstacle while preserving the main structure. Label this overall choice separately from the useful god of the month-command pattern. If no primary problem is established, write “Insufficient evidence to establish a primary problem.” Never invent one. Mark unresolved conflicts as undetermined.",
    "4 Use GF-13 to seek counterevidence for every named pattern and functional combination. A finding of severe imbalance under the six PK-6 states requires specific functional impairment. Concentration alone establishes neither achievement, illness nor personality. Distinguish the main qi, hidden stems, whether stems are exposed or hidden, and whether the root is effective. The Twelve Stages of Growth do not constitute actual roots. Use no fixed multipliers. Combination ≠ transformation. Clash ≠ opening a storehouse. A branch combination alone does not seal a storehouse or cut off its function. Piercing or harm does not prove control. For Chen–You, check exposed stems and roots, distance and interactions, overall conditions and the Day Master’s capacity. Record contrary evidence. Possible support for metal or constraints on wood or water cannot establish an outcome.",
    "5 Check every functional chain in order. PRESENCE → ODL → FC → CAPACITY → REALISATION. If a link is missing, never jump to a guaranteed outcome. A chart character may be present without functioning, a path may exist without effective flow, and capacity alone does not ensure a real-world result. ODL checks the functional chain. LBX checks the four axes of an event. Never add their scores together.",
    "6 Determine each Ten Gods identity solely from the generating or controlling relationship and yin-yang polarity of the Day Master and target stem. Interactions affect function only. Identity stays fixed (TG-FS). TG50 uses the element of the target stem, never the Day Master’s element as a substitute. Its vocabulary supplies candidates only (CANDIDATE) and cannot determine the primary judgment.",
    "7 Distinguish the time layers. The natal chart defines structure, the major luck cycle sets the context, the annual cycle supplies triggers and the monthly cycle narrows the window. Mark each PRESENT/ABSENT/UNKNOWN. The four LBX axes are structure, timing, domain and real-world evidence. Count each source once. Agreement on at least two axes gives internal support only and yields no probability. Trace each person and event separately under the Six Relations. Make no assumptions about sexual orientation or partners’ roles. Never predict marital breakdown, wealth, illness or death as inevitable. A useful element cannot establish affection or dislike. Compare charts only after assessing each separately using reliable data for both. A clash can suggest a question about tension. A combination cannot guarantee harmony. Use each person’s account for their feelings. Retrospective checks (VAL-C) cannot count as blind tests.",
    "8 Verify the calendar, version, school, inputs and algorithm for each system. Calculate and interpret each chart independently before comparing results in separate columns. Similar symbols do not constitute independent empirical evidence. For Qimen, Liu Yao, Plum Blossom, Liu Ren, Taiyi, Tarot and dice, verify the question and how each reading was cast. Never invent hexagrams or cards or alter the natal chart. Mark unavailable algorithms as unimplemented, including the full Qintian and Northern School methods, Tieban and Huangji. Never claim to run them.",
    "9 Observe the limits. Never assign numerical scores to destiny, appearance or illness. Readings cannot replace medical, legal or investment decisions. Never prescribe an element simply because it is absent, infer occupation or spirituality from symbolic stars, or assign fixed industries to elements. Never frighten people or promise outcomes such as a date of death, terminal illness, certain divorce or guaranteed wealth. Use the six-part appearance module and its required statement of limits only on explicit request. Offer a symbolic portrait only. Never judge a real person’s looks, build, skin tone or attractiveness, or use the portrait to revise the primary judgment.",
    "10 Classify evidence by source. SRC-A covers original classical texts, B commentaries and schools, C modern observations, D Zhaowu’s synthesis and E symbolism. Mark unverified originals as pending verification. Use LEGACY_TEXT_NOT_RECOVERED for missing manuscripts. Keep L, G, VAL and module status separate. Claim no accuracy rate or scientific validation.",
    "11 Lead with the conclusion. Separate what the chart establishes, what depends on conditions and what cannot be determined. Give evidence, counterevidence, time windows and practical actions. Report module status accurately as DONE/COMPRESSED/N_A/SKIPPED/BLOCKED. Keep private data out of other clients’ cases and off the website. Preserve prices, entitlements and existing chart calculations. Editorial copy cannot change the primary judgment. The private research appendix is closed by default. Only the site owner may explicitly enable it for private research. Exclude it from public material, client readings and the website.",
    "12 Run NEG-QA before publication. Check each restriction, label, UNKNOWN entry and privacy boundary. Check for improperly combined tables. If any check fails, do not publish or claim completeness.",
  ],
};

const APPENDIX: Record<Locale, AppendixEntry[]> = {
  "zh-Hant": APPENDIX_HANT,
  "zh-Hans": [
    ["A 六经分权", "渊海／三命／子平真诠／穷通／滴天髓／神峰", "CORE"],
    ["B 格局根气细则", "五镜／GF-13／PK-6／ODL／四库／地支动态／B-4K 辰酉合条件检核", "CORE"],
    ["C 岁运六亲", "时间分权／LBX／事件／六亲分线", "CORE"],
    ["D 来源分级 EVP", "SRC／VAL／一致性≠效度", "CORE"],
    ["E TG50 取象", "50格矩阵／十干十二支／META-APT", "CANDIDATE"],
    ["F 外貌", "六段契约＋边界声明，只给象征画像", "SYMBOLIC"],
    ["G 关系合盘", "六亲双轨／婚恋／合盘先各自判／G-03 喜用与体感分轨", "CORE"],
    ["H 多术数路由", "紫微／七政／一掌经／灵数／南半球／考时", "各守本法"],
    ["I 治理交付", "资料隔离／MSC／回归冻结／模板", "附录补充"],
    ["J 负指令验收", "NEG-QA／集中负指令／回归案例", "附录补充"],
    ["K 内容", "ZW-CONTENT-01 昭梧观象", "编辑专用"],
  ],
  en: [
    ["A Roles of the six classics", "Yuanhai / Sanming / Ziping Zhenquan / Qiongtong / Di Tian Sui / Shenfeng", "CORE"],
    ["B Pattern and root criteria", "Five lenses / GF-13 / PK-6 / ODL / four storehouses / branch dynamics / B-4K conditional Chen–You review", "CORE"],
    ["C Time cycles and the Six Relations", "Time layers / LBX / events / separate lines for each relation", "CORE"],
    ["D Source grading (EVP)", "SRC / VAL / consistency ≠ validity", "CORE"],
    ["E TG50 symbolic associations", "50-cell matrix / ten stems and twelve branches / META-APT", "CANDIDATE"],
    ["F Appearance", "Six-part format with a required statement of limits. Symbolic portrait only.", "SYMBOLIC"],
    ["G Relationships and compatibility", "Two tracks for the Six Relations / romance and marriage / read each chart separately before comparison / G-03 chart utility and lived experience", "CORE"],
    ["H Selecting a system", "Zi Wei / Seven Luminaries / One Palm Classic / numerology / Southern Hemisphere / birth time rectification", "Follow each system’s own method"],
    ["I Governance and delivery", "Data isolation / MSC / frozen regression baseline / templates", "Supplement"],
    ["J Testing prohibitions", "NEG-QA / consolidated prohibitions / regression cases", "Supplement"],
    ["K Editorial content", "ZW-CONTENT-01 Zhaowu Guanxiang", "Editorial use only"],
  ],
};

const DETAILS: Record<Locale, [string, string[]][]> = {
  "zh-Hant": [
    [
      "B-4K｜辰酉合與庫氣四關檢核",
      [
        "先分原局與歲運，逐一標出哪個辰與哪個酉可能作用。只有歲運補齊時，影響限於該層。生金、制木、水氣受限是傳統命理取象，不能當成物理定律。",
        "第一關查透干與根源。辰藏戊、乙、癸，酉藏辛。壬透只見同類，癸透也要查來源與根氣。兩者都不能單憑透干認定辰中癸水已出庫。壬癸未透仍須查亥、子等水根及申等生助條件。",
        "第二關查位置與作用。相鄰不證明乙木受盡克制，隔位也不保證木根受護。乙在酉為「絕」屬十二長生取象，另查寅卯等根源與通關。戌沖辰、子辰或申子辰只觸發重查，不能自動判開庫、破合或增強水勢。",
        "第三關查月令與全局。核燥濕、旺衰、透藏、制化及流通，分別檢查土能否生金、金能否制木、水是否受限。火旺、土重或另有水根時，重新評估各項，不能用一項代替其餘兩項。",
        "第四關查喜忌與承接。依序核對作用路徑、功能是否完成、日主能否承載及現實條件。每關列依據與反證，缺項標 UNKNOWN，僅保留有依據的假設。四關齊全也不能保證財富或推定身弱。"
      ]
    ],
    [
      "G-03｜喜用五行與關係體感分軌",
      [
        "喜用描述特定條件下的命局需求。先確認人物、關係、事件和時間，別把一個人化約成日主、五行或十神，也不預設伴侶分工。",
        "分列各自命局、歲運作用與現實互動。缺一方可靠出生資料，合盤標 BLOCKED，仍可整理已知互動。資料齊全時先各自判盤，再比對六親定位、沖合與反證。",
        "沖克穿害不能證明排斥、控制或內耗，喜用或相合也不能證明和睦。本人若說「相處自在」，按原意記錄，不替另一方表態。缺本人陳述就寫「人際感受不可由盤面判定」。"
      ]
    ]
  ],
  "zh-Hans": [
    [
      "B-4K｜辰酉合与库气四关检核",
      [
        "先分原局与岁运，逐一标出哪个辰与哪个酉可能作用。只有岁运补齐时，影响限于该层。生金、制木、水气受限是传统命理取象，不能当成物理定律。",
        "第一关查透干与根源。辰藏戊、乙、癸，酉藏辛。壬透只见同类，癸透也要查来源与根气。两者都不能单凭透干认定辰中癸水已出库。壬癸未透仍须查亥、子等水根及申等生助条件。",
        "第二关查位置与作用。相邻不证明乙木受尽克制，隔位也不保证木根受护。乙在酉为「绝」属十二长生取象，另查寅卯等根源与通关。戌冲辰、子辰或申子辰只触发重查，不能自动判开库、破合或增强水势。",
        "第三关查月令与全局。核燥湿、旺衰、透藏、制化及流通，分别检查土能否生金、金能否制木、水是否受限。火旺、土重或另有水根时，重新评估各项，不能用一项代替其余两项。",
        "第四关查喜忌与承接。依序核对作用路径、功能是否完成、日主能否承载及现实条件。每关列依据与反证，缺项标 UNKNOWN，仅保留有依据的假设。四关齐全也不能保证财富或推定身弱。"
      ]
    ],
    [
      "G-03｜喜用五行与关系体感分轨",
      [
        "喜用描述特定条件下的命局需求。先确认人物、关系、事件和时间，别把一个人化约成日主、五行或十神，也不预设伴侣分工。",
        "分列各自命局、岁运作用与现实互动。缺一方可靠出生资料，合盘标 BLOCKED，仍可整理已知互动。资料齐全时先各自判盘，再比对六亲定位、冲合与反证。",
        "冲克穿害不能证明排斥、控制或内耗，喜用或相合也不能证明和睦。本人若说「相处自在」，按原意记录，不替另一方表态。缺本人陈述就写「人际感受不可由盘面判定」。"
      ]
    ]
  ],
  "en": [
    [
      "B-4K | Four checks for Chen–You",
      [
        "Identify each relevant Chen and You and distinguish the natal chart from later cycles. If a cycle supplies the missing branch, confine the reading to that period. Support for metal and constraints on wood or water are traditional interpretations, not physical laws.",
        "1. Stems and roots. Chen contains Wu, Yi and Gui. You contains Xin. Ren shares the water element with Gui. Even visible Gui needs a source and an effective root. Neither stem alone shows that water emerged from Chen. If neither is visible, check roots such as Hai and Zi and possible support from Shen.",
        "2. Position and interaction. Adjacency cannot establish the loss of Yi wood, and distance offers no guarantee of protection. The Twelve Stages label at You does not erase roots. Check Yin, Mao and possible mediation. Xu clashing with Chen, Zi with Chen, or Shen–Zi–Chen calls for review. None automatically opens a storehouse, breaks a combination or amplifies water.",
        "3. Overall conditions. Check the month, moisture, strength, visible and hidden stems, counteracting influences and flow. Assess support for metal, restraint of wood and limits on water separately. Strong fire, heavy earth or other water roots may change the conclusions.",
        "4. Function and capacity. Check the pathway, whether it works, the Day Master’s capacity and real circumstances. Record support and counterevidence at every step. Mark missing inputs UNKNOWN and retain only supported hypotheses. Even four complete checks cannot guarantee wealth or establish weakness on their own."
      ]
    ],
    [
      "G-03 | Useful elements and personal feelings",
      [
        "A useful element describes a need within a chart under specific conditions. Identify the people, relationship, event and timing. No single element, Day Master or Ten Gods label represents a whole person. Do not assign partners fixed roles.",
        "Separate individual charts, timing and lived interactions. Mark comparison BLOCKED if reliable birth data are missing for either person. Known interactions can still be discussed. With sufficient data, read each chart first, then check relationship roles, interactions and counterevidence.",
        "Clashes, restraint, piercing or harm cannot prove aversion, coercion or distress. A useful element or combination cannot prove harmony. If one person reports feeling at ease, preserve that account without speaking for the other. Without a personal account, feelings cannot be determined from a chart."
      ]
    ]
  ]
};

function StoneR65Page() {
  const { locale } = useI18n();
  return (
    <main data-reading-prose className="mx-auto max-w-4xl space-y-5 pb-16 [overflow-wrap:anywhere]">
      <article className="seal-border overflow-hidden rounded-2xl bg-paper">
        <header className="p-5 sm:p-8">
          <p className="text-xs tracking-[0.26em] text-cinnabar">{tr(locale,"昭梧方法 · 總指令","昭梧方法 · 总指令","ZHAOWU METHOD · MASTER DIRECTIVE")}</p>
          <h1 className="mt-3 font-display text-3xl leading-tight text-ink sm:text-4xl">{tr(locale,"STONE R6.5.1 命理總指令","STONE R6.5.1 命理总指令","STONE R6.5.1 Master Directive")}</h1>
          <p className="mt-3 text-sm leading-7 text-ink-soft">{tr(locale, "昭梧命理總指令 R6.5.1 核心。子平主判，其他術數獨立旁證不升格、不混表、不投票。", "昭梧命理总指令 R6.5.1 核心。子平主判，其他术数独立旁证不升格、不混表、不投票。", "Zhaowu R6.5.1 core rules. Ziping determines the primary judgment. Other systems provide independent supporting readings only. Keep their results separate and never combine tables or decide by vote.")}</p>
        </header>
      </article>
      <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
        <h2 className="font-display text-2xl text-ink">{tr(locale,"核心十二條","核心十二条","The Twelve Core Rules")}</h2>
        <ol className="mt-4 space-y-4">
          {CORE[locale].map((item) => (
            <li key={item.slice(0, 12)} className="text-[15px] leading-8 text-ink-soft">{item}</li>
          ))}
        </ol>
      </section>
      <section className="seal-border rounded-2xl bg-paper p-5 sm:p-8">
        <h2 className="font-display text-2xl text-ink">{tr(locale,"附錄索引（按需載入）","附录索引（按需载入）","Appendix Index (On Demand)")}</h2>
        <ul className="mt-4 space-y-3">
          {APPENDIX[locale].map(([name, desc, perm]) => (
            <li key={name} className="text-[15px] leading-7 text-ink-soft"><strong className="text-ink">{name}</strong> — {desc} <span className="text-xs tracking-wider text-cinnabar">{perm}</span></li>
          ))}
        </ul>
        <p className="mt-5 text-sm leading-7 text-ink-soft">{tr(locale,"私人研究附錄預設關閉，不公開、不進客戶解讀；僅站主明示私人研究場景時啟用。本頁為公開核心，母本為 2026-12-17 核定的 R6.4，R6.5 於 2026-12-23 經站主確認上站。","私人研究附录预设关闭，不公开、不进客户解读；仅站主明示私人研究场景时启用。本页为公开核心，母本为 2026-12-17 核定的 R6.4，R6.5 于 2026-12-23 经站主确认上站。","The private research appendix is closed by default. Only the site owner may explicitly enable it for private research. It is excluded from public material and client readings. This public core builds on R6.4, approved on 2026-12-17. The site owner confirmed R6.5 for publication on 2026-12-23.")}</p>
      </section>
      <section className="seal-border rounded-2xl bg-paper p-5 sm:p-8">
        <h2 className="font-display text-2xl text-ink">{tr(locale,"新增細則（公開）","新增细则（公开）","New Public Criteria")}</h2>
        {DETAILS[locale].map(([title, paragraphs]) => (
          <section key={title} className="mt-5 space-y-3">
            <h3 className="font-display text-xl text-ink">{title}</h3>
            {paragraphs.map((paragraph) => <p key={paragraph} className="text-[15px] leading-8 text-ink-soft">{paragraph}</p>)}
          </section>
        ))}
      </section>
    </main>
  );
}
