import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selectZiweiDecadalIndex, ziweiNominalAge, ziweiCurrentLunarYear, buildZiweiReading } from '../src/lib/specialist-reading.ts';

const periods = [{ ageStart: 4, ageEnd: 13 }, { ageStart: 14, ageEnd: 23 }, { ageStart: 24, ageEnd: 33 }];

test('true-solar Ziwei refuses repeated or nonexistent local time at DST changes', () => {
  const base = { timeUnknown: false, gender: 'male', relation: 'unset', ziPolicy: 'midnight', useTrueSolar: true, city: { name: 'Sydney', country: 'Australia', display: 'Sydney', latitude: -33.87, longitude: 151.21, timezone: 'Australia/Sydney' } };
  for (const locale of ['zh-Hant', 'zh-Hans', 'en']) {
    for (const date of [{year: 2024, month: 10, day: 6, hour: 2, minute: 30}, {year: 2025, month: 4, day: 6, hour: 2, minute: 30}]) {
      const result = buildZiweiReading({ ...base, ...date }, locale);
      assert.equal(result.chart, undefined);
      assert.deepEqual(result.sections, []);
      assert.ok(result.lead);
    }
    for (const date of [{year: 2024, month: 10, day: 6, hour: 1, minute: 30}, {year: 2024, month: 10, day: 6, hour: 3, minute: 30}]) {
      assert.ok(buildZiweiReading({ ...base, ...date }, locale).chart);
    }
  }
});

test('Ziwei applies enabled birthplace true solar time across hour and lunar-year boundaries', () => {
  const city = { name: 'Synthetic', country: 'AU', display: 'Synthetic', latitude: -34, longitude: 120, timezone: 'Australia/Sydney' };
  const base = { city, timeUnknown: false, gender: 'male', relation: 'unset', ziPolicy: 'midnight' };
  for (const locale of ['zh-Hant', 'zh-Hans', 'en']) {
    const birth = { ...base, year: 1990, month: 6, day: 15, hour: 11, minute: 5 };
    assert.equal(buildZiweiReading({ ...birth, useTrueSolar: false }, locale).chart.data.input.timeBranch, '午');
    const corrected = buildZiweiReading({ ...birth, useTrueSolar: true }, locale);
    assert.equal(corrected.chart.data.input.timeBranch, '巳');
    assert.ok(corrected.warning);
    const newYear = { ...base, year: 2025, month: 1, day: 29, hour: 0, minute: 10 };
    assert.equal(buildZiweiReading({ ...newYear, useTrueSolar: false }, locale).chart.data.input.yearBranch, '巳');
    const previousDay = buildZiweiReading({ ...newYear, useTrueSolar: true }, locale).chart.data.input;
    assert.equal(previousDay.yearBranch, '辰');
    assert.equal(previousDay.timeBranch, '戌');
  }
});

test('unconfirmed birthplace never applies a fabricated true solar correction', () => {
  const birth = { year: 1990, month: 6, day: 15, hour: 11, minute: 5, timeUnknown: false, gender: 'male', relation: 'unset', ziPolicy: 'midnight', useTrueSolar: true, city: { name: 'Fallback', country: '', display: 'Fallback', latitude: 0, longitude: 120, timezone: 'Australia/Sydney', standardTimeFallback: true } };
  for (const locale of ['zh-Hant', 'zh-Hans', 'en']) {
    const result = buildZiweiReading(birth, locale);
    assert.equal(result.chart.data.input.timeBranch, '午');
    assert.ok(result.warning);
  }
});

test('correction outside the supported calendar withholds the chart rather than throwing', () => {
  const birth = { year: 1900, month: 1, day: 1, hour: 0, minute: 10, timeUnknown: false, gender: 'male', relation: 'unset', ziPolicy: 'midnight', useTrueSolar: true, city: { name: 'Synthetic', country: 'AU', display: 'Synthetic', latitude: -34, longitude: 120, timezone: 'Australia/Sydney' } };
  for (const locale of ['zh-Hant', 'zh-Hans', 'en']) {
    const result = buildZiweiReading(birth, locale);
    assert.equal(result.chart, undefined);
    assert.deepEqual(result.sections, []);
    assert.ok(result.lead);
  }
});

test('nominal age increments at lunar new year, not Gregorian new year', () => {
  assert.equal(ziweiNominalAge(1990, { year: 2025, month: 1, day: 28 }), 35);
  assert.equal(ziweiNominalAge(1990, { year: 2025, month: 1, day: 29 }), 36);
  assert.equal(ziweiNominalAge(1990, { year: 2101, month: 1, day: 1 }), null);
});

