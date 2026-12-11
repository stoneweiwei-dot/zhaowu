import type { Locale } from '@/lib/i18n';
import { mod12, palaceIndexOf, type ZiweiCoreChart } from './core';
import type { ZiweiMutagenEvent, ZiweiTruthExtension } from './horoscope';

export type ZiweiPlainEvidence = {
  source: 'natal' | 'work' | 'money' | 'relationship' | 'inner' | 'decadal' | 'yearly';
  signal: string;
};

export type ZiweiPlainSummary = {
  version: 'zhaowu_ziwei_plain_summary_v1';
  locale: Locale;
  title: string;
  paragraphs: string[];
  closing: string;
  internalEvidence: ZiweiPlainEvidence[];
};

type SummaryInput = {
  chart: ZiweiCoreChart;
  extension: ZiweiTruthExtension;
  locale: Locale;
  activeDecadalIndex: number | null;
  targetYear: number | null;
};

const PALACES = [
  { name: '命', source: 'natal', hant: '命宮', hans: '命宫', en: 'Life Palace' },
  { name: '官祿', source: 'work', hant: '官祿宮', hans: '官禄宫', en: 'Career Palace' },
  { name: '財帛', source: 'money', hant: '財帛宮', hans: '财帛宫', en: 'Wealth Palace' },
  { name: '夫妻', source: 'relationship', hant: '夫妻宮', hans: '夫妻宫', en: 'Partnership Palace' },
  { name: '福德', source: 'inner', hant: '福德宮', hans: '福德宫', en: 'Wellbeing Palace' },
] as const;

