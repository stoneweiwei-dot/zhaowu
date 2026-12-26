/** Method B: every localized URL has the same reciprocal alternate set. */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { HOME_TOPICS, LANGUAGES, seoPath, languagePath, languageAlternates } from '../src/lib/language-routing.js';
/** Paths whose public URLs 301-redirect to canonical targets and must not appear in sitemap.xml. */
// Legacy /serial and /serial/vol1 301 to novel.zhao-wu.com (functions/_middleware.js), so they stay out of the sitemap.
export const SITEMAP_REDIRECT_ALIASES = new Set([...HOME_TOPICS.map(topic => topic.route), '/serial', '/serial/vol1']);
export function renderSitemap(meta, previous = '', today = new Date().toISOString().slice(0, 10)) {
  const dates = new Map([...previous.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map(([, url, date]) => [seoPath(new URL(url).pathname), date]));
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + Object.keys(meta.routes).filter(path => !SITEMAP_REDIRECT_ALIASES.has(path)).flatMap(path => LANGUAGES.map(language => {
    const loc = seoPath(languagePath(path, language));
    const alternates = languageAlternates(path, meta.origin).map(a => `    <xhtml:link rel="alternate" hreflang="${a.language}" href="${a.href}"/>`).join('\n');
    const lastmod = `<lastmod>${dates.get(loc) ?? today}</lastmod>`;
    return `  <url><loc>${meta.origin}${loc}</loc>${lastmod}\n${alternates}\n  </url>`;
  })).join('\n') + '\n</urlset>\n';
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const target = new URL('../public/sitemap.xml', import.meta.url);
  writeFileSync(target, renderSitemap(JSON.parse(readFileSync(new URL('../src/lib/route-meta.json', import.meta.url), 'utf8')), readFileSync(target, 'utf8')));
}
