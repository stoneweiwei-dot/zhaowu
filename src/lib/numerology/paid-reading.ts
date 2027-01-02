/**
 * Modern Pythagorean Numerology paid reading engine.
 *
 * Keeps `src/lib/numerology.ts` (`calculateLifeNumber` and `NUMEROLOGY_PROFILES`)
 * 100% untouched for backwards compatibility and free-vs-paid separation.
 *
 * Explicitly labeled as a modern Pythagorean method, NOT classical ancient texts.
 * Zero name-based numbers, zero cross-system terms, zero English labels in
 * Chinese prose, zero leaked Traditional-only glyphs in zh-Hans, and zero Han in en.
 */

import type { Locale } from "@/lib/i18n";
import { calculateLifeNumber, sumDigits, type LifeNumber } from "@/lib/numerology";
import { toSimplifiedCustomerText } from "@/lib/report/reading-locale";
import {
  BIRTHDAY_RULES,
  CHALLENGE_RULES,
  DIGIT_ARCHETYPE_EN,
  DIGIT_ARCHETYPE_ZH,
  DIGIT_FLAVOR_EN,
  DIGIT_FLAVOR_ZH,
  LP_GROUP_YEAR_NOTE_ZH,
  LP_LONG_LINE_ZH,
  LP_STYLE_IN_YEAR_ZH,
  lpToYearBucket,
  PAIR_ACCENT_ZH,
  PAIR_MODE_ZH,
  PERSONAL_YEAR_RULES,
  PINNACLE_RULES,
  type BirthdayNum,
  type ChallengeNum,
  type LifePathNum,
  type PinnacleNum,
  type SingleDigit,
} from "./paid-reading-rules";

export const METHOD_DISCLOSURE_ZH =
  "本卷生命路徑數採西元出生年月日八碼全串相加、保留 11／22／33 大師數的規則；屬現代畢達哥拉斯派生命靈數方法，並非傳統古籍命理。";

export const METHOD_DISCLOSURE_EN =
  "This reading calculates the Life Path number by summing all eight YYYYMMDD digits while keeping 11/22/33 master numbers. It is a modern Pythagorean numerology method, not a classical ancient text.";

export type NumerologyPaidSection = {
  number: number;
  title: string;
  body: string;
  highlight: string;
  caution: string;
  action: string;
};

export type BirthdayNumberResult = {
  rawDay: number;
  number: BirthdayNum;
  single: SingleDigit;
  isMaster: boolean;
  steps: number[];
  compoundDigits: [number, number] | null;
};

export type PersonalYearResult = {
  referenceYear: number;
  monthReduced: SingleDigit;
  dayReduced: SingleDigit;
  yearReduced: SingleDigit;
  yearSteps: number[];
  sum: number;
  number: SingleDigit;
  steps: number[];
};

export type CycleStage = {
  index: 1 | 2 | 3 | 4;
  label: string;
  startAge: number;
  endAge: number | null;
  ageRangeLabel: string;
  pinnacle: PinnacleNum;
  challenge: ChallengeNum;
  isCurrent: boolean;
};

export type PinnaclesAndChallengesResult = {
  referenceYear: number;
  age: number;
  monthReduced: SingleDigit;
  dayReduced: SingleDigit;
  birthYearReduced: SingleDigit;
  lpSingle: SingleDigit;
  firstEndAge: number;
  pinnacles: [PinnacleNum, PinnacleNum, PinnacleNum, PinnacleNum];
  challenges: [ChallengeNum, ChallengeNum, ChallengeNum, ChallengeNum];
  stages: [CycleStage, CycleStage, CycleStage, CycleStage];
  currentStage: CycleStage;
};

export type NumerologyPaidReading = {
  lifePath: {
    number: LifeNumber;
    single: SingleDigit;
    digits: number[];
    steps: number[];
  };
  birthday: BirthdayNumberResult;
  personalYear: PersonalYearResult;
  cycles: PinnaclesAndChallengesResult;
  sections: NumerologyPaidSection[];
  hanCount: number;
};

export function reduceSingle(value: number): SingleDigit {
  let v = Math.abs(Math.trunc(value));
  while (v > 9) {
    v = sumDigits(v);
  }
  return (v === 0 ? 9 : v) as SingleDigit;
}

export function reduceSingleWithSteps(value: number): { value: SingleDigit; steps: number[] } {
  let v = Math.abs(Math.trunc(value));
  const steps: number[] = [v];
  while (v > 9) {
    v = sumDigits(v);
    steps.push(v);
  }
  return { value: v as SingleDigit, steps };
}

export function reduceKeep1122(value: number): PinnacleNum {
  let v = Math.abs(Math.trunc(value));
  while (v > 9 && v !== 11 && v !== 22) {
    v = sumDigits(v);
  }
  return v as PinnacleNum;
}

export function reduceKeep1122WithSteps(value: number): { value: BirthdayNum; steps: number[] } {
  let v = Math.abs(Math.trunc(value));
  const steps: number[] = [v];
  while (v > 9 && v !== 11 && v !== 22) {
    v = sumDigits(v);
    steps.push(v);
  }
  return { value: v as BirthdayNum, steps };
}

export function calculateBirthdayNumber(day: number): BirthdayNumberResult {
  const rawDay = Math.trunc(day);
  const { value, steps } = reduceKeep1122WithSteps(rawDay);
  const single = reduceSingle(value);
  const compoundDigits: [number, number] | null =
    rawDay >= 10 ? [Math.floor(rawDay / 10), rawDay % 10] : null;
  return {
    rawDay,
    number: value,
    single,
    isMaster: value === 11 || value === 22,
    steps,
    compoundDigits,
  };
}

export function calculatePersonalYear(
  month: number,
  day: number,
  referenceYear: number = new Date().getFullYear(),
): PersonalYearResult {
  const m = reduceSingle(month);
  const d = reduceSingle(day);
  const yr = reduceSingleWithSteps(referenceYear);
  const total = m + d + yr.value;
  const reduced = reduceSingleWithSteps(total);
  return {
    referenceYear,
    monthReduced: m,
    dayReduced: d,
    yearReduced: yr.value,
    yearSteps: yr.steps,
    sum: total,
    number: reduced.value,
    steps: reduced.steps,
  };
}

