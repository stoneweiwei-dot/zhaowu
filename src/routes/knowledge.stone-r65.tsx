import { pageHead } from "@/lib/route-meta";
import { createFileRoute } from "@tanstack/react-router";
import { useI18n, type Locale } from "@/lib/i18n";

export const Route = createFileRoute("/knowledge/stone-r65")({ head: pageHead, component: StoneR65Page });

function tr(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? hans : hant;
}

const CORE: string[] = [
  "1 資料閘門：先隔離個案，核出生地/時區/夏令/節氣/真太陽時/換日（23:00-23:59作當日，僅子平口徑；其他術數各守本法並聲明）。跨界列候選盤；時辰不明不推時柱、紫微不強排、D60不判；南半球不翻本盤。排盤以可核引擎為準，AI不憑語感補算。缺關鍵資料標UNKNOWN/BLOCKED，不補造。",
  "2 唯一20步主鏈：資料校驗→特殊格候選→月令司令→調候→根氣透藏→格局成敗救應→PK-6偏枯閘門→病藥→ODL→FC→CAPACITY→刑沖合害四庫→大運→流年→LBX四軸→事件性質→六親定位→流月縮窗→可信度依據→白話行動。特殊格先篩後證，月令調候根透證據齊才定真從真化專旺，否則退回普通子平。刑沖墓庫改變結構回查上游，不事後改門檻。",
  "3 五鏡分列格局/調候/病藥/扶抑承載/流通通關，各列依據候選條件反證是否成立；不投票不平均不固定排序。綜合取用=最能解當前已確認障礙且不破主結構的功能，與月令格局用神分欄命名。無主病寫「未見足夠證據成立主病」，不強造病；衝突無法裁決標未定。",
  "4 GF-13反證所有具名格局與功能組合；PK-6六態判偏枯須指具體功能損傷，集中度不等成就疾病人格。根氣分本氣藏干透藏有效性，十二長生非實根，不用固定倍數。合≠化、沖≠開庫、穿害≠控制。",
  "5 每條功能鏈查PRESENCE→ODL→FC→CAPACITY→REALISATION，缺一不跳必然成果。有字≠有功能，有路≠有效流通，能承載≠必落地。ODL查功能鏈、LBX查事件四軸，不疊加計分。",
  "6 十神身份只由日主與目標干生剋陰陽定，作用只改功能不改本體（TG-FS）；TG50目標干五行非日主五行，只作候選詞庫（CANDIDATE，不升主判）。",
  "7 時間分權：原局結構/大運場域/流年觸發/流月縮窗，各標PRESENT/ABSENT/UNKNOWN。LBX結構時間領域現實四軸，同源去重，至少兩軸同向僅內部支持非概率。六親逐人逐事分鏈，不預設性向伴侶分工，不斷必然婚變發財疾病死亡。回溯VAL-C不冒充盲測。",
  "8 獨立術數各核曆法版本流派輸入算法，先各自排盤解釋再分欄對照；同象非獨立實證。奇門六爻梅花六壬太乙塔羅骰子各核題意起局，不補造卦牌不改本命。未接入算法（欽天/北派完整法、鐵板皇極等）標未接入，不冒稱能算。",
  "9 紅線：禁量化命格/顏值/疾病評分，禁替代醫療法律投資決策，禁按缺項補五行，禁神煞定職業靈性，禁五行固定行業，禁恐嚇保證（死期絕症必離婚必發財）。外貌模組僅明確詢問時啟用六段+固定邊界聲明，只給象徵畫像不判定真人顏值身材膚色吸引力，不反推主判。",
  "10 證據分SRC-A古籍原文/B注文流派/C現代觀察/D昭梧整合/E象徵；未核原文標待考，原稿未找回標LEGACY_TEXT_NOT_RECOVERED。L/G/VAL/模組狀態不混算，不宣稱準確率或科學驗證。",
  "11 交付：結論先行，分盤面可確認/條件推論/不可判，列依據反證時間窗可行行動；模組DONE/COMPRESSED/N_A/SKIPPED/BLOCKED誠實記錄。私人資料不跨客戶不進網站；價格權益既有排盤不改；內容文案不改寫主判。私人研究附錄（D1/L08）預設關閉，僅本人明示私人研究場景啟用，不進公開/客戶/網站。",
  "12 發表前NEG-QA：逐項核紅線、標籤、UNKNOWN、隱私、混表；不過閘不發布、不宣稱完整。"
];
const APPENDIX: [string, string, string][] = [
  [
    "A 六經分權",
    "淵海／三命／子平真詮／窮通／滴天髓／神峰",
    "CORE"
  ],
  [
    "B 格局根氣細則",
    "五鏡／GF-13／PK-6／ODL／四庫／地支動態",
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
    "六親雙軌／婚戀／合盤先各自判",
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

function StoneR65Page() {
  const { locale } = useI18n();
  return (
    <main data-reading-prose className="mx-auto max-w-4xl space-y-5 pb-16">
      <article className="seal-border overflow-hidden rounded-2xl bg-paper">
        <header className="p-5 sm:p-8">
          <p className="text-xs tracking-[0.26em] text-cinnabar">{tr(locale,"昭梧方法 · 總指令","昭梧方法 · 总指令","ZHAOWU METHOD · MASTER DIRECTIVE")}</p>
          <h1 className="mt-3 font-display text-3xl leading-tight text-ink sm:text-4xl">{tr(locale,"STONE R6.5 命理總指令","STONE R6.5 命理总指令","STONE R6.5 Master Directive")}</h1>
          <p className="mt-4 max-w-3xl text-[15px] leading-7 text-ink-soft">{tr(locale,"昭梧命理總指令以子平主判並輔以多術獨立旁證，結合嚴格證據分級與紅線機制，確保解讀客觀、不評分、不恐嚇。昭梧所有看盤與解讀以本頁為準。","昭梧命理总指令以子平主判并辅以多术独立旁证，结合严格证据分级与红线机制，确保解读客观、不评分、不恐吓。昭梧所有看盘与解读以本页为准。","Zhaowu's master directive governs readings with multi-system corroboration, strict evidence grading, and ethical red lines ensuring an objective, unrated, and fear-free analysis. All Zhaowu readings follow this page.")}</p>
          <p className="mt-3 text-sm leading-7 text-ink-soft">昭梧命理總指令 R6.5 核心。子平主判，其他術數獨立旁證不升格、不混表、不投票。</p>
        </header>
      </article>
      <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
        <h2 className="font-display text-2xl text-ink">{tr(locale,"核心十二條","核心十二条","The Twelve Core Rules")}</h2>
        <ol className="mt-4 space-y-4">
          {CORE.map((item) => (
            <li key={item.slice(0, 12)} className="text-[15px] leading-8 text-ink-soft">{item}</li>
          ))}
        </ol>
      </section>
      <section className="seal-border rounded-2xl bg-paper p-5 sm:p-8">
        <h2 className="font-display text-2xl text-ink">{tr(locale,"附錄索引（按需載入）","附录索引（按需载入）","Appendix Index")}</h2>
        <ul className="mt-4 space-y-3">
          {APPENDIX.map(([name, desc, perm]) => (
            <li key={name} className="text-[15px] leading-7 text-ink-soft"><strong className="text-ink">{name}</strong> — {desc} <span className="text-xs tracking-wider text-cinnabar">{perm}</span></li>
          ))}
        </ul>
        <p className="mt-5 text-sm leading-7 text-ink-soft">{tr(locale,"私人研究附錄預設關閉，不公開、不進客戶解讀；僅站主明示私人研究場景時啟用。本頁為公開核心，母本為 2026-12-17 核定的 R6.4，R6.5 於 2026-12-23 經站主確認上站。","私人研究附录预设关闭，不公开、不进客户解读；仅站主明示私人研究场景时启用。本页为公开核心，母本为 2026-12-17 核定的 R6.4，R6.5 于 2026-12-23 经站主确认上站。","The private research appendix stays closed by default and never enters public or client readings. This page is the public core; the mother text is R6.4 (ratified 2026-12-17), and R6.5 was confirmed for publication on 2026-12-23.")}</p>
      </section>
    </main>
  );
}
