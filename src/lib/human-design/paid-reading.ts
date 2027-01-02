/**
 * Human Design (人類圖) paid reading generator.
 *
 * Target length: 1,400–1,800 Han characters (zh-Hant / zh-Hans).
 * Four chapters:
 *   1. 九大能量中心逐一解讀（已定義 vs 開放）
 *   2. 已定義通道與能量流向
 *   3. 人生角色與視角交叉
 *   4. 生活節奏與工作實踐建議
 *
 * Strictly labeled as a 1987 modern system by Ra Uru Hu.
 * Zero BaZi/Ziwei/astrology/palm/numerology terms, zero fear/guarantee claims.
 */

import type { Locale } from "@/lib/i18n";
import { toSimplifiedCustomerText } from "@/lib/report/reading-locale";
import {
  HD_CENTERS,
  HD_MODERN_NOTICE_EN,
  HD_MODERN_NOTICE_ZH,
  type CenterId,
  type HumanDesignChart,
} from "./engine";
import {
  ANGLE_LABEL_EN,
  ANGLE_LABEL_ZH,
  AUTHORITY_META,
  CENTER_RULES,
  CHANNEL_DESC_ZH,
  DEFINITION_META,
  PROFILE_META,
  TYPE_META,
} from "./paid-reading-rules";

export type HumanDesignPaidSection = {
  number: number;
  title: string;
  body: string;
  highlight: string;
  caution: string;
  action: string;
};

export type HumanDesignPaidReading = {
  sections: HumanDesignPaidSection[];
  hanCount: number;
};

