import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { yearMonthPillars } from '../src/lib/bazi/calendar.ts';
import { buildChart } from '../src/lib/bazi/chart.ts';
import { analyzeStructure } from '../src/lib/bazi/structure.ts';
import { buildPalm, composePalmReport } from '../src/lib/palm/engine.ts';
import { buildPalmSynthesis } from '../src/lib/palm/standalone-presentation.ts';
import { buildPalmReading, buildZiweiReading } from '../src/lib/specialist-reading.ts';
import { buildZiweiTruthExtension } from '../src/lib/ziwei/horoscope.ts';

const locale = 'zh-Hant';
const birth = {
  year: 1990, month: 5, day: 17, hour: 14, minute: 30, timeUnknown: false,
  gender: 'male', relation: 'unset', useTrueSolar: true, ziPolicy: 'midnight',
  city: { name: 'Taipei', display: '台北', country: 'TW', timezone: 'Asia/Taipei', latitude: 25.033, longitude: 121.5654 },
};
const unknown = { ...birth, timeUnknown: true, hour: 12, minute: 0 };
const phase = '這個十年更重視生活根基、居住與長期安全感';
const missingHour = '最近一世（時宮）因缺出生時辰，不作判定';

function renderBook(record) {
  // Node does not load the component's stylesheet. Render the actual formal report.
  const require = createRequire(import.meta.url);
  const original = require.extensions['.css'];
  require.extensions['.css'] = () => {};
  try {
    const { UnifiedBirthReport } = require('../src/components/unified-birth-report.tsx');
    return renderToStaticMarkup(createElement(UnifiedBirthReport, {
      birth: record, locale, notes: [], dayMaster: buildChart(record).dayMaster, terms: null, termsLabel: '',
    }));
  } finally {
    if (original) require.extensions['.css'] = original;
    else delete require.extensions['.css'];
  }
}

test('E8 紫微 2027 虛歲 38，取丑宮田宅', t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2027, 0, 2) });
  const reading = buildZiweiReading(birth, locale);
  const timing = reading.sections.find(s => s.title === '5').body;
  assert.ok(timing.startsWith(phase), timing);
  assert.match(timing, /2027 年/);
  const extension = buildZiweiTruthExtension({
    chart: reading.chart.data, directionBasis: 'male', birthYear: birth.year,
    targetYear: { year: 2027, stem: '丁', branch: '未' },
  });
  assert.equal(extension.activeDecadalIndex, 3);
  const { ageStart, ageEnd, branch } = extension.decadals[extension.activeDecadalIndex];
  assert.deepEqual([ageStart, ageEnd, branch], [35, 44, '丑']);
  const event = extension.activationEvents.find(e => e.sourceName === '大限命宮');
  assert.deepEqual([event.branch, event.natalPalaceName], ['丑', '田宅']);
});

test('E8 八字付費完整命書改為純子平大運流年，不混入紫微大限文案', t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2027, 0, 2) });
  const chapter = renderBook(birth).match(/<h4>當前大運與流年<\/h4>.*?<\/article>/)?.[0];
  assert.ok(chapter?.includes('乙酉'), chapter);
  assert.doesNotMatch(chapter, /這個十年更重視生活根基|重新定義自己/);
});

test('E8 虛歲按年切換，大限範圍外只讀流年', t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(1990, 0, 1) });
  for (const [year, index] of [[1993, null], [1994, 0], [2003, 0], [2004, 1], [2024, 3], [2113, 11], [2114, null]]) {
    t.mock.timers.setTime(Date.UTC(year, 0, 1));
    const reading = buildZiweiReading(birth, locale);
    const { year: pillar } = yearMonthPillars(new Date(Date.UTC(year, 5, 1)));
    const extension = buildZiweiTruthExtension({
      chart: reading.chart.data, birthYear: birth.year, directionBasis: 'male',
      targetYear: { year, stem: pillar[0], branch: pillar[1] },
    });
    assert.equal(extension.activeDecadalIndex, index, String(year));
    const timing = reading.sections[4].body;
    assert.ok(timing.includes(String(year)));
    if (index === null) {
      assert.ok(!extension.activationEvents.some(e => e.scope === 'decadal'));
      assert.doesNotMatch(timing, /這個十年/);
    }
    if (index === 0) assert.match(timing, /重新定義自己/);
    if (index === 3) assert.ok(timing.startsWith(phase));
  }
});

