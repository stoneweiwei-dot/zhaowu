import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LANGUAGES, LANGUAGE_PREFIXES, languagePath, parseLanguagePath, createLanguageRewrite } from '../src/lib/language-routing.js';
import { readRouteMeta, buildRouteHtml, clientRouteMeta, escapeHtmlAttribute } from './build-route-html.mjs';
import { renderSitemap, SITEMAP_REDIRECT_ALIASES } from './build-sitemap.mjs';
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const meta = readRouteMeta();
const directory = path => path.endsWith('/') ? path : path + '/';

test('exact language prefixes only; ordinary and illegal paths are not stripped', () => {
  for (const language of LANGUAGES) {
    const path = languagePath('/about', language);
    assert.deepEqual(parseLanguagePath(path), { language, rest: '/about' });
    assert.deepEqual(parseLanguagePath(languagePath('/', language)), { language, rest: '/' });
  }
  for (const path of ['/ziwei', '/qizheng', '/xx/about', '/zh-hant/about', '/english/about', '/EN/about']) {
    assert.deepEqual(parseLanguagePath(path), { language: 'zh-Hant', rest: path });
  }
});
test('router rewrite covers links and navigation, without double prefixes or query/hash loss', () => {
  for (const language of LANGUAGES) {
    const rewrite = createLanguageRewrite(() => language);
    const url = new URL('https://example.test/knowledge/true-solar-time?x=a%20b&x=2#formula');
    assert.equal(rewrite.output({ url }).pathname, languagePath('/knowledge/true-solar-time', language));
    assert.equal(rewrite.output({ url }).pathname, languagePath('/knowledge/true-solar-time', language));
    assert.equal(url.search, '?x=a%20b&x=2'); assert.equal(url.hash, '#formula');
    assert.equal(rewrite.input({ url }).pathname, '/knowledge/true-solar-time');
    assert.equal(url.search, '?x=a%20b&x=2'); assert.equal(url.hash, '#formula');
  }
});
test('every static document contains exact localized SEO, reciprocal 11 alternates and a body', () => {
  const dir = mkdtempSync(join(tmpdir(), 'zhaowu-seo-'));
  try {
    writeFileSync(join(dir, 'index.html'), read('index.html'));
    const written = buildRouteHtml(dir);
    const retired = new Set(['/daily-colors', '/sky-events']);
    assert.equal(written.length, Object.keys({ ...meta.routes, ...clientRouteMeta }).filter(p => !retired.has(p)).length * LANGUAGES.length);
    for (const [path, entries] of Object.entries(clientRouteMeta)) {
      const html = readFileSync(join(dir, path, 'index.html'), 'utf8');
      assert.ok(html.includes('<title>' + entries['zh-Hant'].title + '</title>'), path);
      assert.equal((html.match(/<h1\b/g) ?? []).length, 1, path);
      assert.equal(html.includes('name="robots" content="noindex,nofollow"'), path !== '/yunyi-shenxiang', path);
    }
    const gallery = readFileSync(join(dir, "yunyi-shenxiang/index.html"), "utf8");
    assert.ok(gallery.includes("趙公明借剪入戰"));
    assert.ok(gallery.includes("/articles/yunyi-shenxiang/35.webp"));
    // Static documents remain on disk ahead of the host fallback rewrites.
    assert.ok(written.includes("/en/about"));
    assert.ok(written.includes("/ja/knowledge/true-solar-time"));
    const editorial = JSON.parse(read("src/lib/route-static-summaries.json"));
    const summaries = ['/sample-report', '/mythic-atlas', '/guaili-luanshen', '/knowledge/nine-heavens-lamps'];
    for (const path of Object.keys(meta.routes)) for (const language of LANGUAGES) {
      const publicPath = languagePath(path, language);
      const file = join(dir, publicPath, 'index.html');
      if (retired.has(path)) {
        assert.equal(existsSync(file), false, publicPath);
        assert.ok(!written.includes(publicPath));
        continue;
      }
      const html = readFileSync(file, 'utf8');
      if (path === '/') {
        for (const [slug, id] of [['/daily-colors', 'daily-almanac'], ['/sky-events', 'sky-events']]) {
          assert.ok(html.includes(`<section id="${id}">`));
          assert.ok(html.includes(escapeHtmlAttribute(meta.routes[slug][language].description)));
        }
        assert.doesNotMatch(html, /href="[^"]*\/(daily-colors|sky-events)\/?"/);
      }
      assert.ok(html.includes(`<html lang="${language}">`), publicPath);
      assert.ok(html.includes(`rel="canonical" href="${meta.origin}${directory(publicPath)}"`), publicPath);
      const alternates = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)];
      assert.equal(alternates.length, 11, publicPath);
      assert.equal(new Set(alternates.map(a => a[1])).size, 11);
      for (const other of LANGUAGES) assert.equal(alternates.find(a => a[1] === other)?.[2], `${meta.origin}${directory(languagePath(path, other))}`);
      assert.equal(alternates.find(a => a[1] === 'x-default')[2], `${meta.origin}${directory(path)}`);
      assert.ok(html.includes(`<title>${meta.routes[path][language].title.replaceAll('&', '&amp;')}</title>`));
      assert.ok(html.includes(meta.routes[path][language].description.replaceAll('&', '&amp;')));
      if (summaries.includes(path)) {
        const body = html.match(/<main class="zw-static-shell"[\s\S]*?<\/main>/)[0];
        assert.match(body, /<h1>[^<]+<\/h1>/);
        assert.match(body, /<p data-static-lead>[^<]+<\/p>/);
        const summary = body.match(/<section data-static-summary>([\s\S]*?)<\/section>/)[1];
        assert.equal((summary.match(/<p>/g) ?? []).length, 2);
        assert.deepEqual(
          [...summary.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(match => match[1]),
          editorial[path][language].map(escapeHtmlAttribute), publicPath,
        );

      }
    }
    assert.ok(!written.some(p => p.startsWith('/xx/') || p.startsWith('/zh-hant/')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('sitemap method B covers all public URLs with reciprocal alternates and stays reproducible', () => {
  const xml = read('public/sitemap.xml');
  assert.ok(xml.includes('<loc>https://zhao-wu.com/hepan/</loc>'));
  assert.equal(renderSitemap(meta, xml), xml);
  assert.match(xml, /xmlns:xhtml="http:\/\/www.w3.org\/1999\/xhtml"/);
  const blocks = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)];
  const canonicalPaths = Object.keys(meta.routes).filter(path => !SITEMAP_REDIRECT_ALIASES.has(path));
  assert.equal(blocks.length, canonicalPaths.length * 10);
  const urls = blocks.map(b => b[1].match(/<loc>([^<]+)<\/loc>/)[1]);
  assert.ok(urls.includes(meta.origin + '/'));
  assert.ok(urls.includes(meta.origin + '/serial/'));
  assert.ok(urls.includes(meta.origin + '/serial/vol1/'));
  for (const alias of SITEMAP_REDIRECT_ALIASES) {
    for (const language of LANGUAGES) assert.ok(!urls.includes(`${meta.origin}${directory(languagePath(alias, language))}`), `301 alias must not be in sitemap: ${alias} (${language})`);
  }
  assert.ok(urls.every(url => url.endsWith('/')));
  assert.equal(new Set(urls).size, urls.length);
  for (const [i, block] of blocks.entries()) {
    const path = parseLanguagePath(new URL(urls[i]).pathname).rest;
    assert.equal((block[1].match(/hreflang=/g) ?? []).length, 11);
    for (const language of LANGUAGES) assert.ok(block[1].includes(`hreflang="${language}" href="${meta.origin}${directory(languagePath(path, language))}"`));
  }
});
test('only language rewrites added; unknown prefixes retain a real host 404', () => {
  const config = JSON.parse(read('vercel.json'));
  const localized = config.rewrites.filter(r => Object.values(LANGUAGE_PREFIXES).some(prefix => prefix && r.source.startsWith(prefix + '/')));
  assert.equal(localized.length, 18);
  for (const rule of localized) {
    const prefix = rule.source.split("/")[1];
    assert.equal(rule.destination, `/${prefix}/index.html`);
    assert.ok(!rule.destination.includes("?") && !rule.destination.includes("#"));
  }
  for (const language of LANGUAGES.slice(1)) {
    const prefix = LANGUAGE_PREFIXES[language];
    assert.ok(localized.some(r => r.source === `${prefix}/:path*` && r.destination === `${prefix}/index.html`));
  }
  assert.ok(!config.rewrites.some(r => /xx|zh-hant/.test(r.source)));
  assert.ok(!config.rewrites.some(r => r.source === '/:path*'));
  assert.ok(!config.redirects.some(r => r.has?.some(h => h.key?.toLowerCase() === 'accept-language')));
});

test('gallery directories resolve through static Pages routing', () => {
  assert.doesNotMatch(read('public/_redirects'), /^\/(?:mythic-atlas|yunyi-shenxiang)(?:\/\*?)?\s+\/\s+200\s*$/m);
});

test('7B aliases have one permanent localized destination and zero sitemap references', () => {
  const rules = read('public/_redirects').split(/\r?\n/).map(row => row.trim().split(/\s+/));
  const xml = read('public/sitemap.xml');
  assert.doesNotMatch(xml, /\/(daily-colors|sky-events)\/?[<"]/);
  for (const [route, id] of [['/daily-colors', 'daily-almanac'], ['/sky-events', 'sky-events'], ['/color', 'daily-almanac']]) {
    for (const language of route === '/color' ? ['zh-Hant'] : LANGUAGES) {
      for (const slash of ['', '/']) {
        const from = languagePath(route, language) + slash;
        const to = directory(languagePath('/', language)) + '#' + id;
        assert.deepEqual(rules.filter(row => row[0] === from), [[from, to, '301']]);
      }
    }
  }
});