function countHan(text: string): number {
  return (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
}

const EXTRA_HANS: Array<[string, string]> = [
  ["顯著", "显著"], ["显着", "显著"], ["透過", "通过"], ["透过", "通过"],
  ["劇", "剧"], ["嘩", "哗"], ["悅", "悦"], ["憤", "愤"], ["懸", "悬"],
  ["拚", "拼"], ["搶", "抢"], ["渾", "浑"], ["湧", "涌"], ["燈", "灯"],
  ["篤", "笃"], ["織", "织"], ["蘊", "蕴"], ["詢", "询"], ["誰", "谁"],
  ["誼", "谊"], ["譯", "译"], ["賞", "赏"], ["軸", "轴"], ["週", "周"],
  ["遊", "游"], ["鏡", "镜"], ["鑼", "锣"], ["閃", "闪"],
  ["類", "类"], ["圖", "图"], ["體", "体"], ["系", "系"], ["係", "系"],
  ["頭", "头"], ["腦", "脑"], ["邏", "逻"], ["輯", "辑"], ["嚨", "咙"],
  ["薦", "荐"], ["覺", "觉"], ["情緒", "情绪"], ["緒", "绪"], ["個", "个"],
  ["這", "这"], ["為", "为"], ["與", "与"], ["於", "于"], ["會", "会"],
  ["對", "对"], ["說", "说"], ["語", "语"], ["詞", "词"], ["讀", "读"],
  ["寫", "写"], ["記", "记"], ["錄", "录"], ["歷", "历"], ["來", "来"],
  ["後", "后"], ["裡", "里"], ["變", "变"], ["動", "动"], ["開", "开"],
  ["關", "关"], ["長", "长"], ["線", "线"], ["節", "节"], ["點", "点"],
  ["組", "组"], ["處", "处"], ["創", "创"], ["發", "发"], ["現", "现"],
  ["實", "实"], ["際", "际"], ["穩", "稳"], ["紮", "扎"], ["準", "准"],
  ["確", "确"], ["認", "认"], ["驗", "验"], ["證", "证"], ["據", "据"],
  ["條", "条"], ["約", "约"], ["計", "计"], ["縮", "缩"], ["減", "减"],
  ["總", "总"], ["並", "并"], ["僅", "仅"], ["從", "从"], ["將", "将"],
  ["當", "当"], ["著", "着"], ["無", "无"], ["幾", "几"], ["單", "单"],
  ["雙", "双"], ["專", "专"], ["學", "学"], ["習", "习"], ["積", "积"],
  ["層", "层"], ["獨", "独"], ["難", "难"], ["雜", "杂"], ["錯", "错"],
  ["誤", "误"], ["覆", "复"], ["複", "复"], ["豐", "丰"], ["調", "调"],
  ["養", "养"], ["護", "护"], ["顧", "顾"], ["讓", "让"], ["給", "给"],
  ["卻", "却"], ["練", "练"], ["壓", "压"], ["邊", "边"], ["歸", "归"],
  ["結", "结"], ["構", "构"], ["態", "态"], ["勢", "势"], ["質", "质"],
  ["價", "价"], ["觀", "观"], ["範", "范"], ["圍", "围"], ["餘", "余"],
  ["標", "标"], ["籤", "签"], ["簽", "签"], ["簡", "简"], ["慣", "惯"],
  ["責", "责"], ["補", "补"], ["貼", "贴"], ["預", "预"], ["險", "险"],
  ["驚", "惊"], ["亂", "乱"], ["煩", "烦"], ["協", "协"], ["過", "过"],
  ["達", "达"], ["離", "离"], ["斂", "敛"], ["細", "细"], ["膩", "腻"],
  ["斷", "断"], ["顯", "显"], ["應", "应"], ["帶", "带"], ["進", "进"],
  ["還", "还"], ["優", "优"], ["屬", "属"], ["區", "区"], ["權", "权"],
  ["導", "导"], ["輪", "轮"], ["換", "换"], ["載", "载"], ["釋", "释"],
  ["觸", "触"], ["擊", "击"], ["衝", "冲"], ["沖", "冲"], ["順", "顺"],
  ["運", "运"], ["風", "风"], ["熱", "热"], ["財", "财"], ["務", "务"],
  ["職", "职"], ["擴", "扩"], ["緩", "缓"], ["鬆", "松"], ["緊", "紧"],
  ["繞", "绕"], ["彎", "弯"], ["圓", "圆"], ["傾", "倾"], ["聽", "听"],
  ["議", "议"], ["籌", "筹"], ["備", "备"], ["醞", "酝"], ["釀", "酿"],
  ["隱", "隐"], ["畫", "画"], ["劃", "划"], ["訊", "讯"], ["彈", "弹"],
  ["築", "筑"], ["堅", "坚"], ["執", "执"], ["競", "竞"], ["維", "维"],
  ["續", "续"], ["舊", "旧"], ["捨", "舍"], ["師", "师"], ["啟", "启"],
  ["療", "疗"], ["癒", "愈"], ["錨", "锚"], ["題", "题"], ["擇", "择"],
  ["經", "经"], ["統", "统"], ["傳", "传"], ["轉", "转"], ["環", "环"],
  ["夠", "够"], ["遠", "远"], ["該", "该"], ["適", "适"], ["連", "连"],
  ["遲", "迟"], ["輕", "轻"], ["終", "终"], ["損", "损"], ["歡", "欢"],
  ["樂", "乐"], ["愛", "爱"], ["願", "愿"], ["夢", "梦"], ["聲", "声"],
  ["講", "讲"], ["談", "谈"], ["論", "论"], ["問", "问"], ["陰", "阴"],
  ["陽", "阳"], ["內", "内"], ["鬧", "闹"], ["靜", "静"], ["淨", "净"],
  ["溫", "温"], ["潔", "洁"], ["慮", "虑"], ["辦", "办"], ["幫", "帮"],
  ["壞", "坏"], ["裝", "装"], ["攤", "摊"], ["擺", "摆"], ["擔", "担"],
  ["攬", "揽"], ["託", "托"], ["賺", "赚"], ["賠", "赔"], ["綁", "绑"],
  ["鋒", "锋"], ["飽", "饱"], ["顆", "颗"], ["貫", "贯"], ["別", "别"],
  ["門", "门"], ["戶", "户"], ["牆", "墙"], ["廳", "厅"], ["國", "国"],
  ["鄉", "乡"], ["鎮", "镇"], ["徑", "径"], ["橋", "桥"], ["雲", "云"],
  ["霧", "雾"], ["葉", "叶"], ["樹", "树"], ["種", "种"], ["鳥", "鸟"],
  ["魚", "鱼"], ["龍", "龙"], ["馬", "马"], ["豬", "猪"], ["雞", "鸡"],
  ["晝", "昼"], ["們", "们"], ["嗎", "吗"], ["囉", "啰"], ["兒", "儿"],
  ["隻", "只"], ["項", "项"], ["冊", "册"], ["韻", "韵"], ["氣", "气"],
  ["慾", "欲"], ["臉", "脸"], ["頸", "颈"], ["脈", "脉"], ["髮", "发"],
  ["齒", "齿"], ["識", "识"], ["聰", "聪"], ["鈍", "钝"], ["塗", "涂"],
  ["紛", "纷"], ["擾", "扰"], ["惱", "恼"], ["憂", "忧"], ["鬱", "郁"],
  ["悶", "闷"], ["懼", "惧"], ["厲", "厉"], ["惡", "恶"], ["醜", "丑"],
  ["澀", "涩"], ["鹹", "咸"], ["濃", "浓"], ["爛", "烂"], ["蕪", "芜"],
  ["寧", "宁"], ["齊", "齐"], ["華", "华"], ["麗", "丽"], ["絕", "绝"],
  ["勝", "胜"], ["贏", "赢"], ["須", "须"], ["憑", "凭"], ["審", "审"],
  ["視", "视"], ["聞", "闻"], ["嚐", "尝"], ["嘗", "尝"], ["試", "试"],
  ["尋", "寻"], ["趕", "赶"], ["領", "领"], ["訓", "训"], ["礪", "砺"],
  ["鍛", "锻"], ["鍊", "炼"], ["燒", "烧"], ["設", "设"], ["銳", "锐"],
  ["盪", "荡"], ["佈", "布"], ["鎖", "锁"], ["虛", "虚"], ["負", "负"],
  ["綱", "纲"], ["繫", "系"], ["張", "张"], ["虧", "亏"], ["殘", "残"],
  ["飛", "飞"], ["帳", "账"], ["賬", "账"], ["諮", "咨"], ["謹", "谨"],
  ["碼", "码"], ["頻", "频"], ["檯", "台"], ["闊", "阔"], ["寬", "宽"],
  ["團", "团"], ["頓", "顿"], ["幹", "干"], ["勁", "劲"], ["揮", "挥"],
  ["夥", "伙"], ["釐", "厘"], ["軌", "轨"], ["絡", "络"], ["賢", "贤"],
  ["獻", "献"], ["輩", "辈"], ["萬", "万"], ["眾", "众"], ["勞", "劳"],
  ["費", "费"], ["傷", "伤"], ["戀", "恋"], ["謀", "谋"], ["筆", "笔"],
  ["澤", "泽"], ["綿", "绵"], ["遷", "迁"], ["決", "决"], ["乾", "干"],
  ["濕", "湿"], ["暢", "畅"], ["礙", "碍"], ["昇", "升"], ["興", "兴"],
  ["榮", "荣"], ["貴", "贵"], ["貧", "贫"], ["餓", "饿"], ["饑", "饥"],
  ["閒", "闲"], ["棲", "栖"], ["躍", "跃"], ["臥", "卧"], ["牽", "牵"],
  ["掛", "挂"], ["憶", "忆"], ["懷", "怀"], ["擁", "拥"], ["衛", "卫"],
  ["棄", "弃"], ["儲", "储"], ["繩", "绳"], ["網", "网"], ["絲", "丝"],
  ["縷", "缕"], ["塊", "块"], ["頁", "页"], ["殼", "壳"], ["鬚", "须"],
  ["鬍", "胡"], ["額", "额"], ["頰", "颊"], ["膽", "胆"], ["腸", "肠"],
  ["臟", "脏"], ["淚", "泪"], ["營", "营"], ["兩", "两"], ["儀", "仪"],
  ["偽", "伪"], ["側", "侧"], ["偵", "侦"], ["俠", "侠"], ["倆", "俩"],
  ["儉", "俭"], ["債", "债"], ["償", "偿"], ["兌", "兑"], ["則", "则"],
  ["刪", "删"], ["劍", "剑"], ["醫", "医"], ["賣", "卖"], ["縣", "县"],
  ["參", "参"], ["疊", "叠"], ["號", "号"], ["響", "响"], ["園", "园"],
  ["場", "场"], ["壇", "坛"], ["墳", "坟"], ["壟", "垄"], ["墾", "垦"],
  ["報", "报"], ["夾", "夹"], ["奪", "夺"], ["奮", "奋"], ["獎", "奖"],
  ["婦", "妇"], ["薑", "姜"], ["娛", "娱"], ["憲", "宪"], ["寶", "宝"],
  ["爾", "尔"], ["塵", "尘"], ["崗", "岗"], ["島", "島"], ["島", "岛"],
  ["嶺", "岭"], ["幣", "币"], ["帥", "帅"], ["庫", "库"], ["廟", "庙"],
  ["異", "异"], ["繼", "继"], ["憐", "怜"], ["掃", "扫"], ["揚", "扬"],
  ["擋", "挡"], ["揭", "揭"], ["攜", "携"], ["攝", "摄"], ["撐", "撑"],
  ["晉", "晋"], ["曉", "晓"], ["暈", "晕"], ["術", "术"], ["檔", "档"],
  ["樓", "楼"], ["機", "机"], ["橫", "横"], ["畢", "毕"], ["匯", "汇"],
  ["漢", "汉"], ["湯", "汤"], ["溝", "沟"], ["沒", "没"], ["測", "测"],
  ["濟", "济"], ["渦", "涡"], ["澱", "淀"], ["濾", "滤"], ["災", "灾"],
  ["煉", "炼"], ["紀", "纪"], ["納", "纳"], ["縱", "纵"], ["繪", "绘"],
  ["編", "编"], ["罰", "罚"], ["聯", "联"], ["脫", "脱"], ["藝", "艺"],
  ["薦", "荐"], ["獲", "获"], ["雖", "虽"], ["規", "规"], ["討", "讨"],
  ["診", "诊"], ["謂", "谓"], ["賽", "赛"], ["趙", "赵"], ["較", "较"],
  ["針", "针"], ["礎", "础"], ["暫", "暂"], ["殺", "杀"], ["諾", "诺"],
  ["饋", "馈"], ["鍵", "键"], ["贈", "赠"], ["訪", "访"], ["誠", "诚"],
  ["課", "课"], ["跡", "迹"], ["輯", "辑"], ["郵", "邮"], ["鑑", "鉴"],
  ["閉", "闭"], ["閱", "阅"], ["隊", "队"], ["陸", "陆"], ["韓", "韩"],
  ["駕", "驾"], ["鬥", "斗"], ["鵝", "鹅"], ["黨", "党"], ["齡", "龄"],
  ["綠", "绿"], ["藍", "蓝"], ["銀", "银"], ["駐", "驻"], ["併", "并"],
  ["採", "采"], ["靈", "灵"], ["搖", "摇"], ["憊", "惫"], ["覽", "览"],
  ["廣", "广"], ["蒐", "搜"], ["潛", "潜"], ["穫", "获"], ["丟", "丢"],
  ["倖", "幸"], ["僥", "侥"], ["勵", "励"], ["攏", "拢"], ["槓", "杠"],
  ["狹", "狭"], ["紙", "纸"], ["績", "绩"], ["繃", "绷"], ["腳", "脚"],
  ["諧", "谐"], ["貢", "贡"], ["貪", "贪"], ["軍", "军"], ["邁", "迈"],
  ["釘", "钉"], ["鋸", "锯"], ["鑽", "钻"], ["闢", "辟"], ["驟", "骤"],
  ["蛻", "蜕"], ["掙", "挣"], ["紮", "扎"], ["閘", "闸"], ["數", "数"],
  ["覺", "觉"], ["脈", "脉"], ["數", "数"], ["歲", "岁"], ["篩", "筛"],
];

function toHans(text: string): string {
  let out = toSimplifiedCustomerText(text);
  for (const [src, dst] of EXTRA_HANS) {
    if (out.includes(src)) out = out.replaceAll(src, dst);
  }
  out = out.replaceAll("显着", "显著").replaceAll("透过", "通过").replaceAll("计画", "计划");
  return out;
}

function centerName(id: CenterId): string {
  return HD_CENTERS.find((c) => c.id === id)?.zhHant ?? id;
}

function buildTraditionalSections(chart: HumanDesignChart): HumanDesignPaidSection[] {
  const tMeta = TYPE_META[chart.type];
  const aMeta = AUTHORITY_META[chart.authority];
  const dMeta = DEFINITION_META[chart.definition];
  const pMeta = PROFILE_META[chart.profile] ?? {
    zh: `${chart.profile} 人生角色`,
    en: `${chart.profile} Profile`,
    summary: `意識面第 ${chart.personalitySunLine} 爻搭配潛意識面第 ${chart.designSunLine} 爻，展現雙軌交織的應世方式。`,
    growth: "同時照顧好自己習慣表露的一面與不自覺運作的底色。",
  };

  const definedSet = new Set<CenterId>(chart.definedCenters);

  // Ch. 1: All 9 centers individually
  const centerLines = HD_CENTERS.map((c) => {
    const isDef = definedSet.has(c.id);
    const status = isDef ? "已定義" : "開放";
    const rule = isDef ? CENTER_RULES[c.id].defined : CENTER_RULES[c.id].undefined;
    return `${c.zhHant}（${status}）：${rule}`;
  }).join("");

  const sec1: HumanDesignPaidSection = {
    number: 1,
    title: "一、九大能量中心逐一解讀",
    body: `${HD_MODERN_NOTICE_ZH}你的能量分布為已定義 ${chart.definedCenters.length} 個、開放 ${chart.undefinedCenters.length} 個。${centerLines}`,
    highlight: chart.definedCenters.length > 0
      ? `已定義的${chart.definedCenters.slice(0, 3).map(centerName).join("、")}是你最穩定的日常底盤。`
      : "九大中心皆為開放，代表你的能量感受高度隨著環境與同行對象變化。",
    caution: chart.undefinedCenters.length > 0
      ? "開放的中心最容易把旁人的節奏誤認為自己，先停頓換口氣再判別來源最省力。"
      : "九大中心全數定義時，留意別對外在變化過度固執。",
    action: chart.undefinedCenters.length > 0
      ? `每天留出安靜半小時檢視：今天緊繃的念頭，有幾成其實來自旁邊的人。`
      : "每週安排一次與不同背景夥伴對話，保持視野通透。",
  };

  // Ch. 2: Defined channels
  let chBody = "";
  let chHighlight = "";
  let chCaution = "";
  let chAction = "";
  if (chart.channels.length === 0) {
    chBody = "你的設計中沒有任何一條已定義通道，這是反映者獨有的結構。沒有固定連通的能量線路，代表你像清澈的鏡面一樣，能敏銳捕捉不同團隊、地點與時段裡流動的狀態。與其硬逼自己維持固定產能，不如把觀察與回饋當作天賦：走進合適的環境時，整個人會輕盈明亮起來；待在不對勁的場合時，疲憊與失望會第一時間替你敲醒警鐘。";
    chHighlight = "零通道的純淨開放結構，讓環境選擇成為最重要的人生工具。";
    chCaution = "避免長時間留在令你壓抑的圈子，也別拿別人的穩定速度責怪自己。";
    chAction = "列出三個讓你待完覺得輕鬆清爽的空間，本週多安排時間去那裡工作或休息。";
  } else {
    const chList = chart.channels
      .map((ch) => {
        const desc = CHANNEL_DESC_ZH[ch.key] ?? "連結兩個中心形成穩定互動的能量流。";
        return `${ch.gates[0]}-${ch.gates[1]} ${ch.zhHant}（${centerName(ch.centers[0])}連通${centerName(ch.centers[1])}）：${desc}`;
      })
      .join("");
    const extraBridge = chart.channels.length === 1
      ? "整張圖僅由這一條通道定錨，因此這條通道的節奏格外鮮明而穩定，是你最不易動搖的核心強項。其餘多數開放中心則替你保留了高度彈性的觀察雷達，既懂得集中火力，又能輕易體會身邊人的處境變化。把注意力放在你真正想經營的少數領域，比貪多廣撒更能做出辨識度。"
      : chart.channels.length === 2
        ? "兩條通道共同撐起你的穩定軸線，代表你同時具備兩套可靠的日常發力方式。留意這兩組主題怎麼互相支援，別在忙起來時只顧推動其中一條。"
        : "";
    chBody = `你的設計共有 ${chart.channels.length} 條已定義通道，形成「${dMeta.zh}」的連結格局。${dMeta.summary}${chList}${extraBridge}`;
    const first = chart.channels[0];
    chHighlight = chart.channels.length === 1
      ? `你的唯一通道 ${first.gates[0]}-${first.gates[1]} ${first.zhHant}，集中承載了最穩定的個人天賦線。`
      : `以 ${first.gates[0]}-${first.gates[1]} ${first.zhHant}為首，串起你穩定可靠的個人天賦線。`;
    chCaution = chart.definition === "split" || chart.definition === "triple_split" || chart.definition === "quadruple_split"
      ? "多組區塊分立時，容易誤以為自己缺了什麼，其實只需要適當換場地交流即可理順。"
      : "單一通道網絡運作順暢，留意別忽略未接通之處帶來的外部靈感。";
    chAction = `回顧過去一個月最有成就感的片段，圈出它對應到哪一條已定義通道，下次優先放大那個強項。`;
  }

  const sec2: HumanDesignPaidSection = {
    number: 2,
    title: "二、已定義通道與能量流向",
    body: chBody,
    highlight: chHighlight,
    caution: chCaution,
    action: chAction,
  };

  // Ch. 3: Profile
  const sec3: HumanDesignPaidSection = {
    number: 3,
    title: "三、人生角色與視角交叉",
    body: `你的人生角色是 ${pMeta.zh}，屬於${ANGLE_LABEL_ZH[chart.angle]}。意識面的太陽落在第 ${chart.personalitySunLine} 爻（出生時刻，你自覺且習慣向外展示的方式），潛意識面的太陽落在第 ${chart.designSunLine} 爻（設計時刻，太陽往前推算八十八度，連身體與旁人更容易先察覺的底色）。${pMeta.summary}${pMeta.growth}`,
    highlight: `認出「${chart.personalitySunLine} 爻自覺」與「${chart.designSunLine} 爻底色」的分工，能減少對自己的誤解。`,
    caution: "別只用意識面那條爻線的標準來要求自己，忽略潛意識層其實也在默默替你護航。",
    action: "詢問一位熟識你超過三年的朋友，他眼中的你最常顯出哪種風格，對照看看是不是另一條爻線的樣子。",
  };

  // Ch. 4: Life & Work Advice
  const sec4: HumanDesignPaidSection = {
    number: 4,
    title: "四、生活節奏與工作實踐建議",
    body: `你的類型是「${tMeta.zh}」，核心策略為「${tMeta.strategyZh}」，內在權威為「${aMeta.zh}」，定義型態為「${dMeta.zh}」。${tMeta.workAdvice}${tMeta.lifeAdvice}${aMeta.decisionDetail}在狀態順暢時，你會更常經驗到「${tMeta.signatureZh}」的踏實感；相反地，若開始反覆浮現「${tMeta.notSelfZh}」，通常代表步驟跑太快或正在替不適合你的期待硬撐，這正是放慢腳步、重新回到「${tMeta.strategyZh}」與「${aMeta.zh}」校準的訊號。`,
    highlight: `重大決定牢記兩步：先守「${tMeta.strategyZh}」，再依「${aMeta.zh}」拍板。`,
    caution: `把「${tMeta.notSelfZh}」當成提醒停看聽的儀表燈，而非責備自己的理由。`,
    action: aMeta.shortGuide,
  };

  return [sec1, sec2, sec3, sec4];
}

function buildEnglishSections(chart: HumanDesignChart): HumanDesignPaidSection[] {
  const tMeta = TYPE_META[chart.type];
  const aMeta = AUTHORITY_META[chart.authority];
  const dMeta = DEFINITION_META[chart.definition];
  const pMeta = PROFILE_META[chart.profile];
  const definedSet = new Set<CenterId>(chart.definedCenters);

  const centersEn = HD_CENTERS.map((c) => `${c.en} (${definedSet.has(c.id) ? "defined" : "open"})`).join(", ");
  const chEn = chart.channels.length === 0
    ? "No defined channels — Reflector openness mirrors the surrounding environment."
    : chart.channels.map((ch) => `${ch.key} ${ch.en}`).join("; ");

  return [
    {
      number: 1,
      title: "I. Nine Energy Centers",
      body: `${HD_MODERN_NOTICE_EN} ${chart.definedCenters.length} defined and ${chart.undefinedCenters.length} open centers: ${centersEn}.`,
      highlight: "Defined centers anchor steady consistency; open centers amplify awareness of your surroundings.",
      caution: "Pause before adopting urgency or emotion picked up from open centers.",
      action: "Take thirty quiet minutes daily to sort what feels truly yours from external noise.",
    },
    {
      number: 2,
      title: "II. Defined Channels & Flow",
      body: `Definition: ${dMeta.en}. Active channels (${chart.channels.length}): ${chEn}.`,
      highlight: chart.channels.length > 0 ? `Primary flow runs through ${chart.channels[0].key} ${chart.channels[0].en}.` : "Environment quality is your core compass.",
      caution: "Avoid forcing consistency where your design stays intentionally open.",
      action: "Note which tasks feel effortless this week and align them to your defined channels.",
    },
    {
      number: 3,
      title: "III. Profile & Angle",
      body: `Profile ${pMeta ? pMeta.en : chart.profile} (${ANGLE_LABEL_EN[chart.angle]}). Conscious Sun line ${chart.personalitySunLine} pairs with unconscious Design Sun line ${chart.designSunLine}.`,
      highlight: `Balance conscious line ${chart.personalitySunLine} with unconscious line ${chart.designSunLine}.`,
      caution: "Do not judge yourself solely through the conscious line.",
      action: "Ask a longtime friend which steady pattern they notice first in you.",
    },
    {
      number: 4,
      title: "IV. Life & Work Practice",
      body: `Type: ${tMeta.en}. Strategy: ${tMeta.strategyEn}. Authority: ${aMeta.en}. Aligning to strategy and authority invites steady clarity instead of chronic friction.`,
      highlight: `Two-step anchor: ${tMeta.strategyEn}, then honor ${aMeta.en}.`,
      caution: "Treat rising resistance as a pacing signal rather than failure.",
      action: "Sleep or pause on major commitments according to your authority rhythm.",
    },
  ];
}

export function buildHumanDesignPaidReading(
  chart: HumanDesignChart,
  locale: Locale = "zh-Hant",
): HumanDesignPaidReading {
  if (locale === "en") {
    return { sections: buildEnglishSections(chart), hanCount: 0 };
  }
  let sections = buildTraditionalSections(chart);
  if (locale === "zh-Hans") {
    sections = sections.map((s) => ({
      number: s.number,
      title: toHans(s.title),
      body: toHans(s.body),
      highlight: toHans(s.highlight),
      caution: toHans(s.caution),
      action: toHans(s.action),
    }));
  }
  const all = sections.map((s) => `${s.body}${s.highlight}${s.caution}${s.action}`).join("");
  return { sections, hanCount: countHan(all) };
}