for (const [id, month, day, time, pillars, absent, visible] of [
  ['E1', 5, 15, '14:40', '庚午／辛巳／庚辰／癸未', '壬', '癸傷官'],
  ['E2', 11, 26, '14:48', '庚午／丁亥／乙未／癸未', '辛', '庚正官'],
]) {
  test(`${id} ${pillars} 缺${absent}，不追加複合格名`, () => {
    const chart = buildChart({ ...birth, month, day });
    assert.ok(chart.trueSolarStamp.endsWith(time));
    assert.equal(chart.pillars.map(p => p.ganZhi).join('／'), pillars);
    assert.ok(!chart.pillars.some(p => p.gan === absent || p.hide.some(h => h.gan === absent)));
    const result = analyzeStructure(chart);
    assert.ok(result.evidenceLines.some(line => line.includes(visible)));
    assert.equal(result.supportingPattern, null);
  });
}

test('E1/E2 月令七殺有食神、印月透殺透印仍保留原有格名', () => {
  for (const [day, label] of [[2, '食神制殺的可見條件'], [6, '殺印相生']]) {
    assert.equal(analyzeStructure(buildChart({ ...birth, month: 1, day })).supportingPattern, label);
  }
});

test('E11 獨立呈現缺時只有三宮，不合成時宮或方向', () => {
  const palm = buildPalm(unknown);
  assert.equal(palm.ready, false);
  assert.equal(palm.latest, null);
  assert.deepEqual(palm.palaces.map(p => p.zhi), ['午', '酉', '未']);
  assert.ok(palm.firstSentence.includes(missingHour));
  for (const lang of [locale, 'zh-Hans', 'en']) assert.equal(buildPalmSynthesis(palm.palaces, lang), null);
  assert.deepEqual([palm.cause, palm.fruit, palm.seed], ['', '', '']);
  assert.doesNotMatch(composePalmReport('', palm, ''), /四宮|四、前因、今果、後種/);
});

test('E11 合卷不以未宮天驛星當作最近一世', () => {
  const reading = buildPalmReading(unknown, locale);
  assert.equal(reading.sections.length, 3);
  assert.ok(reading.warning.includes(missingHour));
  assert.doesNotMatch(JSON.stringify(reading), /目前四宮|前一世落在|你可以看見風險|用前四世/);
  const book = renderBook(unknown);
  assert.ok(book.includes('出生時辰'));
  assert.doesNotMatch(book, /最近一世|天驛星|你可以看見風險|目前四宮/);
});

test('E11 已知時辰維持四宮，取寅宮人道天權星', () => {
  const palm = buildPalm(birth);
  assert.deepEqual(palm.palaces.map(p => p.zhi), ['午', '酉', '未', '寅']);
  const synthesis = buildPalmSynthesis(palm.palaces, locale);
  assert.match(synthesis.presentBody, /前一世落在人道，主星是天權星/);
  assert.match(synthesis.directionBody, /保留承擔能力/);
  const reading = buildPalmReading(birth, locale);
  assert.equal(reading.sections.length, 7);
  assert.equal(reading.sections.at(-1).body, synthesis.directionBody);
});

test('E4 北京小寒後逆行，餘月保留日數，丙子首運仍在 2000 年', () => {
  const chart = buildChart({
    ...birth, year: 2000, month: 1, day: 9, hour: 7, minute: 23,
    city: { name: 'Beijing', display: '北京', country: 'CN', timezone: 'Asia/Shanghai', latitude: 39.9042, longitude: 116.4074 },
  });
  // 對照 dayun-cases.json 中另一筆逆行盤，餘日確實跨年時不可直接捨去。
  const crossing = buildChart({
    ...birth, year: 2010, month: 4, day: 19, hour: 10, minute: 6, gender: 'female',
    city: { name: 'Beijing', display: '北京', country: 'CN', timezone: 'Asia/Shanghai', latitude: 39.9042, longitude: 116.4074 },
  });
  assert.equal(crossing.dayun[0].startYear, 2015);
  assert.equal(chart.dayun[0].ganZhi, '丙子');
  assert.equal(chart.dayun[1].ganZhi, '乙亥');
  assert.equal(chart.dayun.length, 8);
  chart.dayun.forEach(({ startYear, endYear, startAge, endAge }, i) => {
    const offset = i * 10;
    assert.deepEqual([startYear, endYear, startAge, endAge], [2000 + offset, 2009 + offset, 1 + offset, 10 + offset]);
  });
});
