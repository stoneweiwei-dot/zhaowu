import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selectZiweiDecadalIndex, ziweiNominalAge, buildZiweiReading } from '../src/lib/specialist-reading.ts';

const periods = [{ ageStart: 4, ageEnd: 13 }, { ageStart: 14, ageEnd: 23 }, { ageStart: 24, ageEnd: 33 }];

test('nominal age increments at lunar new year, not Gregorian new year', () => {
  assert.equal(ziweiNominalAge(1990, { year: 2025, month: 1, day: 28 }), 35);
  assert.equal(ziweiNominalAge(1990, { year: 2025, month: 1, day: 29 }), 36);
  assert.equal(ziweiNominalAge(1990, { year: 2101, month: 1, day: 1 }), null);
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
  const year = new Date().getUTCFullYear();
  const pillar = yearMonthPillars(new Date(Date.UTC(year, 5, 1))).year;
  const extension = buildZiweiTruthExtension({ chart, directionBasis: 'male', targetYear: { year, stem: pillar[0], branch: pillar[1] }, activeDecadalIndex: index });
  const expected = buildZiweiPlainSummary({ chart, extension, locale: 'zh-Hant', activeDecadalIndex: index, targetYear: year });
  const actual = buildZiweiReading(birth, 'zh-Hant');
  assert.equal(actual.sections.at(-1).body, expected.paragraphs.at(-1));
});
