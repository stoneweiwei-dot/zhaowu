import type { Locale } from '@/lib/i18n';
import type { ZiweiCoreChart } from './core';
import type { ZiweiTruthExtension } from './horoscope';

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
};
const STAR_HANS: Record<string, string> = { 天機:'天机', 太陽:'太阳', 廉貞:'廉贞', 太陰:'太阴', 貪狼:'贪狼', 巨門:'巨门', 天梁:'天梁', 七殺:'七杀', 破軍:'破军' };
const BRANCH_EN: Record<string, string> = { 子:'Zi', 丑:'Chou', 寅:'Yin', 卯:'Mao', 辰:'Chen', 巳:'Si', 午:'Wu', 未:'Wei', 申:'Shen', 酉:'You', 戌:'Xu', 亥:'Hai' };

/** Report chart facts separately from interpretations which require a full evidence chain. */
export function buildZiweiPlainSummary({ chart, extension, locale, activeDecadalIndex, targetYear }: SummaryInput): ZiweiPlainSummary {
  const evidence: ZiweiPlainEvidence[] = [];
  const observations = PALACES.map(({ name, source, hant, hans, en }) => {
    const palace = chart.palaces.find((entry) => entry.name === name);
    const stars = palace ? Object.entries(chart.majorStars).filter(([, branch]) => branch === palace.branch).map(([star]) => star) : [];
    evidence.push({ source, signal: `${name}:${stars.join('+') || 'no-major-star'}` });
    if (!palace) return locale === 'en' ? `${en}: palace position unavailable.` : locale === 'zh-Hans' ? `${hans}：宫位资料不足。` : `${hant}：宮位資料不足。`;
    if (locale === 'en') {
      const names = stars.map((star) => STAR_EN[star] ?? 'unidentified star').join(', ');
      return `${en}: ${BRANCH_EN[palace.branch] ?? 'unknown branch'}; ${stars.length ? `major stars ${names}` : 'no major star in this palace'}.`;
    }
    const label = locale === 'zh-Hans' ? hans : hant;
    const names = stars.map((star) => locale === 'zh-Hans' ? STAR_HANS[star] ?? star : star).join('、');
    return locale === 'zh-Hans' ? `${label}在${palace.branch}，${stars.length ? `主星为${names}` : '本宫没有主星'}。` : `${label}在${palace.branch}，${stars.length ? `主星為${names}` : '本宮沒有主星'}。`;
  });

  const decadal = activeDecadalIndex == null ? null : extension.decadals[activeDecadalIndex] ?? null;
  if (decadal) evidence.push({ source: 'decadal', signal: `${decadal.ageStart}-${decadal.ageEnd}:${decadal.branch}` });
  if (extension.yearly && targetYear != null) evidence.push({ source: 'yearly', signal: `${targetYear}:${extension.yearly.stem}${extension.yearly.branch}` });
  const decadeText = decadal
    ? locale === 'en' ? `Current ten-year phase: nominal ages ${decadal.ageStart}–${decadal.ageEnd}, ${BRANCH_EN[decadal.branch] ?? 'unknown branch'}.` : locale === 'zh-Hans' ? `当前十年大限为虚岁 ${decadal.ageStart}–${decadal.ageEnd}，在${decadal.branch}宫。` : `當前十年大限為虛歲 ${decadal.ageStart}–${decadal.ageEnd}，在${decadal.branch}宮。`
    : locale === 'en' ? 'The current ten-year phase cannot be determined from the available information.' : locale === 'zh-Hans' ? '现有资料不足，暂时无法确定当前十年大限。' : '現有資料不足，暫時無法確定當前十年大限。';
  const yearText = extension.yearly && targetYear != null
    ? locale === 'en' ? `The current annual layer is lunar year ${targetYear}.` : locale === 'zh-Hans' ? `当前流年为农历 ${targetYear} 年。` : `當前流年為農曆 ${targetYear} 年。`
    : locale === 'en' ? 'The current annual layer cannot be determined from the available calendar data.' : locale === 'zh-Hans' ? '历法资料不足，暂时无法确定当前流年。' : '曆法資料不足，暫時無法確定當前流年。';

  return {
    version: 'zhaowu_ziwei_plain_summary_v1', locale,
    title: locale === 'en' ? 'Zi Wei chart observations' : locale === 'zh-Hans' ? '紫微盘面观察' : '紫微盤面觀察',
    paragraphs: [...observations, `${decadeText} ${yearText}`],
    closing: locale === 'en'
      ? 'These are chart observations, not verified personality traits or predictions. A personal interpretation needs the full palace, transformations, supporting stars and timing evidence; it is not yet provided here.'
      : locale === 'zh-Hans' ? '以上是盘面观察，不是已证实的性格或事件预测。个人解读需要结合宫位、四化、辅星与岁运等完整证据，目前暂未给出。'
        : '以上是盤面觀察，不是已證實的性格或事件預測。個人解讀需要結合宮位、四化、輔星與歲運等完整證據，目前暫未給出。',
    internalEvidence: evidence,
  };
}
