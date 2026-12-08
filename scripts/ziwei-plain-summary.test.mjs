import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildZiweiCoreChart, buildZiweiTruthExtension, buildZiweiPlainSummary } from '../src/lib/ziwei/index.ts';
import { buildZiweiReading } from '../src/lib/specialist-reading.ts';

const chart = buildZiweiCoreChart({ yearStem:'甲', yearBranch:'子', lunarMonth:1, lunarDay:1, timeBranch:'子' }, { mutagenProfile:'south_iztro_v1' });
const extension = buildZiweiTruthExtension({ chart, directionBasis:'male', targetYear:{year:2026,stem:'丙',branch:'午'}, activeDecadalIndex:2 });

test('three-language summary reports actual palace evidence and does not assert personal traits', () => {
  for (const locale of ['zh-Hant', 'zh-Hans', 'en']) {
    const report = buildZiweiPlainSummary({ chart, extension, locale, activeDecadalIndex:2, targetYear:2026 });
    assert.equal(report.paragraphs.length, 6);
    assert.ok(report.paragraphs.at(-1).includes('2026'));
    assert.ok(report.internalEvidence.some((entry) => entry.source === 'natal'));
    assert.ok(report.internalEvidence.some((entry) => entry.source === 'decadal'));
    assert.ok(report.internalEvidence.some((entry) => entry.source === 'yearly'));
    const life = chart.palaces.find((palace) => palace.name === '命');
    const lifeStars = Object.entries(chart.majorStars).filter(([, branch]) => branch === life.branch).map(([star]) => star);
    assert.equal(report.internalEvidence.find((entry) => entry.source === 'natal').signal, `命:${lifeStars.join('+') || 'no-major-star'}`);
    assert.doesNotMatch(report.paragraphs.join(' '), /你適合|你适合|你的性格|you are well suited|you tend to/i);
    assert.match(report.closing, locale === 'en' ? /not verified personality traits/ : /不是已证实|不是已證實/);
    if (locale === 'en') assert.doesNotMatch(report.paragraphs.join(' '), /[\u3400-\u9fff]/u);
  }
});

test('natal transformation and related-palace claims trace back to calculated placements', () => {
  const mapping = [['命','natal'], ['官祿','work'], ['財帛','money'], ['夫妻','relationship'], ['福德','inner']];
  for (const [name, source] of mapping) {
    const palace = chart.palaces.find((item) => item.name === name);
    const transforms = extension.natalMutagens.filter((event) => event.branch === palace.branch);
    for (const locale of ['zh-Hant','zh-Hans','en']) {
      const report = buildZiweiPlainSummary({ chart, extension, locale, activeDecadalIndex:2, targetYear:2026 });
      const trace = report.internalEvidence.find((entry) => entry.source === source && entry.signal.includes('natal-transformations:'));
      assert.ok(trace);
      for (const event of transforms) assert.ok(trace.signal.includes(`${event.targetStar}化${event.transformation}`));
      if (transforms.length === 0) assert.ok(trace.signal.endsWith('natal-transformations:none'));
    }
  }
});

test('auxiliary stars in natal transformations receive English and Simplified labels', () => {
  const life = chart.palaces.find((item) => item.name === '命');
  const modified = { ...extension, natalMutagens:[{ ...extension.natalMutagens[0], branch:life.branch, targetStar:'左輔', transformation:'科' }] };
  const en = buildZiweiPlainSummary({ chart, extension:modified, locale:'en', activeDecadalIndex:2, targetYear:2026 });
  const hans = buildZiweiPlainSummary({ chart, extension:modified, locale:'zh-Hans', activeDecadalIndex:2, targetYear:2026 });
  assert.match(en.paragraphs[0], /Zuo Fu Ke/);
  assert.match(hans.paragraphs[0], /左辅化科/);
});

test('supporting and difficult-star symbols come only from the actual palace', () => {
  const life = chart.palaces.find((item) => item.name === '命');
  const other = chart.palaces.find((item) => item.name === '夫妻');
  const modified = { ...extension, natalStars:[
    { star:'左輔', branch:life.branch, scope:'natal' },
    { star:'擎羊', branch:other.branch, scope:'natal' },
  ] };
  for (const [locale, present, absent] of [['zh-Hant','左輔','擎羊'], ['zh-Hans','左辅','擎羊'], ['en','Zuo Fu','Qing Yang']]) {
    const report = buildZiweiPlainSummary({ chart, extension:modified, locale, activeDecadalIndex:2, targetYear:2026 });
    assert.ok(report.paragraphs[0].includes(present));
    assert.ok(!report.paragraphs[0].includes(absent));
    assert.ok(report.internalEvidence.some((entry) => entry.source === 'natal' && entry.signal === '命:natal-process-stars:左輔'));
  }
});

test('decadal and annual transformations retain separate computed evidence', () => {
  for (const locale of ['zh-Hant','zh-Hans','en']) {
    const report = buildZiweiPlainSummary({ chart, extension, locale, activeDecadalIndex:2, targetYear:2026 });
    const last = report.paragraphs.at(-1);
    assert.match(last, locale === 'en' ? /Decadal transformations/ : /大限四化/);
    assert.match(last, locale === 'en' ? /Annual transformations/ : /流年四化/);
    for (const [source, events] of [['decadal', extension.decadals[2].mutagens], ['yearly', extension.yearly.mutagens]]) {
      const trace = report.internalEvidence.find((entry) => entry.source === source && entry.signal.startsWith('transformations:'));
      for (const event of events) assert.ok(trace.signal.includes(`${event.targetStar}化${event.transformation}@${event.branch ?? '?'}`));
    }
    const mismatch = buildZiweiPlainSummary({ chart, extension, locale, activeDecadalIndex:2, targetYear:2027 });
    assert.doesNotMatch(mismatch.paragraphs.at(-1), /2027|Annual transformations|流年四化/);
    assert.equal(mismatch.internalEvidence.some((entry) => entry.source === 'yearly'), false);
  }
});

test('specialist page receives the limitation instead of discarding it', () => {
  const birth = { year:1990, month:6, day:15, hour:10, minute:0, timeUnknown:false, gender:'male', relation:'unset', ziPolicy:'midnight', useTrueSolar:false, city:{name:'Sydney', country:'AU', display:'Sydney', latitude:-33.87, longitude:151.21, timezone:'Australia/Sydney'} };
  for (const locale of ['zh-Hant','zh-Hans','en']) {
    const result = buildZiweiReading(birth, locale, new Date('2026-06-01T00:00:00Z'));
    assert.match(result.lead, locale === 'en' ? /not verified personality traits/ : /不是已证实|不是已證實/);
  }
});

test('missing direction or annual evidence is stated rather than guessed', () => {
  const empty = buildZiweiTruthExtension({ chart, directionBasis:null, targetYear:null, activeDecadalIndex:null });
  for (const locale of ['zh-Hant','zh-Hans','en']) {
    const report = buildZiweiPlainSummary({ chart, extension:empty, locale, activeDecadalIndex:null, targetYear:null });
    assert.match(report.paragraphs.at(-1), locale === 'en' ? /cannot be determined/ : /无法确定|無法確定/);
    assert.equal(report.internalEvidence.some((entry) => entry.source === 'decadal' || entry.source === 'yearly'), false);
  }
});