const STAR_EN: Record<string, string> = {
  紫微: 'Zi Wei', 天機: 'Tian Ji', 太陽: 'Tai Yang', 武曲: 'Wu Qu', 天同: 'Tian Tong', 廉貞: 'Lian Zhen',
  天府: 'Tian Fu', 太陰: 'Tai Yin', 貪狼: 'Tan Lang', 巨門: 'Ju Men', 天相: 'Tian Xiang', 天梁: 'Tian Liang', 七殺: 'Qi Sha', 破軍: 'Po Jun',
  文昌: 'Wen Chang', 文曲: 'Wen Qu', 左輔: 'Zuo Fu', 右弼: 'You Bi',
};
const STAR_HANS: Record<string, string> = { 天機:'天机', 太陽:'太阳', 廉貞:'廉贞', 太陰:'太阴', 貪狼:'贪狼', 巨門:'巨门', 天梁:'天梁', 七殺:'七杀', 破軍:'破军', 左輔:'左辅' };
const BRANCH_EN: Record<string, string> = { 子:'Zi', 丑:'Chou', 寅:'Yin', 卯:'Mao', 辰:'Chen', 巳:'Si', 午:'Wu', 未:'Wei', 申:'Shen', 酉:'You', 戌:'Xu', 亥:'Hai' };
const DOMAINS: Record<string, Record<Locale, string>> = {
  命: { 'zh-Hant':'自我定位與行事方式', 'zh-Hans':'自我定位与行事方式', en:'self-direction and ways of acting' },
  官祿: { 'zh-Hant':'工作角色與專業責任', 'zh-Hans':'工作角色与专业责任', en:'work roles and professional responsibilities' },
  財帛: { 'zh-Hant':'資源配置與價值交換', 'zh-Hans':'资源配置与价值交换', en:'resources and exchange of value' },
  夫妻: { 'zh-Hant':'親密關係與合作中的權責', 'zh-Hans':'亲密关系与合作中的权责', en:'responsibilities within close relationships and partnerships' },
  福德: { 'zh-Hant':'內在節奏與恢復方式', 'zh-Hans':'内在节奏与恢复方式', en:'inner priorities and recovery' },
};
const OPERATIONS: Record<string, Record<Locale, string>> = {
  祿: { 'zh-Hant':'資源或需求如何進入', 'zh-Hans':'资源或需求如何进入', en:'how resources or needs enter the situation' },
  權: { 'zh-Hant':'哪些責任或行動被推動', 'zh-Hans':'哪些责任或行动被推动', en:'which responsibilities or actions are being driven' },
  科: { 'zh-Hant':'哪些事需要表達、規範或被看見', 'zh-Hans':'哪些事需要表达、规范或被看见', en:'what calls for expression, standards or recognition' },
  忌: { 'zh-Hant':'哪些環節需要反覆處理或付出成本', 'zh-Hans':'哪些环节需要反复处理或付出成本', en:'where repetition, adjustment or costs may need attention' },
};
const MUTAGEN_EN: Record<string, string> = { 祿:'Lu', 權:'Quan', 科:'Ke', 忌:'Ji' };
const MUTAGEN_HANS: Record<string, string> = { 祿:'禄', 權:'权', 科:'科', 忌:'忌' };
const PROCESS_STARS: Record<string, { names: Record<Locale, string>; meaning: Record<Locale, string> }> = {
  左輔: { names:{'zh-Hant':'左輔','zh-Hans':'左辅',en:'Zuo Fu'}, meaning:{'zh-Hant':'協作與支援','zh-Hans':'协作与支援',en:'cooperation and support'} },
  右弼: { names:{'zh-Hant':'右弼','zh-Hans':'右弼',en:'You Bi'}, meaning:{'zh-Hant':'協作與支援','zh-Hans':'协作与支援',en:'cooperation and support'} },
  文昌: { names:{'zh-Hant':'文昌','zh-Hans':'文昌',en:'Wen Chang'}, meaning:{'zh-Hant':'資訊與表達','zh-Hans':'信息与表达',en:'information and expression'} },
  文曲: { names:{'zh-Hant':'文曲','zh-Hans':'文曲',en:'Wen Qu'}, meaning:{'zh-Hant':'資訊與表達','zh-Hans':'信息与表达',en:'information and expression'} },
  天魁: { names:{'zh-Hant':'天魁','zh-Hans':'天魁',en:'Tian Kui'}, meaning:{'zh-Hant':'機會與支持','zh-Hans':'机会与支持',en:'opportunity and support'} },
  天鉞: { names:{'zh-Hant':'天鉞','zh-Hans':'天钺',en:'Tian Yue'}, meaning:{'zh-Hant':'機會與支持','zh-Hans':'机会与支持',en:'opportunity and support'} },
  擎羊: { names:{'zh-Hant':'擎羊','zh-Hans':'擎羊',en:'Qing Yang'}, meaning:{'zh-Hant':'直接與碰撞','zh-Hans':'直接与碰撞',en:'directness and friction'} },
  陀羅: { names:{'zh-Hant':'陀羅','zh-Hans':'陀罗',en:'Tuo Luo'}, meaning:{'zh-Hant':'反覆與延遲','zh-Hans':'反复与延迟',en:'repetition and delay'} },
  火星: { names:{'zh-Hant':'火星','zh-Hans':'火星',en:'Huo Xing'}, meaning:{'zh-Hant':'快速與突發','zh-Hans':'快速与突发',en:'speed and sudden change'} },
  鈴星: { names:{'zh-Hant':'鈴星','zh-Hans':'铃星',en:'Ling Xing'}, meaning:{'zh-Hant':'累積與後發','zh-Hans':'累积与后发',en:'accumulation and delayed response'} },
  地空: { names:{'zh-Hant':'地空','zh-Hans':'地空',en:'Di Kong'}, meaning:{'zh-Hant':'落差與脫離','zh-Hans':'落差与脱离',en:'gaps and detachment'} },
  地劫: { names:{'zh-Hant':'地劫','zh-Hans':'地劫',en:'Di Jie'}, meaning:{'zh-Hant':'中斷與損耗','zh-Hans':'中断与损耗',en:'interruption and depletion'} },
};

function timingMutagenText(events: ZiweiMutagenEvent[], locale: Locale): string {
  return events.map((event) => {
    const star = locale === 'en' ? STAR_EN[event.targetStar] ?? 'unidentified star' : locale === 'zh-Hans' ? STAR_HANS[event.targetStar] ?? event.targetStar : event.targetStar;
    const transformation = locale === 'en' ? MUTAGEN_EN[event.transformation] : locale === 'zh-Hans' ? MUTAGEN_HANS[event.transformation] : event.transformation;
    const branch = event.branch ? (locale === 'en' ? BRANCH_EN[event.branch] ?? 'unknown branch' : event.branch) : (locale === 'en' ? 'location unresolved' : locale === 'zh-Hans' ? '位置未定' : '位置未定');
    return locale === 'en' ? `${star} ${transformation}: ${branch}` : `${star}化${transformation}：${branch}`;
  }).join(locale === 'en' ? '; ' : '；');
}

