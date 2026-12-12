import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { FROST_PHASES, FROST_END, FROST_SECTIONS, START_WINTER_PHASES, SOLAR_TERMS_24, seasonalPackForSkin, seasonalState, solarTermsForYear, solarTermInstant, frostEdition, seasonalSkinId, resolvePentadArt, SEASONAL_FALLBACK_ART } from '../src/lib/seasonal-skins.ts';
import { SITE_SKIN_IDS } from '../lib/owner-site-skin-public.js';
import { skinById, southernAutoArt } from '../src/lib/theme-skins.ts';

test('auto spans all seasons, and Sydney civil 00:01 switch is timezone independent', () => {
  assert.equal(seasonalSkinId(new Date('2026-10-22T13:00:59.999Z')), 'solar-cold-dew');
  assert.equal(seasonalSkinId(new Date('2026-10-22T13:01:00Z')), 'solar-frost-descent');
  assert.equal(seasonalSkinId(new Date('2027-01-01T00:00Z')), 'solar-winter-solstice');
});
test('each of the three scenes changes on its exact scheduled boundary', () => {
  FROST_PHASES.forEach((p, i) => {
    const boundary = Date.parse(p.start);
    assert.equal(frostEdition(new Date(boundary)).art, p.art);
    if (i) assert.equal(frostEdition(new Date(boundary-1)).art, FROST_PHASES[i-1].art);
    for (const locale of ['zh-Hant','zh-Hans','en']) assert.ok(p.name[locale] && p.quote[locale]);
  });
  assert.equal(frostEdition(new Date(FROST_END)).current, false);
});
test('Start of Winter has distinct real paintings and changes on Sydney pentad boundaries', () => {
  assert.equal(new Set(START_WINTER_PHASES.map(p => p.art)).size, 3);
  const instants = ['2026-11-06T13:01:00Z', '2026-11-11T13:01:00Z', '2026-11-16T13:01:00Z'];
  for (const [i, instant] of instants.entries()) {
    const state = seasonalState(new Date(instant));
    assert.equal(state.term.zh, '立冬');
    assert.equal(state.houIndex, i);
    for (const locale of ['zh-Hant', 'zh-Hans', 'en']) {
      assert.ok(START_WINTER_PHASES[i].name[locale]);
      assert.ok(START_WINTER_PHASES[i].quote[locale]);
    }
    const bytes = readFileSync(`public${START_WINTER_PHASES[i].art}`);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  }
  assert.equal(seasonalState(new Date('2026-11-11T13:00:59Z')).houIndex, 0);
  assert.equal(seasonalState(new Date('2026-11-16T13:00:59Z')).houIndex, 1);
});
test('every scheduled painting and section is a real local WebP, not a placeholder', () => {
  for (const file of [...FROST_PHASES.map(p => `public${p.art}`), ...FROST_SECTIONS.map(s => `public/theme-skins/solar-frost-descent/${s}.webp`)]) {
    const b = readFileSync(file);
    assert.equal(b.toString('ascii', 0, 4), 'RIFF', file);
    assert.equal(b.toString('ascii', 8, 12), 'WEBP', file);
    assert.equal(b.readUInt32LE(4) + 8, b.length, file);
  }
});
test('all twelve existing branch paintings are preserved; no repeat generation needed', () => {
  for (const key of ['zi','chou','yin','mao','chen','si','wu','wei','shen','you','xu','hai']) assert.ok(existsSync(`public/report-visuals/branches/${key}.webp`));
});
test('auto uses existing protected publisher and keeps manual rollback available', () => {
  assert.ok(SITE_SKIN_IDS.has('solar-auto'));
  assert.ok(SITE_SKIN_IDS.has('solar-frost-descent'));
  const source=readFileSync('src/lib/theme-skins.ts','utf8');
  assert.match(source,/credentials: "same-origin"/);
  assert.match(source,/site-skin.publish/);
  assert.match(source,/data-zws-selection/);
  assert.match(readFileSync('src/components/owner-theme-skins-manager.tsx','utf8'),/data-seasonal-theme-collection/);
});

