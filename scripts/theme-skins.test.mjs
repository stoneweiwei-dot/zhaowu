import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { readThemeCatalog } from './lib/theme-catalog.mjs';
import { SITE_SKIN_IDS, validSiteSkin } from '../lib/owner-site-skin-public.js';

const ts = readFileSync("src/lib/theme-skins.ts", "utf8");
const css = readFileSync("src/theme-skins.css", "utf8");
const html = readFileSync("index.html", "utf8");
const ids = readThemeCatalog(ts);

test("all catalog skins are included, original 18 preserved, unique ids and catalog order", () => {
  assert.ok(ids.length >= 18);
  assert.deepEqual(ids.map((s) => s.ref), Array.from({ length: ids.length }, (_, i) => i + 1));
  assert.equal(new Set(ids.map((s) => s.id)).size, ids.length);
  assert.deepEqual(ids.slice(0, 10).map((s) => s.ref), Array.from({ length: 10 }, (_, i) => i + 1));
  for (const skin of ids) {
    assert.match(skin.id, /^[a-z][a-z0-9-]+$/);
    assert.ok(['light', 'dark'].includes(skin.mode));
    for (const key of ['zh', 'hans', 'en', 'noteZh', 'noteHans', 'noteEn', 'hero', 'focus']) assert.ok(typeof skin[key] === 'string' && skin[key].trim(), `${skin.id}: missing ${key}`);
    assert.equal(skin.swatch.length, 3);
    for (const hex of skin.swatch) assert.match(hex, /^#[\da-f]{6}$/i);
  }
});
const full = readFileSync("src/theme-skins-full.css", "utf8");
test("Song Quiet group uses the existing skin engine and light contrast mode", () => {
  const quiet = ids.slice(10, 14);
  assert.equal(quiet.length, 4);
  assert.ok(quiet.every((s) => s.id.startsWith("song-") && s.mode === "light"));
  const manager = readFileSync("src/components/owner-theme-skins-manager.tsx", "utf8");
  assert.match(manager, /data-theme-family=\{family\.id\}/);
  assert.ok(full.includes('html[data-zws^="song-"]'));
});
test("青木 series (15-18): three light skins and one dark rain skin on the existing engine", () => {
  const g = ids.slice(14, 18);
  assert.equal(g.length, 4);
  assert.ok(g.every((s) => s.id.startsWith("verdant-")));
  assert.deepEqual(g.map((s) => s.mode), ["light", "light", "light", "dark"]);
  const manager = readFileSync("src/components/owner-theme-skins-manager.tsx", "utf8");
  assert.match(manager, /data-curated-theme-grid/);
  assert.ok(full.includes("ol.zw-home-steps") && full.includes("#birth-year"), "home panels + birth fields have dark-skin rules");
});
test("every skin has tokens, a full-set definition and crisp art on disk", () => {
  for (const { id, hero, focus } of ids) {
    assert.ok(css.includes(`html[data-zws="${id}"] { --zws-page`) || css.includes(`html[data-zws="${id}"], `), `tokens for ${id}`);
    assert.ok(hero.startsWith('/') && !hero.includes('..') && focus, `local hero + focus for ${id}`);
    assert.ok(existsSync(`public${hero}`), `art file for ${id}: ${hero}`);
    // Prior 24 themes retain archived homepage previews; new themes use the live
    // DOM editorial composition rendered by OwnerThemeSkinsManager.
    if (ids.find(s => s.id === id).ref <= 24) assert.ok(existsSync(`public/theme-previews/${id}.jpg`), `actual homepage preview for ${id}`);
    assert.ok(full.includes(`html[data-zws="${id}"]`), `full-set rules for ${id}`);
  }
});
test("full set paints every page, cards, type and almanac from the skin", () => {
  for (const needle of ["--zws-art", "--zws-card-orn", "--zws-font-d", "zw-ink-board", "zhaowu-site-header", "#life-view"]) {
    assert.ok(full.includes(needle), `theme-skins-full.css covers ${needle}`);
  }
  const main = readFileSync("src/main.tsx", "utf8");
  assert.ok(main.indexOf("theme-skins.css") < main.indexOf("theme-skins-full.css"));
});
test("a selected theme drives the full page environment, icon palette and typography", () => {
  const home = readFileSync("src/components/painted-home.tsx", "utf8");
  const painted = readFileSync("src/painted-home.css", "utf8");
  assert.match(home, /'--ph-highlight': skin\?\.swatch\[2\]/);
  assert.match(painted, /var\(--ph-art\) var\(--zws-focus/);
  assert.match(painted, /--zw-icon-pine:\s*var\(--ph-accent\)/);
  assert.match(painted, /font-family:\s*var\(--zws-font-d/);
  assert.match(painted, /#root:has\(\.zw-painted-home\)\s*\{\s*background:\s*transparent/);
  assert.match(full, /\.zhaowu-home-sheet-shell\s*\{[\s\S]*?background-color:\s*transparent/);
});
test("empty report history presents one clear chart path without a quiz detour", () => {
  const history = readFileSync("src/routes/history.tsx", "utf8");
  assert.match(history, /<BrandIcon name="reports" size="lg" \/>/);
  assert.match(history, /<div><Link to="\/" hash="birth-form">\{copy\.createFirst\}<\/Link><\/div>/);
  assert.doesNotMatch(history, /<Link to="\/fun-tests">\{kindLabel\("fun-five-element"/);
});
test("pre-paint script dark list matches registry", () => {
  const dark = ids.filter((s) => s.mode === "dark").map((s) => s.id).sort();
  const inHtml = [...html.matchAll(/k === "([a-z-]+)"/g)].map((m) => m[1]).filter((x) => x !== "none").sort();
  assert.deepEqual(inHtml, dark);
});
test("skin CSS is inert without data-zws and loaded after the design system", () => {
  const main = readFileSync("src/main.tsx", "utf8");
  assert.ok(main.indexOf("zhaowu-design-system.css") < main.indexOf("theme-skins.css"));
  const bare = css.split("\n").filter((l) => /^(html body|html\[data-zws)/.test(l) === false && /^\s*(body|\.zw-|main)/.test(l));
  assert.equal(bare.length, 0, "no ungated top-level selectors");
});
test("site default uses the owner-selected pastel koi skin", () => {
  assert.match(ts, /SITE_DEFAULT_SKIN = "pastel-koi"/);
  assert.match(html, /var k = "pastel-koi"/);
  assert.match(readFileSync("lib/owner-site-skin-public.js", "utf8"), /res\.status === 404\) return \{ skin: "pastel-koi", configured: false \}/);
});

test('every catalog theme is accepted by the shared server publisher, without extra unknown ids', () => {
  assert.deepEqual([...SITE_SKIN_IDS].sort(), ['none', 'solar-auto', ...ids.map(s => s.id)].sort());
  for (const { id } of ids) assert.equal(validSiteSkin(id), id, `${id}: server publisher must accept the catalog theme`);
  assert.equal(validSiteSkin('unregistered-theme'), null);
});

test("all selected skins show the matching painting on report cover surfaces only", () => {
  const covers = [
    ".zhaowu-report-header",
    ".zhaowu-unified-birth-report > header",
    ".zhaowu-specialist-hero",
    ".zhaowu-visual-book-head",
    ".zhaowu-luck-head",
    ".history-entry-report",
    ".zw-saved-report-card",
  ];
  for (const selector of covers) assert.ok(full.includes(selector), `missing themed report cover: ${selector}`);
  assert.ok(full.includes("var(--zws-art) !important"), "report covers use the selected skin artwork");
  assert.ok(full.includes('html[data-zws][data-zws-mode="dark"] body main'), "night report ink stays readable");
  assert.ok(full.includes("body .zhaowu-report-header .zhaowu-report-art { display: none"), "do not show a second unrelated lotus image");
  const manager = readFileSync("src/components/owner-theme-skins-manager.tsx", "utf8");
  assert.match(manager, /data-owner-theme-card=\{skin\.id\}/);
  assert.match(manager, /onPreview\(\{ src: skin\.hero/);
});

// Resolve the actual root token cascade, including shared and per-skin rules.
// This checks readable foreground/background pairs rather than a copied palette.
const { default: postcss } = await import('postcss');
const skinRoots = [css, readFileSync('src/theme-skins-sets.css', 'utf8'), full].map(text => postcss.parse(text));
function tokensForSkin(skin, preview = false) {
  const attributes = { [preview ? 'data-owner-theme-card' : 'data-zws']: skin.id, 'data-zws-mode': skin.mode, ...(skin.mode === 'dark' ? {'data-zw-theme':'night'} : {}), lang:'zh-Hant' };
  const vars = {}, ranks = {};
  let order = 0;
  for (const root of skinRoots) root.walkRules(rule => {
    order++;
    for (const selector of rule.selector.split(',')) {
      const sel = selector.trim();
      if (!(preview ? /^(?:\[[^\]]+\])+$/ : /^html(?:\[[^\]]+\])+$/).test(sel)) continue;
      const attrs = [...sel.matchAll(/\[([\w-]+)(?:(\^=|=)["']([^"']+)["'])?\]/g)];
      if (!attrs.every(([,name,operator,value]) => name in attributes && (!operator || (operator === '=' ? attributes[name] === value : attributes[name].startsWith(value))))) continue;
      for (const decl of rule.nodes.filter(n => n.type === 'decl' && n.prop.startsWith('--'))) {
        const rank = [decl.important ? 1 : 0, attrs.length, order];
        const prev = ranks[decl.prop];
        if (!prev || rank[0] > prev[0] || (rank[0] === prev[0] && (rank[1] > prev[1] || (rank[1] === prev[1] && rank[2] >= prev[2])))) {
          ranks[decl.prop] = rank; vars[decl.prop] = decl.value;
        }
      }
    }
  });
  return vars;
}
function splitColourArgs(value) {
  let depth = 0, start = 0; const parts = [];
  for (let i = 0; i < value.length; i++) {
    if (value[i] === '(') depth++;
    if (value[i] === ')') depth--;
    if (value[i] === ',' && depth === 0) { parts.push(value.slice(start, i).trim()); start = i + 1; }
  }
  parts.push(value.slice(start).trim()); return parts;
}
function colour(value, vars, visited = new Set()) {
  const v = value.trim();
  const reference = v.match(/^var\((--[\w-]+)\)$/);
  if (reference) {
    assert.ok(!visited.has(reference[1]), `circular colour token ${reference[1]}`);
    assert.ok(vars[reference[1]], `missing colour token ${reference[1]}`);
    return colour(vars[reference[1]], vars, new Set([...visited, reference[1]]));
  }
  if (/^#[\da-f]{3,6}$/i.test(v)) {
    const hex = v.length === 4 ? [...v.slice(1)].map(c => c + c).join('') : v.slice(1);
    return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  }
  if (v.startsWith('color-mix(')) {
    const [space, first, second] = splitColourArgs(v.slice(10, -1));
    assert.equal(space, 'in srgb');
    const term = text => { const m = text.match(/\s+([\d.]+)%$/); return {rgb:colour(m ? text.slice(0,m.index) : text, vars, visited), weight:m ? Number(m[1])/100 : null}; };
    const a = term(first), b = term(second);
    const aw = a.weight ?? (b.weight === null ? .5 : 1 - b.weight), bw = b.weight ?? 1 - aw;
    return a.rgb.map((x,i) => (x*aw+b.rgb[i]*bw)/(aw+bw));
  }
  throw new Error(`Unsupported contrast colour: ${v}`);
}
function contrast(a, b) {
  const luminance = rgb => rgb.map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4).reduce((n,v,i) => n+v*[.2126,.7152,.0722][i],0);
  const la=luminance(a), lb=luminance(b); return (Math.max(la,lb)+.05)/(Math.min(la,lb)+.05);
}
test('all CSS skins meet 4.5:1 in both modes and owner cards use the published palette', () => {
  const defined = new Set();
  for (const root of skinRoots) root.walkRules(rule => {
    for (const match of rule.selector.matchAll(/\[data-zws="([^"]+)"\]/g)) defined.add(match[1]);
  });
  assert.deepEqual(defined, new Set(ids.map(skin => skin.id)));
  for (const skin of ids) {
    for (const mode of ['light', 'dark']) {
      const vars = tokensForSkin({ ...skin, mode });
      const paper = colour(vars['--zws-page'], vars);
      const ink = colour(vars['--zws-ink'], vars);
      const white = [1, 1, 1];
      assert.equal(contrast(paper, white) > contrast(ink, white), mode === 'dark', skin.id + ' ' + mode);
      const pairs = [['--zws-on-accent', '--zws-action-bg'], ['--zws-on-accent', '--zws-btn-bg']];
      for (const paper of ['--zws-page', '--zws-surface', '--zws-surface-soft']) {
        pairs.push(['--zws-ink', paper], ['--zws-soft', paper]);
      }
      const preview = mode === skin.mode ? tokensForSkin(skin, true) : null;
      for (const [fg, bg] of pairs) {
        const label = [skin.id, mode, fg, bg].join(' ');
        const ratio = contrast(colour(vars[fg], vars), colour(vars[bg], vars));
        assert.ok(ratio >= 4.5, label + ' ' + ratio.toFixed(2));
        if (preview) for (const key of [fg, bg]) {
          assert.deepEqual(colour(preview[key], preview), colour(vars[key], vars), label);
        }
      }
    }
  }
});

test('each skin keeps its catalog painting and frame', () => {
  for (const skin of ids) {
    const vars = tokensForSkin(skin);
    assert.ok(vars['--zws-art']?.includes(skin.hero), `${skin.id}: rendered art must match the catalog preview`);
    const sydneySeason = ['sydney-jacaranda', 'southern-summer', 'southern-autumn', 'southern-winter'].includes(skin.id);
    if (skin.id.startsWith('solar-')) {
      assert.equal(vars['--zws-card-orn'], 'none', `${skin.id} stays a still solar skin`);
      assert.equal(vars['--zws-card-frame'], 'none');
      assert.equal(vars['--zws-card-blur'], 'none');
    } else if (sydneySeason) {
      assert.notEqual(vars['--zws-card-orn'], 'none', `${skin.id} keeps a season ornament`);
      assert.notEqual(vars['--zws-card-frame'], 'none', `${skin.id} keeps a season frame`);
    } else {
      assert.notEqual(vars['--zws-card-orn'], 'none', `${skin.id} needs an edge motif`);
      assert.notEqual(vars['--zws-card-frame'], 'none', `${skin.id} needs a frame`);
      assert.equal(vars['--zws-card-blur'], 'none');
    }
  }
  const manualFrames = ids.filter((skin) => !skin.id.startsWith('solar-') && !['sydney-jacaranda', 'southern-summer', 'southern-autumn', 'southern-winter'].includes(skin.id)).map((skin) => tokensForSkin(skin)['--zws-card-frame']);
  assert.equal(new Set(manualFrames).size, manualFrames.length, 'each manual theme keeps its own frame');
  const seasons = ['sydney-jacaranda', 'southern-summer', 'southern-autumn', 'southern-winter'].map((id) => tokensForSkin(ids.find((skin) => skin.id === id)));
  assert.equal(new Set(seasons.map((vars) => vars['--zws-page'])).size, 4);
  assert.equal(new Set(seasons.map((vars) => vars['--zws-card-frame'])).size, 4);
  assert.equal(new Set(seasons.map((vars) => vars['--zws-art'])).size, 4);
});

test('curated themes keep visibly different page palettes instead of one shared paper colour', () => {
  const registry = readFileSync("src/lib/theme-skins.ts", "utf8");
  const curatedBlock = registry.match(/CURATED_SKIN_CATALOG:[\s\S]*?= \[([\s\S]*?)\] as const;/)?.[1] ?? "";
  const curatedIds = [...curatedBlock.matchAll(/\{ id: "([a-z-]+)", family:/g)].map((match) => match[1]);
  const pages = curatedIds.map((id) => {
    const vars = tokensForSkin(ids.find((skin) => skin.id === id));
    const ref = /^var\((--[\w-]+)\)$/.exec(vars['--zws-page'] ?? '');
    return ref ? vars[ref[1]] : vars['--zws-page'];
  });
  assert.equal(curatedIds.length, 11);
  assert.equal(new Set(pages).size, curatedIds.length);
  assert.doesNotMatch(full, /html\[data-zws\]:not\(\[data-zws-mode="dark"\]\)\s*\{[^}]*--zws-page/s);
});

test('catalog reader includes future themes and rejects entries it cannot validate', () => {
  const future = `export const SKINS = [\n { mode: "dark", ref: 19, id: "future-19", hero: "/art/example.webp" }\n];`;
  assert.equal(readThemeCatalog(future)[0].id, 'future-19');
  assert.throws(() => readThemeCatalog('export const SKINS = [makeTheme()]'), /must be literal/);
});

test('normal production builds validate every current and future theme before compiling', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.match(pkg.scripts.prebuild, /npm run test:themes/);
  assert.match(pkg.scripts['test:themes'], /theme-skins\.test\.mjs/);
});

test('the birth flow uses one themed paper surface instead of nested cards', () => {
  const journey = readFileSync('src/journey-navigation.css', 'utf8');
  const themed = readFileSync('src/theme-skins-full.css', 'utf8');
  assert.match(journey, /\.zw-report-edit\s*\{[^}]*background:transparent/s);
  assert.doesNotMatch(themed, /#birth-form,\s*\.zw-report-edit/);
  assert.match(themed, /#birth-form :is\(\s*#customer-record,[\s\S]*?background:\s*transparent/s);
  assert.doesNotMatch(themed, /body #birth-form #customer-record\s*\{[^}]*background:\s*var\(--zws-surface/s);
  assert.match(themed, /--zws-surface:\s*color-mix\(in srgb, var\(--zws-page\) 94%, #fff 6%\)/);
  assert.match(themed, /html\[data-zws\] body \.zw-report-edit/);
  assert.match(themed, /body #birth-form :is\([\s\S]*?\.zhaowu-time-calibration-note[\s\S]*?background:\s*transparent/s);
});

test("all selectable skins share the Song editorial shell without overwriting the individual paintings", () => {
  const home = readFileSync("src/components/painted-home.tsx", "utf8");
  const homeCss = readFileSync("src/painted-home.css", "utf8");
  const skinCss = readFileSync("src/theme-skins-full.css", "utf8");
  const manager = readFileSync("src/components/owner-theme-skins-manager.tsx", "utf8");
  assert.ok(ids.length >= 32);
  assert.match(home, /return skin \? 'scroll' : 'koi'/);
  assert.match(home, /const art = skin\?\.hero/);
  assert.match(homeCss, /SONG GALLERY EDITION/);
  assert.match(homeCss, /\.ph-hero-art/);
  assert.match(homeCss, /\.ph-actions/);
  assert.match(skinCss, /SONG GALLERY EDITION/);
  assert.match(skinCss, /--zws-card-orn: none/);
  assert.match(skinCss, /html\[data-zws\]\[data-zws-mode="dark"\]/);
  assert.match(manager, /data-owner-theme-card=\{skin\.id\}/);
  assert.match(manager, /src=\{skin\.hero\}/);
});

test("owner theme manager groups manual themes and keeps solar and Sydney seasons still", () => {
  const registry = readFileSync("src/lib/theme-skins.ts", "utf8");
  const manager = readFileSync("src/components/owner-theme-skins-manager.tsx", "utf8");
  const home = readFileSync("src/home-mobile-v2.css", "utf8");
  const familyBlock = registry.match(/MANUAL_THEME_FAMILIES:[\s\S]*?= \[([\s\S]*?)\];/)?.[1] ?? "";
  const families = [...familyBlock.matchAll(/id: "([a-z]+)"/g)].map((match) => match[1]);
  const grouped = [...familyBlock.matchAll(/"([a-z][a-z0-9-]+)"/g)].map((match) => match[1]).filter((id) => !families.includes(id) && id !== "zh" && id !== "hans" && id !== "en");
  const manual = ids.filter((skin) => !skin.id.startsWith("solar-") && !["sydney-jacaranda", "southern-summer", "southern-autumn", "southern-winter"].includes(skin.id)).map((skin) => skin.id);
  assert.equal(families.length, 6);
  assert.deepEqual(grouped.slice().sort(), manual.slice().sort());
  assert.equal(new Set(grouped).size, grouped.length);
  assert.match(manager, /MANUAL_THEME_FAMILIES/);
  assert.match(manager, /data-theme-family=\{family\.id\}/);
  assert.match(manager, /data-theme-family-rest=\{family\.id\}/);
  assert.match(manager, /data-theme-static="solar"/);
  assert.match(manager, /data-theme-static="southern"/);
  assert.match(home, /animation: none !important/);
  assert.match(home, /data-zws\^="solar-"/);
  assert.doesNotMatch(readFileSync("src/theme-skins-full.css", "utf8"), /@keyframes/);
});

test("all published skins keep the footer owner login transparent", () => {
  const shell = readFileSync("src/components/site-shell.tsx", "utf8");
  const painted = readFileSync("src/painted-home.css", "utf8");
  const designSystem = readFileSync("src/zhaowu-design-system.css", "utf8");
  const ownerLogin = shell.match(/<Link\b[^>]*\bdata-owner-login-entry\b[^>]*>/)?.[0] ?? "";
  assert.match(ownerLogin, /\bto="\/login"/);
  assert.match(ownerLogin, /\bclassName="zhaowu-home-login-inline"/);
  assert.match(shell, /data-footer-status-strip/);
  for (const skinSheet of [css, full]) {
    assert.match(skinSheet, /\.zhaowu-header-owner-login:not\(\.zhaowu-home-login-inline\)/);
  }
  assert.match(designSystem, /#root \.zhaowu-home-login-inline\s*\{[^}]*\bbackground:\s*transparent\s*(?:!important\s*)?;/);
  assert.doesNotMatch(painted, /#root:has\(\.zw-painted-home\) \.zhaowu-home-login-inline/);
  assert.ok(ids.every(({ id }) => full.includes(`html[data-zws="${id}"]`)));
});