test('annual report follows lunar new year in the birth location', () => {
  assert.equal(ziweiCurrentLunarYear({ year: 2025, month: 1, day: 28 }), 2024);
  assert.equal(ziweiCurrentLunarYear({ year: 2025, month: 1, day: 29 }), 2025);
  assert.equal(ziweiCurrentLunarYear({ year: 2101, month: 1, day: 1 }), null);
  const birth = { year: 1990, month: 6, day: 15, hour: 10, minute: 0, timeUnknown: false, gender: 'male', relation: 'unspecified', ziPolicy: 'current', useTrueSolar: false, city: { name: 'Sydney', country: 'Australia', display: 'Sydney', latitude: -33.87, longitude: 151.21, timezone: 'Australia/Sydney' } };
  for (const [date, year] of [['2025-01-28T12:59:59Z', 2024], ['2025-01-28T13:00:00Z', 2025]]) {
    for (const [locale, label] of [['zh-Hant', `農曆 ${year} 年`], ['zh-Hans', `农历 ${year} 年`], ['en', `lunar year ${year}`]]) {
      const result = buildZiweiReading(birth, locale, new Date(date));
      assert.ok(result.sections.at(-1).body.includes(label));
    }
  }
});

test('annual layer is withheld when today cannot be converted', () => {
  const birth = { year: 1990, month: 6, day: 15, hour: 10, minute: 0, timeUnknown: false, gender: 'male', relation: 'unspecified', ziPolicy: 'current', useTrueSolar: false, city: { name: 'Sydney', country: 'Australia', display: 'Sydney', latitude: -33.87, longitude: 151.21, timezone: 'Australia/Sydney' } };
  for (const [locale, message] of [['zh-Hant', /無法確定當前流年/], ['zh-Hans', /无法确定当前流年/], ['en', /annual layer cannot be determined/]]) {
    const text = buildZiweiReading(birth, locale, new Date('2101-06-01T00:00:00Z')).sections.at(-1).body;
    assert.match(text, message);
    assert.doesNotMatch(text, /2101|null/);
  }
});

test('missing birth time withholds chart and report in all three languages', () => {
  const birth = { year: 1990, month: 6, day: 15, hour: 12, minute: 0, timeUnknown: true, gender: 'male', relation: 'unspecified', ziPolicy: 'current', useTrueSolar: false, city: { name: 'Sydney', country: 'Australia', display: 'Sydney', latitude: -33.87, longitude: 151.21, timezone: 'Australia/Sydney' } };
  for (const locale of ['zh-Hant', 'zh-Hans', 'en']) {
    const result = buildZiweiReading(birth, locale, new Date('2025-01-29T00:00:00Z'));
    assert.equal(result.chart, undefined);
    assert.deepEqual(result.sections, []);
    assert.ok(result.warning);
  }
});

test('annual report uses the correct sexagenary year across lunar new year', async () => {
  const { normalizeZiweiCalendarBirth } = await import('../src/lib/ziwei/calendar-normalization.ts');
  const { buildZiweiCoreChart } = await import('../src/lib/ziwei/core.ts');
  const { buildDecadals, buildZiweiTruthExtension } = await import('../src/lib/ziwei/horoscope.ts');
  const { buildZiweiPlainSummary } = await import('../src/lib/ziwei/plain-summary.ts');
  const { ZHAOWU_ZIWEI_CALCULATION_PROFILE: profile } = await import('../src/lib/ziwei/profiles.ts');
  const birth = { year: 1990, month: 6, day: 15, hour: 10, minute: 0, timeUnknown: false, gender: 'male', relation: 'unspecified', ziPolicy: 'current', useTrueSolar: false, city: { name: 'Sydney', country: 'Australia', display: 'Sydney', latitude: -33.87, longitude: 151.21, timezone: 'Australia/Sydney' } };
  const normalized = normalizeZiweiCalendarBirth({ civilDate: birth, timeConfidence: 'certain', profile: { id: profile.id, ...profile.calendar } });
  const chart = buildZiweiCoreChart(normalized.coreInput, { mutagenProfile: profile.mutagen, kuiYueProfile: profile.kuiYue });
  const periods = buildDecadals(chart, 'male');
  for (const [instant, lunarYear, stem, branch, age] of [
    ['2025-01-28T12:59:59Z', 2024, '甲', '辰', 35],
    ['2025-01-28T13:00:00Z', 2025, '乙', '巳', 36],
  ]) {
    const index = selectZiweiDecadalIndex(periods, age);
    const extension = buildZiweiTruthExtension({ chart, directionBasis: 'male', targetYear: { year: lunarYear, stem, branch }, activeDecadalIndex: index });
    for (const locale of ['zh-Hant', 'zh-Hans', 'en']) {
      const expected = buildZiweiPlainSummary({ chart, extension, locale, activeDecadalIndex: index, targetYear: lunarYear });
      const actual = buildZiweiReading(birth, locale, new Date(instant));
      assert.equal(actual.sections.at(-1).body, expected.paragraphs.at(-1));
    }
  }
});