test('the full 24-term 72-hou catalogue has accurate trilingual names and a skin for each term', () => {
  assert.equal(SOLAR_TERMS_24.length,24);
  assert.equal(new Set(SOLAR_TERMS_24.map(x => x.longitude)).size,24);
  assert.equal(SOLAR_TERMS_24.reduce((a,t) => a+t.hou.length,0),72);
  for(const term of SOLAR_TERMS_24){
    assert.ok(term.zh&&term.hans&&term.en&&term.skinId);
    assert.ok(SITE_SKIN_IDS.has(term.skinId), `undefined existing skin: ${term.skinId}`);
    for(const hou of term.hou){
      for(const locale of ['zh-Hant','zh-Hans','en']) assert.ok(hou[locale].trim(),`missing ${locale} of ${term.zh}`);
    }
  }
  assert.deepEqual(SOLAR_TERMS_24.find(t=>t.zh==='霜降').hou.map(h=>h['zh-Hant']),['豺乃祭獸','草木黃落','蟄蟲咸俯']);
});
test('astronomical solar longitude determines the Sydney date: cross-check NAOJ 2026 and 2027',()=>{
  const y2026=solarTermsForYear(2026), y2027=solarTermsForYear(2027);
  assert.equal(y2026.length,24);assert.equal(y2027.length,24);
  assert.equal(y2026.find(x=>x.spec.zh==='霜降').date,'2026-10-23');
  assert.equal(y2026.find(x=>x.spec.zh==='立冬').date,'2026-11-07');
  assert.equal(y2027.find(x=>x.spec.zh==='霜降').date,'2027-10-24');
  assert.equal(y2027.find(x=>x.spec.zh==='立冬').date,'2027-11-08');
  // NAOJ 2026 霜降: Oct 23 18:38 JST -> 09:38 UTC.
  assert.ok(Math.abs(solarTermInstant(2026,210,10,23).getTime()-Date.parse('2026-10-23T09:38:00Z'))<12*60000);
  // NAOJ 2027 霜降: Oct 24 00:33 JST -> Oct 23 15:33 UTC.
  assert.ok(Math.abs(solarTermInstant(2027,210,10,23).getTime()-Date.parse('2027-10-23T15:33:00Z'))<12*60000);
});
test('all 72 pentads switch at the scheduled Sydney dates, no gaps or repeated identities',()=>{
 for(const year of [2026,2027,2028,2030]){
  const terms=solarTermsForYear(year);
  for(const entry of terms) {
    const [y,m,d]=entry.date.split('-').map(Number);
    const atDays=(days,hm='00:01')=>{
      const t = new Date(Date.UTC(y,m-1,d+days));
      const yyyy=t.getUTCFullYear(),mm=String(t.getUTCMonth()+1).padStart(2,'0'),dd=String(t.getUTCDate()).padStart(2,'0');
      const iso=`${yyyy}-${mm}-${dd}T${hm}:00`;
      // Local midnight Sydney with correct time-zone DST offset (10 or 11 hours).
      const guesses=[10,11].map(offset=>new Date(iso+`+${offset}:00`));
      const sy=new Intl.DateTimeFormat('sv-SE',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
      const instant=guesses.find(x=>sy.format(x).replace(' ','T')===iso.slice(0,16));
      assert.ok(instant,`Sydney local instant for ${iso}`);
      return instant;
    };
    const first=seasonalState(atDays(0)),second=seasonalState(atDays(5)),third=seasonalState(atDays(10));
    assert.equal(first.term.zh,entry.spec.zh);
    assert.equal(first.houIndex,0);
    assert.equal(second.term.zh,entry.spec.zh);
    assert.equal(second.houIndex,1);
    assert.equal(third.term.zh,entry.spec.zh);
    assert.equal(third.houIndex,2);
    const before=seasonalState(atDays(0,'00:00'));
    assert.notEqual(before.term.zh,entry.spec.zh,`at midnight, previous term must stay until 00:01: ${entry.spec.zh}`);
  }
 }
});
test('homepage and theme manager display the individual pentad artworks',()=>{
  const home=readFileSync('src/components/painted-home.tsx','utf8');
  const themes=readFileSync('src/components/owner-theme-skins-manager.tsx','utf8');
  const resolver=readFileSync('src/lib/theme-skins.ts','utf8');
  assert.match(home,/data-solar-hou/);
  assert.match(home,/seasonalAuto\.hou\[locale\]/);
  assert.match(themes,/data-phenology-auto/);
  assert.match(themes,/data-phenology-rule/);
  assert.match(themes,/data-sydney-seasons/);
  assert.match(themes,/SYDNEY_SEASON_SKINS\.map/);
  assert.doesNotMatch(themes,/data-seasonal-72-list/);
  assert.match(themes,/SEASONAL_SKINS\.map/);
  assert.doesNotMatch(themes,/藍花榆/);
  assert.match(resolver,/window\.setInterval\(refreshAutoSkinIfDue, 30_000\)/);
  assert.match(resolver,/visibilitychange/);
});

test('all 72 pentads have distinct real artwork and trilingual copy', () => {
  const paths = [];
  for (const term of SOLAR_TERMS_24) {
    const phases = term.skinId === 'solar-frost-descent' ? FROST_PHASES : seasonalPackForSkin(term.skinId);
    assert.equal(phases?.length, 3, term.zh);
    for (const phase of phases) {
      for (const locale of ['zh-Hant', 'zh-Hans', 'en']) {
        assert.ok(phase.name[locale]?.trim(), `${term.zh} ${locale} name`);
        assert.ok(phase.quote[locale]?.trim(), `${term.zh} ${locale} quote`);
      }
      const bytes = readFileSync(`public${phase.art}`);
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', phase.art);
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', phase.art);
      assert.ok(bytes.length > 10_000, phase.art);
      paths.push(phase.art);
    }
  }
  assert.equal(paths.length, 72);
  assert.equal(new Set(paths).size, 72);
});

test('solar-auto uses the accepted southern Start of Winter original during the 2026 term only', () => {
  const art = '/theme-skins/southern/start-winter-2026.webp';
  const southArtBytes = readFileSync(`public${art}`);
  assert.equal(southArtBytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(southArtBytes.toString('ascii', 8, 12), 'WEBP');
  assert.equal(southArtBytes.readUInt32LE(4) + 8, southArtBytes.length);

  for (const [i, instant] of [
    '2026-11-06T13:01:00Z',
    '2026-11-11T13:01:00Z',
    '2026-11-16T13:01:00Z',
  ].entries()) {
    const now = new Date(instant);
    const state = seasonalState(now);
    assert.equal(state.term.skinId, 'solar-start-winter');
    assert.equal(state.houIndex, i);
    assert.equal(southernAutoArt(state.term, 'south', now), art);
    assert.equal(southernAutoArt(state.term, 'north', now), null);
    assert.equal(southernAutoArt(state.term, 'unknown', now), null);
  }

  const before = new Date('2026-11-06T13:00:59Z');
  assert.notEqual(seasonalState(before).term.skinId, 'solar-start-winter');
  assert.equal(southernAutoArt(seasonalState(before).term, 'south', before), null);

  const nextTerm = new Date('2026-11-21T13:01:00Z');
  assert.notEqual(seasonalState(nextTerm).term.skinId, 'solar-start-winter');
  assert.equal(southernAutoArt(seasonalState(nextTerm).term, 'south', nextTerm), null);

  const nextYear = new Date('2027-11-07T13:01:00Z');
  assert.equal(seasonalState(nextYear).term.skinId, 'solar-start-winter');
  assert.equal(southernAutoArt(seasonalState(nextYear).term, 'south', nextYear), null);

  const themeSource = readFileSync('src/lib/theme-skins.ts', 'utf8');
  assert.match(themeSource, /southernAutoArt\(auto\.term, visitorHemisphere, new Date\(\)\)/);
});

test('automatic and manually selected Frost use the generic hero when a pentad has no art', (t) => {
  const phase = FROST_PHASES[1];
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-30T12:00:00Z') });
  const frostHero = FROST_PHASES[0].art;
  for (const id of ['solar-auto', 'solar-frost-descent']) {
    assert.equal(skinById(id).hero, phase.art);
  }

  const dedicatedArt = phase.art;
  try {
    phase.art = '';
    for (const id of ['solar-auto', 'solar-frost-descent']) {
      assert.equal(skinById(id).hero, frostHero);
    }
    assert.equal(frostEdition(new Date(), '').art, SEASONAL_FALLBACK_ART);
  } finally {
    phase.art = dedicatedArt;
  }
});

test('resolvePentadArt implements a 3-layer fallback: pentad → term hero → global default', () => {
  // Layer 1: dedicated pentad painting when the pack defines one.
  const frostHero = '/theme-skins/solar-frost-descent/hero-frost-descent.webp';
  assert.equal(
    resolvePentadArt('solar-frost-descent', 0, frostHero),
    FROST_PHASES[0].art,
    'Frost pentad 0 should resolve to its dedicated painting',
  );
  assert.equal(
    resolvePentadArt('solar-start-winter', 1, '/theme-skins/solar-start-winter/water-begins-freezing.webp'),
    START_WINTER_PHASES[1].art,
    'Start-of-winter pentad 1 should resolve to its dedicated painting',
  );
  // A term with extra quotes pack resolves to its numbered pentad art.
  const majorColdHero = '/theme-skins/solar-major-cold/1.webp';
  assert.equal(
    resolvePentadArt('solar-major-cold', 2, majorColdHero),
    '/theme-skins/solar-major-cold/3.webp',
    'Major Cold pentad 2 should resolve to /3.webp',
  );

  // Layer 2: when no pack exists, fall back to the term's generic hero.
  const unknownHero = '/theme-skins/some-generic-hero.webp';
  assert.equal(
    resolvePentadArt('nonexistent-skin-id', 0, unknownHero),
    unknownHero,
    'Unknown skin should fall back to the provided hero',
  );

  // Layer 3: when both pentad art and hero are absent, fall back to global default.
  assert.equal(
    resolvePentadArt('nonexistent-skin-id', 0, ''),
    SEASONAL_FALLBACK_ART,
    'Empty hero should fall back to the global default',
  );

  // The global default must be a real local file.
  assert.ok(existsSync(`public${SEASONAL_FALLBACK_ART}`), 'Global fallback art must exist on disk');

  // Every term's pentad art must never be empty, whether resolved via a dedicated
  // pack, the extra-quotes pack, or the global default.
  for (const term of SOLAR_TERMS_24) {
    const pack = term.skinId === 'solar-frost-descent' ? FROST_PHASES : seasonalPackForSkin(term.skinId);
    assert.ok(pack, `Every term must have a pack: ${term.skinId}`);
    for (let i = 0; i < 3; i++) {
      const art = resolvePentadArt(term.skinId, i, '');
      assert.ok(art && art.length > 0, `Pentad art for ${term.zh} #${i} must never be empty`);
      assert.ok(existsSync(`public${art}`), `Missing pentad asset on disk: ${art}`);
    }
  }
});

test('all 72 pentad images across 24 solar terms are distinct existing WebPs and quiz-share-card uses resolvePentadArt', async () => {
  const { readFileSync } = await import('node:fs');
  const quizShareSrc = readFileSync(new URL('../src/lib/quiz-share-card.ts', import.meta.url), 'utf8');
  assert.match(quizShareSrc, /resolvePentadArt\(/, 'quiz-share-card must delegate fallback to resolvePentadArt');
  const seen = new Set();
  for (const term of SOLAR_TERMS_24) {
    for (let i = 0; i < 3; i++) {
      const art = resolvePentadArt(term.skinId, i, '');
      assert.ok(existsSync(`public${art}`), `Missing asset for ${term.zh} #${i}: ${art}`);
      seen.add(art);
    }
  }
  assert.equal(seen.size, 72, 'Expected 72 distinct pentad image paths across 24 solar terms');
});