export function calculatePinnaclesAndChallenges(
  year: number,
  month: number,
  day: number,
  referenceYear: number = new Date().getFullYear(),
): PinnaclesAndChallengesResult {
  const lpRes = calculateLifeNumber(year, month, day);
  const lpSingle = reduceSingle(lpRes.number);
  const m = reduceSingle(month);
  const d = reduceSingle(day);
  const birthYearReduced = reduceSingle(year);

  const p1 = reduceKeep1122(m + d);
  const p2 = reduceKeep1122(d + birthYearReduced);
  const p3 = reduceKeep1122(p1 + p2);
  const p4 = reduceKeep1122(m + birthYearReduced);

  const c1 = Math.abs(m - d) as ChallengeNum;
  const c2 = Math.abs(d - birthYearReduced) as ChallengeNum;
  const c3 = Math.abs(c1 - c2) as ChallengeNum;
  const c4 = Math.abs(m - birthYearReduced) as ChallengeNum;

  const firstEndAge = 36 - lpSingle;
  const secondEndAge = firstEndAge + 9;
  const thirdEndAge = secondEndAge + 9;
  const age = referenceYear - year;

  const ranges: Array<{ index: 1 | 2 | 3 | 4; label: string; startAge: number; endAge: number | null; pinnacle: PinnacleNum; challenge: ChallengeNum }> = [
    { index: 1, label: "第一段", startAge: 0, endAge: firstEndAge, pinnacle: p1, challenge: c1 },
    { index: 2, label: "第二段", startAge: firstEndAge + 1, endAge: secondEndAge, pinnacle: p2, challenge: c2 },
    { index: 3, label: "第三段", startAge: secondEndAge + 1, endAge: thirdEndAge, pinnacle: p3, challenge: c3 },
    { index: 4, label: "第四段", startAge: thirdEndAge + 1, endAge: null, pinnacle: p4, challenge: c4 },
  ];

  const stages = ranges.map((r) => {
    const isCurrent = r.endAge === null ? age >= r.startAge : age <= r.endAge && age >= r.startAge;
    return {
      ...r,
      ageRangeLabel: r.endAge === null ? `${r.startAge} 歲以後` : `${r.startAge}–${r.endAge} 歲`,
      isCurrent,
    };
  }) as [CycleStage, CycleStage, CycleStage, CycleStage];

  // Fallback for pre-birth referenceYear (age < 0): pinpoint stage 1 cleanly.
  if (!stages.some((s) => s.isCurrent)) {
    stages[0].isCurrent = true;
  }
  const currentStage = stages.find((s) => s.isCurrent) ?? stages[0];

  return {
    referenceYear,
    age,
    monthReduced: m,
    dayReduced: d,
    birthYearReduced,
    lpSingle,
    firstEndAge,
    pinnacles: [p1, p2, p3, p4],
    challenges: [c1, c2, c3, c4],
    stages,
    currentStage,
  };
}

function classifyPair(lp: LifePathNum, bd: BirthdayNum): keyof typeof PAIR_MODE_ZH {
  if ((lp === 11 && bd === 11) || (lp === 22 && bd === 22)) return "same_master";
  const lpS = reduceSingle(lp);
  const bdS = reduceSingle(bd);
  if (lpS === bdS) return "same_core";
  const lpOdd = lpS % 2 === 1;
  const bdOdd = bdS % 2 === 1;
  if (lpOdd && bdOdd) return "both_odd";
  if (!lpOdd && !bdOdd) return "both_even";
  return "odd_even";
}

function formatNumLabel(n: LifePathNum | BirthdayNum): string {
  return `${n} 號`;
}