/** Report chart facts separately from interpretations which require a full evidence chain. */
export function buildZiweiPlainSummary({ chart, extension, locale, activeDecadalIndex, targetYear }: SummaryInput): ZiweiPlainSummary {
  const evidence: ZiweiPlainEvidence[] = [];
  const observations = PALACES.map(({ name, source, hant, hans, en }) => {
    const palace = chart.palaces.find((entry) => entry.name === name);
    const stars = palace ? Object.entries(chart.majorStars).filter(([, branch]) => branch === palace.branch).map(([star]) => star) : [];
    evidence.push({ source, signal: `${name}:${stars.join('+') || 'no-major-star'}` });
    if (!palace) return locale === 'en' ? `${en}: palace position unavailable.` : locale === 'zh-Hans' ? `${hans}：宫位资料不足。` : `${hant}：宮位資料不足。`;
    const transforms = extension.natalMutagens.filter((event) => event.branch === palace.branch);
    const relatedIndexes = [4, 6, 8].map((offset) => mod12(palaceIndexOf(palace.branch) + offset));
    const related = chart.palaces.filter((entry) => relatedIndexes.includes(palaceIndexOf(entry.branch)));
    const relatedStars = related.flatMap((entry) => Object.entries(chart.majorStars).filter(([, branch]) => branch === entry.branch).map(([star]) => star));
    evidence.push({ source, signal: `${name}:related-major-stars:${relatedStars.join('+') || 'none'};natal-transformations:${transforms.map((event) => `${event.targetStar}化${event.transformation}`).join('+') || 'none'}` });
    const processStars = extension.natalStars.filter((item) => item.branch === palace.branch && PROCESS_STARS[item.star]);
    evidence.push({ source, signal:`${name}:natal-process-stars:${processStars.map((item) => item.star).join('+') || 'none'}` });
    const processText = processStars.map((item) => `${PROCESS_STARS[item.star].names[locale]} (${PROCESS_STARS[item.star].meaning[locale]})`).join(locale === 'en' ? ', ' : '、');
    if (locale === 'en') {
      const names = stars.map((star) => STAR_EN[star] ?? 'unidentified star').join(', ');
      const relatedNames = relatedStars.map((star) => STAR_EN[star] ?? 'unidentified star').join(', ');
      const links = transforms.map((event) => `${STAR_EN[event.targetStar] ?? 'unidentified star'} ${MUTAGEN_EN[event.transformation] ?? ''}: ${OPERATIONS[event.transformation]?.en ?? 'operation unavailable'}`).join('; ');
      return `${en}: ${BRANCH_EN[palace.branch] ?? 'unknown branch'}; ${stars.length ? `major stars ${names}` : 'no major star in this palace'}. The related palaces contain ${relatedNames || 'no listed major stars'}. In this interpretation profile, this area concerns ${DOMAINS[name].en}.${links ? ` Natal transformation observation: ${links}.` : ' No natal transformation is placed directly here.'}${processText ? ` Natal supporting/process symbols in this palace: ${processText}.` : ''} These are questions for reflection, not verified personal traits or guaranteed events.`;
    }
    const label = locale === 'zh-Hans' ? hans : hant;
    const names = stars.map((star) => locale === 'zh-Hans' ? STAR_HANS[star] ?? star : star).join('、');
    const relatedNames = relatedStars.map((star) => locale === 'zh-Hans' ? STAR_HANS[star] ?? star : star).join('、');
    const links = transforms.map((event) => {
      const star = locale === 'zh-Hans' ? STAR_HANS[event.targetStar] ?? event.targetStar : event.targetStar;
      const transformation = locale === 'zh-Hans' ? MUTAGEN_HANS[event.transformation] ?? event.transformation : event.transformation;
      return `${star}化${transformation}：${OPERATIONS[event.transformation]?.[locale] ?? ''}`;
    }).join('；');
    return locale === 'zh-Hans'
      ? `${label}在${palace.branch}，${stars.length ? `主星为${names}` : '本宫没有主星'}；三方四正有关主星为${relatedNames || '未列出'}。依本解释口径，此宫观察${DOMAINS[name][locale]}。${links ? `本命四化观察：${links}。` : '本宫没有直接落入本命四化。'}${processText ? `同宫辅煞象义：${processText}。` : ''}这些是可供核对的问题，不是对个人性格或事件的断言。`
      : `${label}在${palace.branch}，${stars.length ? `主星為${names}` : '本宮沒有主星'}；三方四正有關主星為${relatedNames || '未列出'}。依本解釋口徑，此宮觀察${DOMAINS[name][locale]}。${links ? `本命四化觀察：${links}。` : '本宮沒有直接落入本命四化。'}${processText ? `同宮輔煞象義：${processText}。` : ''}這些是可供核對的問題，不是對個人性格或事件的斷言。`;
  });

  const decadal = activeDecadalIndex == null ? null : extension.decadals[activeDecadalIndex] ?? null;
  if (decadal) evidence.push({ source: 'decadal', signal: `${decadal.ageStart}-${decadal.ageEnd}:${decadal.branch}` });
  const matchingYear = extension.yearly != null && targetYear === extension.yearly.targetYear;
  if (matchingYear && extension.yearly) evidence.push({ source: 'yearly', signal: `${targetYear}:${extension.yearly.stem}${extension.yearly.branch}` });
  const decadeText = decadal
    ? locale === 'en' ? `Current ten-year phase: nominal ages ${decadal.ageStart}–${decadal.ageEnd}, ${BRANCH_EN[decadal.branch] ?? 'unknown branch'}.` : locale === 'zh-Hans' ? `当前十年大限为虚岁 ${decadal.ageStart}–${decadal.ageEnd}，在${decadal.branch}宫。` : `當前十年大限為虛歲 ${decadal.ageStart}–${decadal.ageEnd}，在${decadal.branch}宮。`
    : locale === 'en' ? 'The current ten-year phase cannot be determined from the available information.' : locale === 'zh-Hans' ? '现有资料不足，暂时无法确定当前十年大限。' : '現有資料不足，暫時無法確定當前十年大限。';
  const yearText = matchingYear && targetYear != null
    ? locale === 'en' ? `The current annual layer is lunar year ${targetYear}.` : locale === 'zh-Hans' ? `当前流年为农历 ${targetYear} 年。` : `當前流年為農曆 ${targetYear} 年。`
    : locale === 'en' ? 'The current annual layer cannot be determined from the available calendar data.' : locale === 'zh-Hans' ? '历法资料不足，暂时无法确定当前流年。' : '曆法資料不足，暫時無法確定當前流年。';
  const decadalMutagens = decadal?.mutagens ?? [];
  const annualMutagens = matchingYear && extension.yearly ? extension.yearly.mutagens : [];
  if (decadal) evidence.push({ source:'decadal', signal:`transformations:${decadalMutagens.map((event) => `${event.targetStar}化${event.transformation}@${event.branch ?? '?'}`).join('+') || 'none'}` });
  if (matchingYear) evidence.push({ source:'yearly', signal:`transformations:${annualMutagens.map((event) => `${event.targetStar}化${event.transformation}@${event.branch ?? '?'}`).join('+') || 'none'}` });
  const timingDetails = [
    decadalMutagens.length ? (locale === 'en' ? `Decadal transformations: ${timingMutagenText(decadalMutagens, locale)}.` : locale === 'zh-Hans' ? `大限四化：${timingMutagenText(decadalMutagens, locale)}。` : `大限四化：${timingMutagenText(decadalMutagens, locale)}。`) : '',
    annualMutagens.length ? (locale === 'en' ? `Annual transformations: ${timingMutagenText(annualMutagens, locale)}.` : locale === 'zh-Hans' ? `流年四化：${timingMutagenText(annualMutagens, locale)}。` : `流年四化：${timingMutagenText(annualMutagens, locale)}。`) : '',
  ].filter(Boolean).join(' ');

  return {
    version: 'zhaowu_ziwei_plain_summary_v1', locale,
    title: locale === 'en' ? 'Zi Wei chart observations' : locale === 'zh-Hans' ? '紫微盘面观察' : '紫微盤面觀察',
    paragraphs: [...observations, [decadeText, yearText, timingDetails].filter(Boolean).join(' ')],
    closing: locale === 'en'
      ? 'These are chart observations, not verified personality traits or predictions. A complete personal interpretation also needs supporting stars, timing and real-world evidence; it is not yet provided here.'
      : locale === 'zh-Hans' ? '以上是盘面观察，不是已证实的性格或事件预测。完整个人解读还需结合辅星、岁运和现实证据，目前暂未给出。'
        : '以上是盤面觀察，不是已證實的性格或事件預測。完整個人解讀還需結合輔星、歲運和現實證據，目前暫未給出。',
    internalEvidence: evidence,
  };
}