test('selects age-boundary decade, withholding ages outside the chart', () => {
  for (const [age, expected] of [[null, null], [3, null], [4, 0], [13, 0], [14, 1], [23, 1], [24, 2], [34, null]]) {
    assert.equal(selectZiweiDecadalIndex(periods, age), expected);
  }
});

test('unknown direction does not manufacture a current decade in three languages', () => {
  const birth = { year: 1990, month: 6, day: 15, hour: 10, minute: 0, timeUnknown: false, gender: 'unspecified', relation: 'unspecified', ziPolicy: 'current', useTrueSolar: false, city: { name: 'Sydney', country: 'Australia', display: 'Sydney', latitude: -33.87, longitude: 151.21, timezone: 'Australia/Sydney' } };
  for (const [locale, pattern] of [['zh-Hant', /無法確定當前十年大限/], ['zh-Hans', /无法确定当前十年大限/], ['en', /current ten-year phase cannot be determined/]]) {
    const result = buildZiweiReading(birth, locale);
    assert.match(result.sections.map((section) => section.body).join(' '), pattern);
  }
});

test('unknown direction does not generate either decadal sequence or activation', async () => {
  const { buildZiweiCoreChart } = await import('../src/lib/ziwei/core.ts');
  const { buildZiweiTruthExtension } = await import('../src/lib/ziwei/horoscope.ts');
  const chart = buildZiweiCoreChart({ yearStem: '甲', yearBranch: '子', lunarMonth: 1, lunarDay: 1, timeBranch: '子' }, { mutagenProfile: 'south_iztro_v1' });
  const extension = buildZiweiTruthExtension({ chart, directionBasis: null, activeDecadalIndex: 0 });
  assert.deepEqual(extension.decadals, []);
  assert.equal(extension.activationEvents.some(event => event.scope === 'decadal'), false);
});

test('known-direction report uses the age-selected decade instead of the first', async () => {
  const { normalizeZiweiCalendarBirth } = await import('../src/lib/ziwei/calendar-normalization.ts');
  const { buildZiweiCoreChart } = await import('../src/lib/ziwei/core.ts');
  const { buildDecadals, buildZiweiTruthExtension } = await import('../src/lib/ziwei/horoscope.ts');
  const { buildZiweiPlainSummary } = await import('../src/lib/ziwei/plain-summary.ts');
  const { toLunar, yearMonthPillars } = await import('../src/lib/bazi/calendar.ts');
  const { ZHAOWU_ZIWEI_CALCULATION_PROFILE: profile } = await import('../src/lib/ziwei/profiles.ts');
  const birth = { year: 1990, month: 6, day: 15, hour: 10, minute: 0, timeUnknown: false, gender: 'male', relation: 'unspecified', ziPolicy: 'current', useTrueSolar: false, city: { name: 'Sydney', country: 'Australia', display: 'Sydney', latitude: -33.87, longitude: 151.21, timezone: 'Australia/Sydney' } };
  const normalized = normalizeZiweiCalendarBirth({ civilDate: birth, timeConfidence: 'certain', profile: { id: profile.id, ...profile.calendar } });
  const chart = buildZiweiCoreChart(normalized.coreInput, { mutagenProfile: profile.mutagen, kuiYueProfile: profile.kuiYue });
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: birth.city.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(p => [p.type, Number(p.value)]));
  const age = toLunar(parts.year, parts.month, parts.day).year - normalized.effectiveLunarDate.year + 1;
  const index = selectZiweiDecadalIndex(buildDecadals(chart, 'male'), age);
  assert.ok(index > 0);
  const year = toLunar(parts.year, parts.month, parts.day).year;
  const pillar = yearMonthPillars(new Date(Date.UTC(year, 5, 1))).year;
  const extension = buildZiweiTruthExtension({ chart, directionBasis: 'male', targetYear: { year, stem: pillar[0], branch: pillar[1] }, activeDecadalIndex: index });
  const expected = buildZiweiPlainSummary({ chart, extension, locale: 'zh-Hant', activeDecadalIndex: index, targetYear: year });
  const actual = buildZiweiReading(birth, 'zh-Hant');
  assert.equal(actual.sections.at(-1).body, expected.paragraphs.at(-1));
});