function countHan(text: string): number {
  return (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
}

const EXTRA_HANS: Array<[string, string]> = [
  ["顯著", "显著"], ["显着", "显著"], ["透過", "通过"], ["透过", "通过"],
  ["丟", "丢"], ["倖", "幸"], ["僥", "侥"], ["勵", "励"], ["嘗", "尝"],
  ["攏", "拢"], ["槓", "杠"], ["狹", "狭"], ["簽", "签"], ["紙", "纸"],
  ["績", "绩"], ["繃", "绷"], ["腳", "脚"], ["諧", "谐"], ["貢", "贡"],
  ["貪", "贪"], ["軍", "军"], ["邁", "迈"], ["釘", "钉"], ["鋸", "锯"],
  ["鑽", "钻"], ["闢", "辟"], ["驟", "骤"], ["計", "计"], ["畫", "画"],
  ["採", "采"], ["靈", "灵"], ["畢", "毕"], ["達", "达"], ["搖", "摇"],
  ["籤", "签"], ["憊", "惫"], ["覽", "览"], ["廣", "广"], ["蒐", "搜"],
  ["儲", "储"], ["擇", "择"], ["統", "统"], ["歷", "历"], ["壓", "压"],
  ["衝", "冲"], ["沖", "冲"], ["潛", "潜"], ["穫", "获"], ["擺", "摆"],
  ["盪", "荡"], ["迴", "回"], ["紮", "扎"], ["鋪", "铺"], ["擔", "担"],
  ["託", "托"], ["夠", "够"], ["餘", "余"], ["註", "注"], ["載", "载"],
  ["釋", "释"], ["觸", "触"], ["擊", "击"], ["順", "顺"], ["運", "运"],
  ["風", "风"], ["熱", "热"], ["財", "财"], ["務", "务"], ["職", "职"],
  ["擴", "扩"], ["緩", "缓"], ["鬆", "松"], ["緊", "紧"], ["繞", "绕"],
  ["彎", "弯"], ["圓", "圆"], ["傾", "倾"], ["聽", "听"], ["議", "议"],
  ["籌", "筹"], ["備", "备"], ["醞", "酝"], ["釀", "酿"], ["隱", "隐"],
  ["畫", "画"], ["劃", "划"], ["訊", "讯"], ["彈", "弹"], ["築", "筑"],
  ["堅", "坚"], ["執", "执"], ["競", "竞"], ["維", "维"], ["續", "续"],
  ["舊", "旧"], ["捨", "舍"], ["師", "师"], ["啟", "启"], ["療", "疗"],
  ["癒", "愈"], ["錨", "锚"], ["題", "题"], ["經", "经"], ["傳", "传"],
  ["轉", "转"], ["環", "环"], ["遠", "远"], ["該", "该"], ["適", "适"],
  ["連", "连"], ["遲", "迟"], ["輕", "轻"], ["終", "终"], ["損", "损"],
  ["歡", "欢"], ["樂", "乐"], ["愛", "爱"], ["願", "愿"], ["夢", "梦"],
  ["聲", "声"], ["講", "讲"], ["談", "谈"], ["論", "论"], ["問", "问"],
  ["陰", "阴"], ["陽", "阳"], ["內", "内"], ["鬧", "闹"], ["靜", "静"],
  ["淨", "净"], ["溫", "温"], ["潔", "洁"], ["慮", "虑"], ["辦", "办"],
  ["幫", "帮"], ["壞", "坏"], ["裝", "装"], ["攤", "摊"], ["攬", "揽"],
  ["賺", "赚"], ["賠", "赔"], ["綁", "绑"], ["鋒", "锋"], ["飽", "饱"],
  ["露", "露"], ["顆", "颗"], ["貫", "贯"], ["別", "别"], ["門", "门"],
  ["窗", "窗"], ["戶", "户"], ["牆", "墙"], ["廳", "厅"], ["國", "国"],
  ["鄉", "乡"], ["鎮", "镇"], ["徑", "径"], ["橋", "桥"], ["雲", "云"],
  ["霧", "雾"], ["葉", "叶"], ["樹", "树"], ["種", "种"], ["鳥", "鸟"],
  ["魚", "鱼"], ["龍", "龙"], ["馬", "马"], ["豬", "猪"], ["雞", "鸡"],
  ["晝", "昼"], ["們", "们"], ["嗎", "吗"], ["囉", "啰"], ["兒", "儿"],
  ["隻", "只"], ["項", "项"], ["冊", "册"], ["詞", "词"], ["韻", "韵"],
  ["氣", "气"], ["慾", "欲"], ["腦", "脑"], ["頭", "头"], ["臉", "脸"],
  ["頸", "颈"], ["脈", "脉"], ["髮", "发"], ["齒", "齿"], ["識", "识"],
  ["聰", "聪"], ["鈍", "钝"], ["塗", "涂"], ["紛", "纷"], ["擾", "扰"],
  ["惱", "恼"], ["憂", "忧"], ["鬱", "郁"], ["悶", "闷"], ["懼", "惧"],
  ["厲", "厉"], ["惡", "恶"], ["醜", "丑"], ["澀", "涩"], ["鹹", "咸"],
  ["濃", "浓"], ["爛", "烂"], ["蕪", "芜"], ["寧", "宁"], ["齊", "齐"],
  ["華", "华"], ["麗", "丽"], ["絕", "绝"], ["勝", "胜"], ["贏", "赢"],
  ["當", "当"], ["須", "须"], ["憑", "凭"], ["審", "审"], ["視", "视"],
  ["聞", "闻"], ["嚐", "尝"], ["試", "试"], ["尋", "寻"], ["趕", "赶"],
  ["領", "领"], ["訓", "训"], ["礪", "砺"], ["鍛", "锻"], ["鍊", "炼"],
  ["燒", "烧"], ["設", "设"], ["銳", "锐"], ["佈", "布"], ["鎖", "锁"],
  ["虛", "虚"], ["負", "负"], ["綱", "纲"], ["繫", "系"], ["張", "张"],
  ["虧", "亏"], ["殘", "残"], ["飛", "飞"], ["帳", "账"], ["賬", "账"],
  ["諮", "咨"], ["謹", "谨"], ["碼", "码"], ["頻", "频"], ["檯", "台"],
  ["闊", "阔"], ["寬", "宽"], ["團", "团"], ["頓", "顿"], ["幹", "干"],
  ["勁", "劲"], ["揮", "挥"], ["夥", "伙"], ["釐", "厘"], ["軌", "轨"],
  ["絡", "络"], ["賢", "贤"], ["獻", "献"], ["輩", "辈"], ["萬", "万"],
  ["眾", "众"], ["勞", "劳"], ["費", "费"], ["傷", "伤"], ["戀", "恋"],
  ["謀", "谋"], ["筆", "笔"], ["澤", "泽"], ["綿", "绵"], ["遷", "迁"],
  ["決", "决"], ["乾", "干"], ["濕", "湿"], ["暢", "畅"], ["礙", "碍"],
  ["昇", "升"], ["興", "兴"], ["榮", "荣"], ["貴", "贵"], ["貧", "贫"],
  ["餓", "饿"], ["饑", "饥"], ["閒", "闲"], ["棲", "栖"], ["躍", "跃"],
  ["臥", "卧"], ["牽", "牵"], ["掛", "挂"], ["憶", "忆"], ["懷", "怀"],
  ["擁", "拥"], ["衛", "卫"], ["棄", "弃"], ["繩", "绳"], ["網", "网"],
  ["絲", "丝"], ["縷", "缕"], ["塊", "块"], ["頁", "页"], ["殼", "壳"],
  ["鬚", "须"], ["鬍", "胡"], ["額", "额"], ["頰", "颊"], ["膽", "胆"],
  ["腸", "肠"], ["臟", "脏"], ["淚", "泪"], ["營", "营"], ["兩", "两"],
  ["價", "价"], ["儀", "仪"], ["偽", "伪"], ["側", "侧"], ["偵", "侦"],
  ["俠", "侠"], ["倆", "俩"], ["儉", "俭"], ["債", "债"], ["償", "偿"],
  ["兌", "兑"], ["則", "则"], ["刪", "删"], ["劍", "剑"], ["勢", "势"],
  ["區", "区"], ["醫", "医"], ["賣", "卖"], ["縣", "县"], ["參", "参"],
  ["疊", "叠"], ["號", "号"], ["響", "响"], ["園", "园"], ["圖", "图"],
  ["場", "场"], ["壇", "坛"], ["墳", "坟"], ["壟", "垄"], ["墾", "垦"],
  ["報", "报"], ["夾", "夹"], ["奪", "夺"], ["奮", "奋"], ["獎", "奖"],
  ["婦", "妇"], ["薑", "姜"], ["娛", "娱"], ["憲", "宪"], ["寶", "宝"],
  ["爾", "尔"], ["塵", "尘"], ["崗", "岗"], ["島", "岛"], ["嶺", "岭"],
  ["幣", "币"], ["帥", "帅"], ["庫", "库"], ["廟", "庙"], ["異", "异"],
  ["繼", "继"], ["憐", "怜"], ["掃", "扫"], ["揚", "扬"], ["擋", "挡"],
  ["揭", "揭"], ["攜", "携"], ["攝", "摄"], ["撐", "撑"], ["晉", "晋"],
  ["曉", "晓"], ["暈", "晕"], ["術", "术"], ["檔", "档"], ["樓", "楼"],
  ["機", "机"], ["橫", "横"], ["匯", "汇"], ["漢", "汉"], ["湯", "汤"],
  ["溝", "沟"], ["沒", "没"], ["測", "测"], ["濟", "济"], ["渦", "涡"],
  ["澱", "淀"], ["濾", "滤"], ["災", "灾"], ["煉", "炼"], ["紀", "纪"],
  ["納", "纳"], ["縱", "纵"], ["繪", "绘"], ["編", "编"], ["罰", "罚"],
  ["聯", "联"], ["脫", "脱"], ["藝", "艺"], ["薦", "荐"], ["獲", "获"],
  ["雖", "虽"], ["規", "规"], ["討", "讨"], ["診", "诊"], ["謂", "谓"],
  ["賽", "赛"], ["趙", "赵"], ["較", "较"], ["針", "针"], ["礎", "础"],
  ["暫", "暂"], ["殺", "杀"], ["諾", "诺"], ["饋", "馈"], ["鍵", "键"],
  ["讓", "让"], ["獨", "独"], ["專", "专"], ["盤", "盘"], ["歲", "岁"],
  ["階", "阶"], ["戰", "战"], ["個", "个"], ["數", "数"], ["這", "这"],
  ["為", "为"], ["與", "与"], ["於", "于"], ["會", "会"], ["對", "对"],
  ["說", "说"], ["語", "语"], ["讀", "读"], ["寫", "写"], ["記", "记"],
  ["錄", "录"], ["來", "来"], ["後", "后"], ["裡", "里"], ["變", "变"],
  ["動", "动"], ["開", "开"], ["關", "关"], ["長", "长"], ["線", "线"],
  ["節", "节"], ["點", "点"], ["組", "组"], ["處", "处"], ["覺", "觉"],
  ["創", "创"], ["發", "发"], ["現", "现"], ["實", "实"], ["際", "际"],
  ["穩", "稳"], ["準", "准"], ["確", "确"], ["認", "认"], ["驗", "验"],
  ["證", "证"], ["據", "据"], ["條", "条"], ["約", "约"], ["計", "计"],
  ["縮", "缩"], ["減", "减"], ["總", "总"], ["並", "并"], ["僅", "仅"],
  ["從", "从"], ["將", "将"], ["著", "着"], ["無", "无"], ["幾", "几"],
  ["單", "单"], ["雙", "双"], ["學", "学"], ["習", "习"], ["積", "积"],
  ["層", "层"], ["難", "难"], ["雜", "杂"], ["錯", "错"], ["誤", "误"],
  ["覆", "复"], ["複", "复"], ["豐", "丰"], ["調", "调"], ["養", "养"],
  ["護", "护"], ["顧", "顾"], ["給", "给"], ["卻", "却"], ["練", "练"],
  ["體", "体"], ["邊", "边"], ["歸", "归"], ["結", "结"], ["構", "构"],
  ["態", "态"], ["範", "范"], ["圍", "围"], ["標", "标"], ["簡", "简"],
  ["慣", "惯"], ["責", "责"], ["補", "补"], ["貼", "贴"], ["預", "预"],
  ["險", "险"], ["驚", "惊"], ["亂", "乱"], ["煩", "烦"], ["協", "协"],
  ["過", "过"], ["離", "离"], ["斂", "敛"], ["細", "细"], ["膩", "腻"],
  ["斷", "断"], ["顯", "显"], ["應", "应"], ["帶", "带"], ["進", "进"],
  ["還", "还"], ["優", "优"], ["屬", "属"], ["類", "类"], ["權", "权"],
  ["導", "导"], ["輪", "轮"], ["換", "换"], ["週", "周"], ["彙", "汇"],
  ["釐", "厘"], ["櫃", "柜"], ["樑", "梁"], ["鑰", "钥"], ["錶", "表"],
  ["軸", "轴"], ["龜", "龟"], ["驅", "驱"], ["顛", "颠"], ["鏡", "镜"],
  ["撿", "捡"], ["撫", "抚"], ["攔", "拦"], ["攪", "搅"], ["撈", "捞"],
  ["擠", "挤"], ["騰", "腾"], ["桿", "杆"], ["併", "并"], ["駐", "驻"],
  ["銀", "银"], ["藍", "蓝"], ["綠", "绿"], ["齡", "龄"], ["黨", "党"],
  ["鵝", "鹅"], ["鬥", "斗"], ["駕", "驾"], ["韓", "韩"], ["陸", "陆"],
  ["隊", "队"], ["閱", "阅"], ["閉", "闭"], ["鑑", "鉴"], ["郵", "邮"],
  ["輯", "辑"], ["跡", "迹"], ["課", "课"], ["誠", "诚"], ["訪", "访"],
  ["贈", "赠"], ["擁", "拥"], ["停損", "止损"], ["折衷", "折中"],
  ["質量", "质量"], ["品質", "品质"], ["資訊", "信息"],
  ["灑", "洒"], ["撥", "拨"], ["滯", "滞"], ["納", "纳"], ["貫", "贯"],
  ["踐", "践"], ["謙", "谦"], ["謹", "谨"], ["嚴", "严"], ["懈", "懈"],
  ["焦", "焦"], ["猶", "犹"], ["躊", "踌"], ["躇", "躇"], ["飄", "飘"],
  ["踏", "踏"], ["纖", "纤"], ["韌", "韧"], ["搶", "抢"], ["過", "过"],
  ["耗", "耗"], ["補", "补"], ["恢", "恢"], ["養", "养"], ["充", "充"],
  ["弛", "弛"], ["蹤", "踪"], ["疊", "叠"], ["攤", "摊"], ["檻", "槛"],
  ["燭", "烛"], ["燈", "灯"], ["霧", "雾"], ["灣", "湾"], ["灘", "滩"],
  ["轍", "辙"], ["艦", "舰"], ["帥", "帅"], ["幟", "帜"], ["歸", "归"],
  ["讓", "让"], ["請", "请"], ["許", "许"], ["詳", "详"], ["訴", "诉"],
  ["輔", "辅"], ["違", "违"], ["選", "选"], ["遞", "递"], ["邏", "逻"],
  ["遺", "遗"], ["鄰", "邻"], ["鄭", "郑"], ["鐘", "钟"], ["錢", "钱"],
  ["鏈", "链"], ["錦", "锦"], ["間", "间"], ["隨", "随"], ["鳴", "鸣"],
  ["鮮", "鲜"], ["殺", "杀"], ["軟", "软"], ["車", "车"], ["負", "负"],
  ["資", "资"], ["賦", "赋"], ["賴", "赖"], ["讚", "赞"], ["贊", "赞"],
  ["賞", "赏"], ["賠", "赔"], ["貼", "贴"], ["贈", "赠"], ["賺", "赚"],
  ["贏", "赢"], ["躍", "跃"], ["踩", "踩"], ["踐", "践"], ["轉", "转"],
  ["軟", "软"], ["較", "较"], ["輕", "轻"], ["輪", "轮"], ["輸", "输"],
  ["辭", "辞"], ["達", "达"], ["進", "进"], ["遠", "远"], ["選", "选"],
  ["遷", "迁"], ["鄧", "邓"], ["鋼", "钢"], ["錄", "录"], ["錯", "错"],
  ["錢", "钱"], ["鍵", "键"], ["鎖", "锁"], ["門", "门"], ["開", "开"],
  ["間", "间"], ["閱", "阅"], ["防", "防"], ["階", "阶"], ["陳", "陈"],
  ["陸", "陆"], ["陽", "阳"], ["陰", "阴"], ["際", "际"], ["隨", "随"],
  ["隱", "隐"], ["雙", "双"], ["雖", "虽"], ["雜", "杂"], ["電", "电"],
  ["靜", "静"], ["頂", "顶"], ["項", "项"], ["順", "顺"], ["預", "预"],
  ["領", "领"], ["頭", "头"], ["頻", "频"], ["額", "额"], ["顯", "显"],
  ["風", "风"], ["飛", "飞"], ["餅", "饼"], ["館", "馆"], ["駐", "驻"],
  ["魚", "鱼"], ["鮮", "鲜"], ["鳥", "鸟"], ["雞", "鸡"], ["齊", "齐"],
  ["齒", "齿"], ["龍", "龙"], ["龜", "龟"], ["潤", "润"], ["澤", "泽"],
  ["築", "筑"], ["穩", "稳"], ["鬆", "松"], ["緊", "紧"], ["綁", "绑"],
  ["磨", "磨"], ["線", "线"], ["網", "网"], ["織", "织"], ["續", "续"],
  ["罰", "罚"], ["罷", "罢"], ["聖", "圣"], ["聰", "聪"], ["聽", "听"],
  ["勝", "胜"], ["脫", "脱"], ["臉", "脸"], ["臟", "脏"], ["舊", "旧"],
  ["藝", "艺"], ["藍", "蓝"], ["虛", "虚"], ["處", "处"], ["號", "号"],
  ["螢", "萤"], ["補", "补"], ["裝", "装"], ["規", "规"], ["視", "视"],
  ["覺", "觉"], ["覽", "览"], ["觀", "观"], ["討", "讨"], ["訓", "训"],
  ["記", "记"], ["設", "设"], ["評", "评"], ["詞", "词"], ["詢", "询"],
  ["試", "试"], ["話", "话"], ["該", "该"], ["詳", "详"], ["語", "语"],
  ["誤", "误"], ["說", "说"], ["課", "课"], ["調", "调"], ["談", "谈"],
  ["論", "论"], ["識", "识"], ["證", "证"], ["譯", "译"], ["議", "议"],
  ["護", "护"], ["讀", "读"], ["讓", "让"], ["豐", "丰"], ["貝", "贝"],
  ["負", "负"], ["財", "财"], ["責", "责"], ["貴", "贵"], ["費", "费"],
  ["貼", "贴"], ["貿", "贸"], ["賀", "贺"], ["資", "资"], ["賦", "赋"],
  ["質", "质"], ["賴", "赖"], ["賺", "赚"], ["賽", "赛"], ["贈", "赠"],
  ["趕", "赶"], ["躍", "跃"], ["輪", "轮"], ["轉", "转"], ["輔", "辅"],
  ["輕", "轻"], ["較", "较"], ["運", "运"], ["過", "过"], ["這", "这"],
  ["連", "连"], ["遲", "迟"], ["適", "适"], ["遺", "遗"], ["鄰", "邻"],
  ["醫", "医"], ["釋", "释"], ["野", "野"], ["錯", "错"], ["針", "针"],
  ["長", "长"], ["閃", "闪"], ["閉", "闭"], ["問", "问"], ["鬧", "闹"],
  ["關", "关"], ["險", "险"], ["離", "离"], ["難", "难"], ["雲", "云"],
  ["霧", "雾"], ["韓", "韩"], ["項", "项"], ["額", "额"], ["風", "风"],
  ["飛", "飞"], ["飾", "饰"], ["館", "馆"], ["驅", "驱"], ["驚", "惊"],
  ["魚", "鱼"], ["龍", "龙"], ["龐", "庞"], ["黨", "党"], ["齋", "斋"],
  ["齒", "齿"], ["龜", "龟"], ["囉", "啰"], ["嗎", "吗"], ["兒", "儿"],
  ["個", "个"], ["倆", "俩"], ["偽", "伪"], ["偵", "侦"], ["傑", "杰"],
  ["傾", "倾"], ["償", "偿"], ["優", "优"], ["兩", "两"], ["內", "内"],
  ["冊", "册"], ["刪", "删"], ["別", "别"], ["剛", "刚"], ["創", "创"],
  ["劃", "划"], ["劇", "剧"], ["劍", "剑"], ["勸", "劝"], ["務", "务"],
  ["勞", "劳"], ["勢", "势"], ["區", "区"], ["協", "协"], ["單", "单"],
  ["參", "参"], ["雙", "双"], ["疊", "叠"], ["嘆", "叹"], ["團", "团"],
  ["園", "园"], ["圖", "图"], ["圓", "圆"], ["壓", "压"], ["壞", "坏"],
  ["場", "场"], ["塊", "块"], ["堅", "坚"], ["執", "执"], ["夠", "够"],
  ["奪", "夺"], ["獎", "奖"], ["奮", "奋"], ["學", "学"], ["寧", "宁"],
  ["審", "审"], ["實", "实"], ["寶", "宝"], ["對", "对"], ["導", "导"],
  ["屆", "届"], ["層", "层"], ["屬", "属"], ["崗", "岗"], ["幣", "币"],
  ["師", "师"], ["帳", "帐"], ["帶", "带"], ["幫", "帮"], ["廳", "厅"],
  ["廢", "废"], ["廣", "广"], ["彈", "弹"], ["強", "强"], ["歸", "归"],
  ["錄", "录"], ["徑", "径"], ["徹", "彻"], ["懷", "怀"], ["態", "态"],
  ["憐", "怜"], ["愛", "爱"], ["應", "应"], ["憂", "忧"], ["戀", "恋"],
  ["慮", "虑"], ["憶", "忆"], ["驚", "惊"], ["懼", "惧"], ["慘", "惨"],
  ["戰", "战"], ["戲", "戏"], ["掃", "扫"], ["拋", "抛"], ["搖", "摇"],
  ["揚", "扬"], ["換", "换"], ["擋", "挡"], ["擾", "扰"], ["擴", "扩"],
  ["撥", "拨"], ["攤", "摊"], ["擺", "摆"], ["擔", "担"], ["據", "据"],
  ["揮", "挥"], ["損", "损"], ["撐", "撑"], ["敵", "敌"], ["數", "数"],
  ["斂", "敛"], ["斷", "断"], ["時", "时"], ["曉", "晓"], ["暈", "晕"],
  ["暫", "暂"], ["晝", "昼"], ["曆", "历"], ["殺", "杀"], ["橋", "桥"],
  ["業", "业"], ["榮", "荣"], ["構", "构"], ["標", "标"], ["樂", "乐"],
  ["樓", "楼"], ["樣", "样"], ["檔", "档"], ["檢", "检"], ["欄", "栏"],
  ["歡", "欢"], ["歸", "归"], ["殘", "残"], ["匯", "汇"], ["決", "决"],
  ["溝", "沟"], ["潔", "洁"], ["潛", "潜"], ["漸", "渐"], ["潤", "润"],
  ["溫", "温"], ["濕", "湿"], ["滯", "滞"], ["滿", "满"], ["澤", "泽"],
  ["漢", "汉"], ["燈", "灯"], ["燒", "烧"], ["無", "无"], ["熱", "热"],
  ["營", "营"], ["獎", "奖"], ["獨", "独"], ["獵", "猎"], ["環", "环"],
  ["現", "现"], ["產", "产"], ["畫", "画"], ["異", "异"], ["當", "当"],
  ["發", "发"], ["盡", "尽"], ["監", "监"], ["盤", "盘"], ["盧", "卢"],
  ["眾", "众"], ["眼", "眼"], ["碼", "码"], ["礎", "础"], ["確", "确"],
  ["離", "离"], ["種", "种"], ["積", "积"], ["穩", "稳"], ["窮", "穷"],
  ["競", "竞"], ["筆", "笔"], ["策", "策"], ["簡", "简"], ["節", "节"],
  ["篇", "篇"], ["籤", "签"], ["籌", "筹"], ["範", "范"], ["類", "类"],
  ["糧", "粮"], ["組", "组"], ["結", "结"], ["給", "给"], ["統", "统"],
  ["繼", "继"], ["維", "维"], ["總", "总"], ["編", "编"], ["練", "练"],
  ["縮", "缩"], ["縱", "纵"], ["線", "线"], ["網", "网"], ["緊", "紧"],
  ["綠", "绿"], ["緣", "缘"], ["縫", "缝"], ["纏", "缠"], ["纖", "纤"],
  ["繼", "继"], ["罰", "罚"], ["聯", "联"], ["聽", "听"], ["職", "职"],
  ["節", "节"], ["範", "范"], ["薦", "荐"], ["藏", "藏"], ["藝", "艺"],
  ["藥", "药"], ["獲", "获"], ["藍", "蓝"], ["虛", "虚"], ["處", "处"],
  ["號", "号"], ["虧", "亏"], ["術", "术"], ["裂", "裂"], ["裝", "装"],
  ["補", "补"], ["製", "制"], ["複", "复"], ["見", "见"], ["規", "规"],
  ["視", "视"], ["親", "亲"], ["覺", "觉"], ["覽", "览"], ["觀", "观"],
  ["觸", "触"], ["計", "计"], ["訂", "订"], ["認", "认"], ["討", "讨"],
  ["讓", "让"], ["訓", "训"], ["議", "议"], ["記", "记"], ["講", "讲"],
  ["許", "许"], ["論", "论"], ["設", "设"], ["訪", "访"], ["證", "证"],
  ["評", "评"], ["識", "识"], ["訴", "诉"], ["診", "诊"], ["詞", "词"],
  ["譯", "译"], ["試", "试"], ["話", "话"], ["該", "该"], ["詳", "详"],
  ["語", "语"], ["誤", "误"], ["說", "说"], ["讀", "读"], ["課", "课"],
  ["調", "调"], ["談", "谈"], ["請", "请"], ["諸", "诸"], ["諾", "诺"],
  ["誰", "谁"], ["謀", "谋"], ["謂", "谓"], ["謝", "谢"], ["謹", "谨"],
  ["護", "护"], ["譽", "誉"], ["讀", "读"], ["變", "变"], ["責", "责"],
  ["質", "质"], ["貫", "贯"], ["資", "资"], ["賦", "赋"], ["賺", "赚"],
  ["購", "购"], ["賽", "赛"], ["贈", "赠"], ["贊", "赞"], ["贏", "赢"],
  ["起", "起"], ["超", "超"], ["躍", "跃"], ["車", "车"], ["轉", "转"],
  ["軟", "软"], ["輕", "轻"], ["較", "较"], ["載", "载"], ["輔", "辅"],
  ["輛", "辆"], ["輩", "辈"], ["輝", "辉"], ["輸", "输"], ["辦", "办"],
  ["辭", "辞"], ["達", "达"], ["進", "进"], ["違", "违"], ["連", "连"],
  ["週", "周"], ["運", "运"], ["過", "过"], ["這", "这"], ["遠", "远"],
  ["適", "适"], ["選", "选"], ["遺", "遗"], ["遷", "迁"], ["還", "还"],
  ["邊", "边"], ["郵", "邮"], ["鄰", "邻"], ["醫", "医"], ["釋", "释"],
  ["裡", "里"], ["錯", "错"], ["錄", "录"], ["針", "针"], ["錢", "钱"],
  ["鍵", "键"], ["鎮", "镇"], ["鏡", "镜"], ["長", "长"], ["門", "门"],
  ["閉", "闭"], ["開", "开"], ["間", "间"], ["閱", "阅"], ["關", "关"],
  ["陸", "陆"], ["隊", "队"], ["階", "阶"], ["際", "际"], ["隨", "随"],
  ["隱", "隐"], ["雙", "双"], ["雖", "虽"], ["雜", "杂"], ["離", "离"],
  ["難", "难"], ["雲", "云"], ["電", "电"], ["靜", "静"], ["類", "类"],
  ["頭", "头"], ["題", "题"], ["額", "额"], ["顯", "显"], ["風", "风"],
  ["飛", "飞"], ["飾", "饰"], ["館", "馆"], ["驚", "惊"], ["體", "体"],
  ["魚", "鱼"], ["鮮", "鲜"], ["鳥", "鸟"], ["龍", "龙"], ["齊", "齐"],
  ["齒", "齿"], ["龜", "龟"], ["囉", "啰"], ["嗎", "吗"], ["兒", "儿"],
  ["嗎", "吗"], ["幹", "干"], ["勁", "劲"], ["揮", "挥"], ["夥", "伙"],
  ["釐", "厘"], ["軌", "轨"], ["絡", "络"], ["賢", "贤"], ["獻", "献"],
  ["萬", "万"], ["勞", "劳"], ["費", "费"], ["傷", "伤"], ["戀", "恋"],
  ["謀", "谋"], ["筆", "笔"], ["澤", "泽"], ["綿", "绵"], ["決", "决"],
  ["乾", "干"], ["濕", "湿"], ["暢", "畅"], ["礙", "碍"], ["昇", "升"],
  ["興", "兴"], ["榮", "荣"], ["貴", "贵"], ["貧", "贫"], ["餓", "饿"],
  ["饑", "饥"], ["閒", "闲"], ["棲", "栖"], ["臥", "卧"], ["牽", "牵"],
  ["掛", "挂"], ["擁", "拥"], ["衛", "卫"], ["棄", "弃"], ["繩", "绳"],
  ["網", "网"], ["絲", "丝"], ["縷", "缕"], ["頁", "页"], ["殼", "壳"],
  ["鬚", "须"], ["鬍", "胡"], ["頰", "颊"], ["膽", "胆"], ["腸", "肠"],
  ["淚", "泪"], ["價", "价"], ["儀", "仪"], ["側", "侧"], ["俠", "侠"],
  ["儉", "俭"], ["債", "债"], ["兌", "兑"], ["則", "则"], ["縣", "县"],
  ["響", "响"], ["壇", "坛"], ["墳", "坟"], ["壟", "垄"], ["墾", "垦"],
  ["報", "报"], ["夾", "夹"], ["婦", "妇"], ["薑", "姜"], ["娛", "娱"],
  ["憲", "宪"], ["爾", "尔"], ["塵", "尘"], ["島", "岛"], ["嶺", "岭"],
  ["帥", "帅"], ["庫", "库"], ["廟", "廟"], ["廟", "庙"], ["晉", "晋"],
  ["術", "术"], ["橫", "横"], ["湯", "汤"], ["測", "测"], ["濟", "济"],
  ["渦", "涡"], ["澱", "淀"], ["濾", "滤"], ["災", "灾"], ["煉", "炼"],
  ["紀", "纪"], ["脫", "脱"], ["謂", "谓"], ["趙", "赵"], ["暫", "暂"],
  ["殺", "杀"], ["饋", "馈"], ["蹟", "迹"], ["跡", "迹"], ["輯", "辑"],
  ["擺", "摆"], ["紮", "扎"], ["鋪", "铺"], ["擔", "担"], ["託", "托"],
  ["覆", "复"], ["複", "复"], ["準", "准"], ["憑", "凭"], ["餘", "余"],
  ["細", "细"], ["膩", "腻"], ["斷", "断"], ["顯", "显"], ["態", "态"],
  ["勢", "势"], ["構", "构"], ["貼", "贴"], ["預", "预"], ["險", "险"],
  ["驚", "惊"], ["亂", "乱"], ["煩", "烦"], ["協", "协"], ["過", "过"],
  ["斂", "敛"], ["帶", "带"], ["優", "优"], ["屬", "属"], ["權", "权"],
  ["輪", "轮"], ["換", "换"], ["彙", "汇"], ["櫃", "柜"], ["樑", "梁"],
  ["鑰", "钥"], ["錶", "表"], ["軸", "轴"], ["驅", "驱"], ["顛", "颠"],
  ["撿", "捡"], ["撫", "抚"], ["攔", "拦"], ["攪", "搅"], ["撈", "捞"],
  ["擠", "挤"], ["騰", "腾"], ["桿", "杆"], ["併", "并"], ["駐", "驻"],
  ["銀", "银"], ["齡", "龄"], ["鵝", "鹅"], ["鬥", "斗"], ["駕", "驾"],
  ["韓", "韩"], ["誠", "诚"], ["訪", "访"], ["停損", "止损"], ["折衷", "折中"],
  ["灑", "洒"], ["滯", "滞"], ["謙", "谦"], ["嚴", "严"], ["躊", "踌"],
  ["躇", "躇"], ["飄", "飘"], ["韌", "韧"], ["搶", "抢"], ["弛", "弛"],
  ["蹤", "踪"], ["檻", "槛"], ["燭", "烛"], ["灣", "湾"], ["灘", "滩"],
  ["轍", "辙"], ["艦", "舰"], ["幟", "帜"], ["貿", "贸"], ["賀", "贺"],
  ["賞", "赏"], ["賠", "赔"], ["踩", "踩"], ["辭", "辞"], ["鄧", "邓"],
  ["鋼", "钢"], ["閃", "闪"], ["陳", "陈"], ["餅", "饼"], ["龐", "庞"],
  ["齋", "斋"], ["傑", "杰"], ["劇", "剧"], ["勸", "劝"], ["嘆", "叹"],
  ["屆", "届"], ["廢", "废"], ["徹", "彻"], ["慘", "惨"], ["戲", "戏"],
  ["拋", "抛"], ["敵", "敌"], ["欄", "栏"], ["獵", "猎"], ["盧", "卢"],
  ["窮", "穷"], ["糧", "粮"], ["縫", "缝"], ["纏", "缠"], ["罷", "罢"],
  ["聖", "圣"], ["製", "制"], ["訂", "订"], ["詢", "询"], ["諸", "诸"],
  ["誰", "谁"], ["謝", "谢"], ["譽", "誉"], ["購", "购"], ["輛", "辆"],
  ["輝", "辉"], ["螢", "萤"], ["裂", "裂"], ["陣", "阵"], ["檔", "档"],
  ["採", "采"], ["靈", "灵"], ["搖", "摇"], ["籤", "签"], ["憊", "惫"],
  ["覽", "览"], ["廣", "广"], ["蒐", "搜"], ["儲", "储"], ["擇", "择"],
  ["潛", "潜"], ["穫", "获"], ["衝", "冲"], ["沖", "冲"], ["壓", "压"],
];

function toHans(text: string): string {
  let out = toSimplifiedCustomerText(text);
  for (const [src, dst] of EXTRA_HANS) {
    if (out.includes(src)) out = out.replaceAll(src, dst);
  }
  out = out.replaceAll("计画", "计划");
  return out;
}

export const METHOD_DISCLOSURE_HANS = toHans(METHOD_DISCLOSURE_ZH);

function buildTraditionalSections(
  lp: { number: LifeNumber; single: SingleDigit; digits: number[]; steps: number[] },
  bd: BirthdayNumberResult,
  py: PersonalYearResult,
  cycles: PinnaclesAndChallengesResult,
): NumerologyPaidSection[] {
  const lpLabel = formatNumLabel(lp.number);
  const bdLabel = formatNumLabel(bd.number);
  const bdRule = BIRTHDAY_RULES[bd.number];
  const pairMode = classifyPair(lp.number, bd.number);
  const pairMeta = PAIR_MODE_ZH[pairMode];
  const pairAccent = PAIR_ACCENT_ZH[`${lp.single}-${bd.single}`] ?? "";

  const bdStepsText = bd.steps.length > 1 ? `逐位相加得 ${bd.steps.slice(1).join(" → ")}` : `保持為 ${bd.number}`;
  const bdMasterNote = bd.isMaster
    ? `因原始出生日為 ${bd.rawDay} 日，依規則保留雙位大師數 ${bd.number}，解讀時須同步參照基礎數 ${bd.single}。`
    : "";
  const compoundText = bd.compoundDigits
    ? `原始出生日 ${bd.rawDay} 由「${bd.compoundDigits[0]}」（${DIGIT_FLAVOR_ZH[bd.compoundDigits[0] as 0 | SingleDigit]}）與「${bd.compoundDigits[1]}」（${DIGIT_FLAVOR_ZH[bd.compoundDigits[1] as 0 | SingleDigit]}）疊出縮減值 ${bd.number}，因此日常起手還帶一層細節底色。`
    : `原始出生日是單數 ${bd.rawDay}，特質直接而集中，起手風格鮮明。`;

  const sec1: NumerologyPaidSection = {
    number: 1,
    title: "一、現代方法說明與生命路徑 × 生日數合參",
    body: [
      METHOD_DISCLOSURE_ZH,
      `如果把生命路徑數比作你人生的長期主線，生日數就是你日常推門而入的起手風格：前者看長線方向（${lpLabel}・${DIGIT_ARCHETYPE_ZH[lp.number]}，${LP_LONG_LINE_ZH[lp.number]}），後者看平時怎麼開始一件新事（出生日 ${bd.rawDay} 日，${bdStepsText}，歸為生日數 ${bdLabel}・${bdRule.title}）。`,
      bdMasterNote,
      `這組配對屬於「${pairMeta.label}」：${pairMeta.analysis}`,
      pairAccent,
    ].filter(Boolean).join(""),
    highlight: `生命路徑 ${lpLabel}與生日數 ${bdLabel}並看，才能同時掌握你的長線去向與每天的第一反應。`,
    caution: pairMode === "odd_even"
      ? `外放與內收並存時，別把步調差異誤讀成搖擺不定。`
      : `兩數質地相近時，容易把原本好用的慣性推到過頭而忽略反面提醒。`,
    action: pairMeta.advice,
  };

  const sec2: NumerologyPaidSection = {
    number: 2,
    title: "二、生日數天賦與日常節奏",
    body: [
      `生日數採西元出生日 ${bd.rawDay} 計算：保留原始日期，再將十位與個位相加縮減至 1 至 9；若原始日為 11 或 22，或相加得 11（如 29 日），便保留 11／22。`,
      compoundText,
      bdRule.entryStyle,
      bdRule.talent,
      bdRule.rhythm,
    ].join(""),
    highlight: `你的起手主標籤是「${bdRule.title}」，在處理新局面時能較快建立屬於自己的節奏。`,
    caution: bdRule.blindSpot,
    action: bdRule.habit,
  };

  const pyRule = PERSONAL_YEAR_RULES[py.number];
  const lpBucket = lpToYearBucket(lp.number);
  const lpYearFit = LP_STYLE_IN_YEAR_ZH[lpBucket][py.number];
  const yearStepsLabel = py.yearSteps.length > 1
    ? `${py.referenceYear} 逐位相加縮減（${String(py.referenceYear).split("").join("+")}=${py.yearSteps.slice(1).join(" → ")}）`
    : `${py.referenceYear} 縮減為 ${py.yearReduced}`;

  const sec3: NumerologyPaidSection = {
    number: 3,
    title: `三、${py.referenceYear} 年個人年走勢與行動節奏`,
    body: [
      `個人年採畢達哥拉斯標準法，把出生月縮減（${py.monthReduced}）、出生日縮減（${py.dayReduced}）與 ${yearStepsLabel}三者相加得 ${py.sum}${py.sum > 9 ? `，再縮減為 ${py.number} 號個人年。` : `，即為 ${py.number} 號個人年。`}`,
      `它落在${pyRule.cyclePos}，年度主題是「${pyRule.title}」。${pyRule.theme}`,
      `${LP_GROUP_YEAR_NOTE_ZH[lp.number]}${lpYearFit}`,
      `搭上原始生日 ${bd.rawDay} 日（生日數 ${bdLabel}「${bdRule.title}」）的起手慣性，面對今年的新選擇時，適合把這份特色用在穩住每個月的具體節拍。`,
    ].join(""),
    highlight: `今年適合推進${pyRule.advance}`,
    caution: `今年不宜${pyRule.hold}${pyRule.trap}`,
    action: `每個月初寫下一件最值得守住的具體進度，月底回頭核對一次完成情況。`,
  };

  const cur = cycles.currentStage;
  const curPin = PINNACLE_RULES[cur.pinnacle];
  const curCha = CHALLENGE_RULES[cur.challenge];
  const hasAnyZeroChallenge = cycles.challenges.some((c) => c === 0);
  const hasCurrentZero = cur.challenge === 0;
  const overviewList = cycles.stages
    .map((s) => `${s.label}（${s.ageRangeLabel}）高峰 ${s.pinnacle}／挑戰 ${s.challenge}${s.isCurrent ? "・目前所在" : ""}`)
    .join("；");
  const zeroOverviewNote = !hasCurrentZero && hasAnyZeroChallenge
    ? `此外，你其餘階段中出現挑戰數 0，屆時須留意「全數選擇與自我定錨的課題」，也就是在開放選項裡親手選定自己的核心標準。`
    : "";

  const sec4: NumerologyPaidSection = {
    number: 4,
    title: "四、四段高峰數與挑戰數（含目前階段重點解讀）",
    body: [
      `四段高峰與挑戰採畢達哥拉斯標準法：先將月、日、年分別縮減為 ${cycles.monthReduced}、${cycles.dayReduced}、${cycles.birthYearReduced}，並將生命路徑數化為單數 ${cycles.lpSingle}，第一高峰結束年齡為 36 減 ${cycles.lpSingle} 得 ${cycles.firstEndAge} 歲，其後兩段各接 9 年，最後為第四段。高峰數遇 11 或 22 予以保留；挑戰數為兩數相減取絕對值，落在 0 至 8。`,
      `四段走勢一覽：${overviewList}。`,
      `以 ${cycles.referenceYear} 年參考年齡 ${cycles.age} 歲來看，你正站在${cur.label}（${cur.ageRangeLabel}）：當前高峰數為 ${cur.pinnacle}「${curPin.title}」，${curPin.focus}${curPin.opportunity}`,
      `當前挑戰數為 ${cur.challenge}「${curCha.title}」：${curCha.lesson}`,
      zeroOverviewNote,
    ].filter(Boolean).join(""),
    highlight: `目前${cur.label}高峰 ${cur.pinnacle} 的機會在於「${curPin.title}」。`,
    caution: curPin.risk,
    action: curCha.practice,
  };

  return [sec1, sec2, sec3, sec4];
}

function buildEnglishSections(
  lp: { number: LifeNumber; single: SingleDigit; digits: number[]; steps: number[] },
  bd: BirthdayNumberResult,
  py: PersonalYearResult,
  cycles: PinnaclesAndChallengesResult,
): NumerologyPaidSection[] {
  const bdRule = BIRTHDAY_RULES[bd.number];
  const pairMeta = PAIR_MODE_ZH[classifyPair(lp.number, bd.number)];
  const pyRule = PERSONAL_YEAR_RULES[py.number];
  const cur = cycles.currentStage;
  const curPin = PINNACLE_RULES[cur.pinnacle];
  const curCha = CHALLENGE_RULES[cur.challenge];

  const compoundEn = bd.compoundDigits
    ? `Raw day ${bd.rawDay} blends ${bd.compoundDigits[0]} (${DIGIT_FLAVOR_EN[bd.compoundDigits[0] as 0 | SingleDigit]}) and ${bd.compoundDigits[1]} (${DIGIT_FLAVOR_EN[bd.compoundDigits[1] as 0 | SingleDigit]}).`
    : `Single-digit birth day ${bd.rawDay} gives a direct, uncluttered starting style.`;

  const overviewEn = cycles.stages
    .map((s) => `Stage ${s.index} (${s.endAge === null ? `${s.startAge}+` : `${s.startAge}-${s.endAge}`}) P${s.pinnacle}/C${s.challenge}${s.isCurrent ? " [current]" : ""}`)
    .join("; ");

  return [
    {
      number: 1,
      title: "I. Modern Method & Life Path x Birthday Pairing",
      body: `${METHOD_DISCLOSURE_EN} Life Path ${lp.number} (${DIGIT_ARCHETYPE_EN[lp.number]}) frames your long-term line, while Birthday ${bd.number} (${bdRule.titleEn}, raw day ${bd.rawDay}) describes how you open each day. Pairing mode: ${pairMeta.labelEn}.`,
      highlight: `Read Life Path ${lp.number} together with Birthday ${bd.number} to separate direction from starting habit.`,
      caution: "Avoid mistaking a contrast between long-term aim and starting pace for indecision.",
      action: "Let your Birthday habit open the task, then close it using your Life Path direction.",
    },
    {
      number: 2,
      title: "II. Birthday Talent & Everyday Rhythm",
      body: `Birthday calculation retains raw day ${bd.rawDay} and reduces digits to 1-9 while preserving 11 and 22 (such as day 29 reducing to 11). ${compoundEn} ${bdRule.entryStyleEn}`,
      highlight: `Everyday starting label: ${bdRule.titleEn}.`,
      caution: "Notice when an easy starting habit slides into over-correction.",
      action: bdRule.habitEn,
    },
    {
      number: 3,
      title: `III. Personal Year ${py.referenceYear} Pace`,
      body: `Standard Pythagorean formula: reduced month (${py.monthReduced}) + reduced day (${py.dayReduced}) + reduced year ${py.referenceYear} (${py.yearReduced}) = ${py.sum} -> ${py.number}. Theme: ${pyRule.titleEn}. ${pyRule.themeEn}`,
      highlight: `Well-suited to advance: ${pyRule.advanceEn}`,
      caution: `Worth holding back: ${pyRule.holdEn}`,
      action: `Anchor each month to one concrete step aligned with ${pyRule.titleEn}.`,
    },
    {
      number: 4,
      title: "IV. Four Pinnacles & Challenges (Current Stage Focus)",
      body: `Using standard Pythagorean reduction (m=${cycles.monthReduced}, d=${cycles.dayReduced}, y=${cycles.birthYearReduced}, Life Path single=${cycles.lpSingle}), stage 1 ends at age 36 - ${cycles.lpSingle} = ${cycles.firstEndAge}. Pinnacles preserve 11/22; Challenges span 0-8 (0 indicates open choice and self-anchoring). Overview: ${overviewEn}. At age ${cycles.age} in ${cycles.referenceYear}, you are in Stage ${cur.index}: Pinnacle ${cur.pinnacle} (${curPin.titleEn}) — ${curPin.focusEn} Challenge ${cur.challenge} (${curCha.titleEn}) — ${curCha.lessonEn}`,
      highlight: `Current focus: Stage ${cur.index} Pinnacle ${cur.pinnacle} (${curPin.titleEn}).`,
      caution: "Keep pace sustainable rather than forcing every long-term goal into one year.",
      action: `Review one practical boundary aligned with Challenge ${cur.challenge} (${curCha.titleEn}).`,
    },
  ];
}

export function buildNumerologyPaidReading(
  birth: { year: number; month: number; day: number },
  options?: { referenceYear?: number; locale?: Locale },
): NumerologyPaidReading {
  const referenceYear = options?.referenceYear ?? new Date().getFullYear();
  const locale: Locale = options?.locale ?? "zh-Hant";
  const lpRes = calculateLifeNumber(birth.year, birth.month, birth.day);
  const lp = {
    number: lpRes.number,
    single: reduceSingle(lpRes.number),
    digits: lpRes.digits,
    steps: lpRes.steps,
  };
  const birthday = calculateBirthdayNumber(birth.day);
  const personalYear = calculatePersonalYear(birth.month, birth.day, referenceYear);
  const cycles = calculatePinnaclesAndChallenges(birth.year, birth.month, birth.day, referenceYear);

  if (locale === "en") {
    return {
      lifePath: lp,
      birthday,
      personalYear,
      cycles,
      sections: buildEnglishSections(lp, birthday, personalYear, cycles),
      hanCount: 0,
    };
  }

  let sections = buildTraditionalSections(lp, birthday, personalYear, cycles);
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

  const bodyAll = sections.map((s) => `${s.body}${s.highlight}${s.caution}${s.action}`).join("");
  return {
    lifePath: lp,
    birthday,
    personalYear,
    cycles,
    sections,
    hanCount: countHan(bodyAll),
  };
}
