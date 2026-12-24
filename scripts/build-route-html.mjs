/** Build crawlable documents for every public route × ten URL languages.
 * Public static files take precedence over Vercel's restricted language rewrites.
 * Existing rich Chinese/English content is reused; other article bodies retain
 * their runtime fallback, with localized editorial summaries in the document.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

import { canonicalRoute, HOME_TOPICS, LANGUAGES, parseLanguagePath, seoPath, languagePath, languageAlternates, ogLocaleFor } from "../src/lib/language-routing.js";

import { KNOWLEDGE_ARTICLES, knowledgeReading, READING_LABELS, readingLinks, skyEventAnchor } from "../src/lib/content-reading.ts";
import { getFeaturedSkyEvent, getArchivedSkyEvents } from "../src/lib/sky-events.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const META_PATH = join(ROOT, "src/lib/route-meta.json");
// These routes stay out of the sitemap but need their own initial HTML for direct visits.
export const clientRouteMeta = JSON.parse(readFileSync(join(ROOT, "src/lib/client-route-meta.json"), "utf8"));

const AMP = "\u0026"; // &

export function readRouteMeta() {
  return JSON.parse(readFileSync(META_PATH, "utf8"));
}

export function escapeHtmlAttribute(value) {
  return String(value)
    .replace(/&/g, AMP + "amp;")
    .replace(/</g, AMP + "lt;")
    .replace(/>/g, AMP + "gt;")
    .replace(/"/g, AMP + "quot;");
}

function replaceMetaTag(html, pattern, value) {
  const escaped = escapeHtmlAttribute(value);
  return html.replace(pattern, (_match, before, after) => before + escaped + after);
}

/**
 * Injects route-specific metadata into the built SPA shell HTML.
 * Removes the homepage-only JSON-LD block so structured data is not
 * duplicated across every public URL.
 */
export function injectRouteMeta(html, entry, routePath, origin, language = "zh-Hant") {
  const url = `${origin}${seoPath(routePath)}`;
  let out = html.replace(/(<html[^>]* lang=")[^"]*(")/, `$1${language}$2`);
  out = out.replace(/<link[^>]*hreflang=[^>]*>\s*/g, "");
  const alternates = languageAlternates(routePath, origin).map(({ language, href }) =>
    `<link rel="alternate" hreflang="${language}" href="${escapeHtmlAttribute(href)}" />`).join("\n  ");
  const serialMeta = parseLanguagePath(routePath).rest === "/serial/vol1"
    ? `\n  <meta name="author" content="${esc(SERIAL_COPYRIGHT.author)}" data-route-meta="serial" />\n  <meta name="copyright" content="${esc(SERIAL_COPYRIGHT.copyrightMeta)}" data-route-meta="serial" />`
    : "";
  out = out.replace("</head>", `${alternates}${serialMeta}\n</head>`);

  out = out.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeHtmlAttribute(entry.title)}</title>`);
  out = replaceMetaTag(out, /(<meta name="description" content=")[^"]*(")/, entry.description);
  out = replaceMetaTag(out, /(<meta property="og:title" content=")[^"]*(")/, entry.title);
  out = replaceMetaTag(out, /(<meta property="og:description" content=")[^"]*(")/, entry.description);
  out = replaceMetaTag(out, /(<meta property="og:locale" content=")[^"]*(")/, ogLocaleFor(language));
  out = replaceMetaTag(out, /(<meta property="og:url" content=")[^"]*(")/, url);
  out = replaceMetaTag(out, /(<meta name="twitter:title" content=")[^"]*(")/, entry.title);
  out = replaceMetaTag(out, /(<meta name="twitter:description" content=")[^"]*(")/, entry.description);
  out = out.replace(/(<link rel="canonical" href=")[^"]*(")/, (_match, before, after) => before + escapeHtmlAttribute(url) + after);
  if (routePath !== "/" || language !== "zh-Hant") out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/, "");
  return out;
}

const TRUE_SOLAR_CONTENT_PATH = join(ROOT, "src/lib/true-solar-time-content.json");

function esc(value) {
  return escapeHtmlAttribute(value);
}

function signed(n) {
  return `${n > 0 ? "+" : n < 0 ? "\u2212" : "\u00b1"}${Math.abs(n)}`;
}

function utcLabel(offset) {
  return `UTC${offset >= 0 ? "+" : "\u2212"}${Math.abs(offset)}`;
}

/** Static zh-Hant body + JSON-LD for /knowledge/true-solar-time, from the shared content JSON. */
export function renderTrueSolarStatic(origin, language = "zh-Hant") {
  const c = JSON.parse(readFileSync(TRUE_SOLAR_CONTENT_PATH, "utf8"));
  const t = c.locales[language];
  const pairs = (items) => `<ul>${items.map(([n, x]) => `<li><strong>${esc(n)}</strong>\uff1a${esc(x)}</li>`).join("")}</ul>`;
  const rows = c.examples
    .map(
      (r) =>
        `<tr><th scope="row">${esc(r.place[language])}</th><td>${esc(r.civilStamp)}</td><td>${utcLabel(r.utcOffset)}</td><td>${signed(r.longitudeMinutes)}</td><td>${signed(r.eotMinutes)}</td><td>${signed(r.shiftMinutes)}</td><td>${esc(r.trueSolarStamp)}</td></tr>`,
    )
    .join("");
  const copy = SHELL_COPY[language];
  const main = [
    '<main class="zw-static-shell" lang="zh-Hant">',
    `<nav aria-label="breadcrumb"><a href="/">${esc(copy.home)}</a> › <a href="/knowledge">${esc(copy.knowledge)}</a></nav>`,
    `<h1>${esc(t.h1)}</h1>`,
    `<p>${esc(t.lead)}</p>`,
    `<p>${esc(t.basis)}</p>`,
    `<h2>${esc(t.what.h)}</h2>`,
    `<p>${esc(t.what.p)}</p>`,
    pairs(t.what.items),
    `<p>${esc(t.what.after)}</p>`,
    `<h2>${esc(t.formula.h)}</h2>`,
    `<pre>${t.formula.lines.map(esc).join("\n")}</pre>`,
    ...t.formula.notes.map((n) => `<p>${esc(n)}</p>`),
    `<h2>${esc(t.table.h)}</h2>`,
    `<p>${esc(t.table.intro)}</p>`,
    `<div style="overflow-x:auto"><table><thead><tr>${t.table.cols.map((x) => `<th scope="col">${esc(x)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`,
    ...t.table.notes.map((n) => `<p>${esc(n)}</p>`),
    `<h2>${esc(t.effects.h)}</h2>`,
    pairs(t.effects.items),
    `<h2>${esc(t.south.h)}</h2>`,
    ...t.south.p.map((n) => `<p>${esc(n)}</p>`),
    `<h2>${esc(t.limits.h)}</h2>`,
    pairs(t.limits.items),
    `<h2>${esc(t.faq.h)}</h2>`,
    ...t.faq.items.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`),
    `<p><a href="/#birth-form">${esc(t.cta.label)}</a> \u00b7 <a href="/knowledge">${esc(t.cta.back)}</a></p>`,
    renderKnowledgeReading(c.path, language, readRouteMeta().routes),
    "</main>",
  ].join("\n");

  const url = `${origin}${seoPath(languagePath(c.path, language))}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: t.h1,
        description: t.lead,
        inLanguage: language,
        datePublished: c.datePublished,
        dateModified: c.dateModified,
        mainEntityOfPage: url,
        author: { "@type": "Organization", name: "\u662d\u68a7", url: `${origin}/` },
        publisher: { "@type": "Organization", name: "\u662d\u68a7", url: `${origin}/` },
      },
      {
        "@type": "FAQPage",
        mainEntity: t.faq.items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "\u662d\u68a7", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: "\u77e5\u8b58\u5eab", item: `${origin}/knowledge/` },
          { "@type": "ListItem", position: 3, name: t.h1, item: url },
        ],
      },
    ],
  };
  return { main: localizeStaticLinks(main.replace('lang="zh-Hant"', `lang="${language}"`), language), jsonLd };
}

// 圖鑑正文與前端共用內容，讓搜尋引擎取得同一篇文章。
export function renderKaimingStatic(origin) {
  const c = JSON.parse(readFileSync(join(ROOT, "src/lib/kaiming-content.json"), "utf8"));
  const t = c.locales["zh-Hant"];
  const url = `${origin}${seoPath(c.path)}`;
  const main = `<main class="zw-static-shell" lang="zh-Hant"><h1>${esc(t.title)}</h1><p>${esc(t.lead)}</p><figure><img src="/mythic-atlas/web/kaiming-beast-stone-original.webp" alt="開明獸虎身九首皆人面，面向東方立於崑崙晨光之間" width="941" height="1672"><figcaption>取意《山海經》的昭梧原創圖像。 · STONE 原創</figcaption></figure>${t.sections.map(([h, p]) => `<section><h2>${esc(h)}</h2><p>${esc(p)}</p></section>`).join("")}<section><h2>古籍出處</h2><p>《山海經·海內西經》記載：「開明獸身大類虎而九首，皆人面，東嚮立崑崙上。」本頁守界與觀心象徵屬昭梧原創詮釋。</p><a href="https://ctext.org/shan-hai-jing/hai-nei-xi-jing">Chinese Text Project · 海內西經</a></section><nav><a href="/mythic-atlas">${esc(t.atlas)}</a> · <a href="/knowledge/five-elements-tone-qi">${esc(t.related)}</a> · <a href="/#birth-form">${esc(t.chart)}</a></nav></main>`;
  return { main, jsonLd: { "@context": "https://schema.org", "@type": "Article", headline: t.title, description: t.lead, inLanguage: "zh-Hant", mainEntityOfPage: url, author: { "@type": "Organization", name: "昭梧", url: `${origin}/` } } };
}

const REPORT_PRICES = JSON.parse(readFileSync(join(ROOT, "src/lib/public-report-prices.json"), "utf8"));
const SERIAL_COPYRIGHT = JSON.parse(readFileSync(join(ROOT, "src/lib/serial-copyright.json"), "utf8"));
// Consume the same standalone editorial module as the interactive updates page.
const changelogSource = readFileSync(join(ROOT, "src/lib/public-changelog.ts"), "utf8");
const { outputText: changelogJavaScript } = ts.transpileModule(changelogSource, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
});
const { SORTED_PUBLIC_CHANGELOG } = await import(`data:text/javascript;base64,${Buffer.from(changelogJavaScript).toString("base64")}`);
const RECENT_PUBLIC_CHANGES = SORTED_PUBLIC_CHANGELOG.slice(0, 3);

function renderPricingStatic(origin, language) {
  const entry = readRouteMeta().routes["/pricing"][language];
  const labels = {
    "zh-Hant": ["排盤系統", "完整版（澳幣）", "六系統套裝", "公開命書示例"],
    "zh-Hans": ["排盘系统", "完整版（澳元）", "六系统套装", "公开命书示例"],
    en: ["Chart system", "Full report (AUD)", "Six-system bundle", "Sample report"],
  }[language];
  const rows = REPORT_PRICES.systems.map(({ path, name, amount }) =>
    `<tr><th scope="row"><a href="${esc(path)}">${esc(name[language])}</a></th><td>${esc(amount)}</td></tr>`).join("");
  const main = `<main class="zw-static-shell" lang="${language}"><h1>${esc(entry.title)}</h1><p>${esc(entry.description)}</p><table><thead><tr><th scope="col">${esc(labels[0])}</th><th scope="col">${esc(labels[1])}</th></tr></thead><tbody>${rows}</tbody></table><p>${esc(labels[2])}: ${esc(REPORT_PRICES.bundle)}</p><p><a href="/sample-report">${esc(labels[3])}</a></p></main>`;
  return { main: localizeStaticLinks(main, language), jsonLd: buildRouteJsonLd(origin, "/pricing", entry, language) };
}

function renderUpdatesStatic(origin, language) {
  const entry = readRouteMeta().routes["/updates"][language];
  const key = { "zh-Hant": "zhHant", "zh-Hans": "zhHans", en: "en" }[language];
  const changes = RECENT_PUBLIC_CHANGES.map(({ date, [key]: item }) =>
    `<li><time datetime="${esc(date)}">${esc(date)}</time><h2>${esc(item.title)}</h2><p>${esc(item.summary)}</p></li>`).join("");
  const rssLabel = language === "en" ? "Subscribe via RSS" : language === "zh-Hans" ? "订阅 RSS" : "訂閱 RSS";
  const main = `<main class="zw-static-shell" lang="${language}"><h1>${esc(entry.title)}</h1><p>${esc(entry.description)}</p><p><a href="/feed.xml">${rssLabel}</a></p><ol>${changes}</ol></main>`;
  return { main, jsonLd: buildRouteJsonLd(origin, "/updates", entry, language) };
}

function renderSerialIndexStatic(origin, language) {
  const entry = readRouteMeta().routes["/serial"][language] ?? readRouteMeta().routes["/serial"].en;
  const vol1Entry = readRouteMeta().routes["/serial/vol1"][language] ?? readRouteMeta().routes["/serial/vol1"].en;
  const url = `${origin}${seoPath(languagePath("/serial", language))}`;
  const vol1Url = `${origin}${seoPath(languagePath("/serial/vol1", language))}`;
  const copy = SHELL_COPY[language] ?? SHELL_COPY.en;
  const rssLabel = language === "en" ? "Subscribe via RSS" : language === "zh-Hans" ? "订阅 RSS" : "訂閱 RSS";
  const main = [
    `<main class="zw-static-shell" lang="${language}">`,
    `<nav aria-label="${esc(copy.home)}"><a href="/">${esc(copy.home)}</a> · <a href="/knowledge">${esc(copy.knowledge)}</a></nav>`,
    `<h1>${esc(entry.title)}</h1>`,
    `<p data-static-lead>${esc(entry.description)}</p>`,
    `<p data-royal-road-fictions style="overflow-wrap:anywhere">${language === "en" ? "Also serialized on Royal Road (author ZhaowuS):" : "本作亦在 Royal Road 連載（作者 ZhaowuS）："} <a href="https://www.royalroad.com/profile/1155232/fictions" target="_blank" rel="noopener noreferrer">https://www.royalroad.com/profile/1155232/fictions</a></p>`,
    `<section><h2><a href="/serial/vol1">${esc(vol1Entry.title)}</a></h2><p>${esc(vol1Entry.description)}</p></section>`,
    `<p data-royal-road-notice>English edition on Royal Road by ZhaowuS (official) — <a href="https://www.royalroad.com/profile/1155232" target="_blank" rel="noopener noreferrer">https://www.royalroad.com/profile/1155232</a></p>`,
    `<p><a href="/feed.xml" data-rss-link>${rssLabel}</a></p>`,
    `</main>`,
  ].join("\n");
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: entry.title,
        description: entry.description,
        inLanguage: language,
        url,
        mainEntityOfPage: url,
        publisher: { "@type": "Organization", name: SERIAL_COPYRIGHT.copyrightHolder, url: `${origin}/` },
      },
      {
        "@type": "Book",
        name: vol1Entry.title,
        description: vol1Entry.description,
        inLanguage: language,
        url: vol1Url,
        author: { "@type": "Person", name: SERIAL_COPYRIGHT.author },
      },
    ],
  };
  return { main: localizeStaticLinks(main, language).replace(`href="${languagePath("/feed.xml", language)}"`, 'href="/feed.xml"'), jsonLd };
}

function renderSerialStatic(origin, language) {
  const entry = readRouteMeta().routes["/serial/vol1"][language] ?? readRouteMeta().routes["/serial/vol1"].en;
  const url = `${origin}${seoPath(languagePath("/serial/vol1", language))}`;
  const copy = SHELL_COPY[language] ?? SHELL_COPY.en;
  const notice = SERIAL_COPYRIGHT.serial[language] ?? SERIAL_COPYRIGHT.serial.en;
  const siteCopyright = SERIAL_COPYRIGHT.siteFooter[language] ?? SERIAL_COPYRIGHT.siteFooter.en;
  const rssLabel = language === "en" ? "Subscribe via RSS" : language === "zh-Hans" ? "订阅 RSS" : "訂閱 RSS";
  const indexLabel = language === "en" ? "Serial index" : language === "zh-Hans" ? "连载目录" : "連載目錄";
  const main = [
    `<main class="zw-static-shell" lang="${language}">`,
    `<nav aria-label="${esc(copy.home)}"><a href="/">${esc(copy.home)}</a> · <a href="/serial">${indexLabel}</a> · <a href="/knowledge">${esc(copy.knowledge)}</a></nav>`,
    `<h1>${esc(entry.title)}</h1>`,
    `<p>昭梧 · S 原創</p>`,
    `<p data-static-lead>${esc(entry.description)}</p>`,
    `<p data-royal-road-fictions style="overflow-wrap:anywhere">${language === "en" ? "Also serialized on Royal Road (author ZhaowuS):" : "本作亦在 Royal Road 連載（作者 ZhaowuS）："} <a href="https://www.royalroad.com/profile/1155232/fictions" target="_blank" rel="noopener noreferrer">https://www.royalroad.com/profile/1155232/fictions</a></p>`,
    `<p data-novel-vol1-copyright>${esc(notice)}</p>`,
    `<p data-royal-road-notice>English edition on Royal Road by ZhaowuS (official) — <a href="https://www.royalroad.com/profile/1155232" target="_blank" rel="noopener noreferrer">https://www.royalroad.com/profile/1155232</a></p>`,
    `<p><a href="/feed.xml" data-rss-link>${rssLabel}</a></p>`,
    `<footer><p data-serial-footer-copyright>${esc(notice)}</p><p data-site-copyright>${esc(siteCopyright)}</p></footer>`,
    `<p>${esc(copy.fallback)}</p>`,
    `<p><a href="/?zw_entry=chart#birth-form">${esc(copy.chart)}</a></p>`,
    `</main>`,
  ].join("\n");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": ["Book", "CreativeWork"],
    name: entry.title,
    description: entry.description,
    inLanguage: language,
    url,
    mainEntityOfPage: url,
    author: {
      "@type": "Person",
      name: SERIAL_COPYRIGHT.author,
      alternateName: "S (ZHAOWU)",
    },
    copyrightHolder: {
      "@type": "Organization",
      name: SERIAL_COPYRIGHT.copyrightHolder,
      url: `${origin}/`,
    },
    copyrightYear: SERIAL_COPYRIGHT.copyrightYear,
    copyrightNotice: notice,
    hasPart: [
      { "@type": "Chapter", position: 1, name: language === "en" ? "Chapter 1" : "第一章", url: `${url}#ch-1`, isAccessibleForFree: true },
      { "@type": "Chapter", position: 2, name: language === "en" ? "Chapter 2" : "第二章", url: `${url}#ch-2`, isAccessibleForFree: true },
      { "@type": "Chapter", position: 3, name: language === "en" ? "Chapter 3" : "第三章", url: `${url}#ch-3`, isAccessibleForFree: true },
      { "@type": "Chapter", position: 4, name: language === "en" ? "Chapter 4" : "第四章", url: `${url}#ch-4`, isAccessibleForFree: false },
    ],
  };
  return { main: localizeStaticLinks(main, language).replace(`href="${languagePath("/feed.xml", language)}"`, 'href="/feed.xml"'), jsonLd };
}

function chapterStatic(slug) {
  return (origin, language) => {
    const en = language === "en";
    const raw = readFileSync(join(ROOT, `src/content/serial-vol1/${slug}${en ? "-en" : ""}.md`), "utf8").trim();
    const paras = raw.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
    const title = paras[0] ?? slug;
    const body = paras.slice(1).map((s) => `<p>${esc(s)}</p>`).join("\n");
    const url = `${origin}${seoPath(languagePath(`/serial/vol1/${slug}`, language))}`;
    const main = `<main class="zw-static-shell" lang="${language}"><nav><a href="/serial/vol1">${en ? "Volume 1 chapters" : "卷一章節目錄"}</a></nav><article><h1>${esc(title)}</h1>${body}</article></main>`;
    return { main: localizeStaticLinks(main, language), jsonLd: { "@context": "https://schema.org", "@type": "Chapter", name: title, inLanguage: en ? "en" : "zh-Hant", url, isAccessibleForFree: true, isPartOf: { "@type": "Book", name: en ? "The Ninefold Empyrean" : "九天破妄記" } } };
  };
}

function renderTermsStatic(origin, language) {
  const entry = readRouteMeta().routes["/terms"][language] ?? readRouteMeta().routes["/terms"].en;
  const refund = {
    "zh-Hant": ["付款、交付與退款", "付費報告以澳幣（AUD）標價，由 Stripe 處理付款，不自動續費、非訂閱制。報告為數位內容，付款成功後即時開通。若你已付款但因技術故障而無法取得報告，請聯絡我們，我們會還原權限或退款。本條款不排除你依《澳洲消費者法》或所在地強制性消費者法律享有的任何權利，包括服務未達合理品質、不符合描述或出現重大問題時的救濟。"],
    "zh-Hans": ["付款、交付与退款", "付费报告以澳元（AUD）标价，由 Stripe 处理付款，不自动续费、非订阅制。报告为数字内容，付款成功后即时开通。若你已付款但因技术故障而无法取得报告，请联系我们，我们会还原权限或退款。本条款不排除你依《澳洲消费者法》或所在地强制性消费者法律享有的任何权利，包括服务未达合理品质、不符合描述或出现重大问题时的救济。"],
    en: ["Payment, delivery and refunds", "Paid reports are priced in AUD and processed by Stripe, with no auto-renewal and no subscription. Reports are digital content unlocked immediately after payment. If you paid but cannot receive your report because of a technical fault, contact us and we will restore access or refund you. Nothing in these terms excludes rights under the Australian Consumer Law or mandatory consumer law where you live, including remedies where a service is not of acceptable quality, does not match its description, or has a major problem."],
  }[language] ?? null;
  const section = refund ? `<section id="refund-policy"><h2>${esc(refund[0])}</h2><p>${esc(refund[1])}</p></section>` : "";
  const main = `<main class="zw-static-shell" lang="${language}"><h1>${esc(entry.title)}</h1><p>${esc(entry.description)}</p>${section}</main>`;
  return { main: localizeStaticLinks(main, language), jsonLd: buildRouteJsonLd(origin, "/terms", entry, language) };
}

/** Route path -> renderer returning { main, jsonLd }. Other routes get their localized summary. */
export const STATIC_PAGES = {
  "/pricing": renderPricingStatic,
  "/updates": renderUpdatesStatic,
  "/serial": renderSerialIndexStatic,
  "/serial/vol1": renderSerialStatic,
  "/serial/vol1/ch01": chapterStatic("ch01"),
  "/serial/vol1/ch02": chapterStatic("ch02"),
  "/serial/vol1/ch03": chapterStatic("ch03"),
  "/terms": renderTermsStatic,
  "/yunyi-shenxiang": (_origin, language) => {
    const story = JSON.parse(readFileSync(join(ROOT, "src/lib/yunyi-story.json"), "utf8"));
    const entry = clientRouteMeta["/yunyi-shenxiang"][language];
    return {
      main: `<main class="zw-static-shell" lang="${language}"><h1>${esc(entry.title)}</h1><p>${esc(entry.description)}</p><figure><img src="/articles/yunyi-shenxiang/35.webp" width="360" alt=""><figcaption>${esc(story[language])}</figcaption></figure></main>`,
      jsonLd: null,
    };
  },
  "/knowledge/true-solar-time": renderTrueSolarStatic,
  "/myth/xianhui-chronicle/creatures/kai-ming-beast": renderKaimingStatic,
};

const HOME_NOSCRIPT_COPY = {
  "zh-Hans": {
    title: "请用 Safari／Chrome 打开，并允许 JavaScript",
    help: "此页需要 JavaScript 才能排盘。微信用户请点右上角「⋯」，选「在浏览器打开」。",
    chart: "免费八字排盘",
    languages: '<a href="/" lang="zh-Hant">繁體中文</a> · <a href="/en/" lang="en">English</a>',
    brandHeading: "昭梧｜昭于未见，梧于有归",
    introHtml: '免登录子平八字排盘：依<a href="/zh-hans/knowledge/true-solar-time">真太阳时</a>校正整理五行、大运与流年。<br>南半球只按当地季节理解、不反转四柱（<a href="/zh-hans/knowledge/southern-hemisphere-bazi">南半球说明</a>）。',
    moreSummary: "常见问题与更多页面",
    faqTitle: "常见问题",
    faqs: [
      ["昭梧的八字排盘需要注册登录吗？", "不需要。输入出生年月日、时间与出生地即可排盘并阅读免费的核心解读；进阶内容为单次解锁，不设自动续费。"],
      ["什么是真太阳时？为什么八字要用它校正？", '真太阳时依出生地经度与时区换算当地太阳时间，接近时辰交界时可避免时柱误差；详见<a href="/zh-hans/knowledge/true-solar-time">真太阳时计算说明</a>。'],
    ],
    pagesTitle: "页面",
    pages: [["/zh-hans/about", "认识昭梧"], ["/zh-hans/knowledge", "知识页"], ["/zh-hans/updates", "最新更新"], ["#daily-almanac", "每日色彩"], ["/zh-hans/privacy", "隐私政策"], ["/zh-hans/terms", "服务条款"], ["/zh-hans/copyright", "版权声明"]],
  },
  en: {
    title: "Open in Safari or Chrome and enable JavaScript",
    help: "JavaScript is needed to calculate your birth chart. In WeChat, tap ⋯ in the top right and choose Open in Browser.",
    chart: "Free birth chart",
    languages: '<a href="/" lang="zh-Hant">繁體中文</a> · <a href="/zh-hans/" lang="zh-Hans">简体中文</a>',
    brandHeading: "ZHAOWU · Four Pillars & Guidance",
    introHtml: 'No-login Four Pillars chart calculator with <a href="/en/knowledge/true-solar-time">true solar time</a> correction.<br>Southern Hemisphere dates keep standard pillars without flipping (<a href="/en/knowledge/southern-hemisphere-bazi">guide</a>).',
    moreSummary: "FAQ & site pages",
    faqTitle: "FAQ",
    faqs: [
      ["Do I need an account to generate a birth chart?", "No. Enter your birth date, time and place to read your free core chart interpretation; deeper readings are optional single unlocks with no auto-renewal."],
      ["Why use true solar time correction?", 'True solar time adjusts clock time by birthplace longitude so births near an hour boundary resolve to the right hour pillar (<a href="/en/knowledge/true-solar-time">details</a>).'],
    ],
    pagesTitle: "Pages",
    pages: [["/en/about", "About"], ["/en/knowledge", "Knowledge"], ["/en/updates", "Updates"], ["#daily-almanac", "Daily colours"], ["/en/privacy", "Privacy"], ["/en/terms", "Terms"], ["/en/copyright", "Copyright"]],
  },
};

function renderCompactHomeStatic(language) {
  const notice = HOME_NOSCRIPT_COPY[language];
  const faqs = notice.faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join("");
  const pageLinks = notice.pages.map(([href, label]) => `<li><a href="${esc(href)}">${esc(label)}</a></li>`).join("");
  return `<main class="zw-static-shell" lang="${language}">
    <p class="zw-static-noscript-title">${esc(notice.title)}</p>
    <p class="zw-static-noscript-help">${esc(notice.help)}</p>
    <noscript>
      <a class="zw-static-noscript-cta" href="${esc(languagePath("/?zw_entry=chart#birth-form", language))}">${esc(notice.chart)}</a>
      <p class="zw-static-noscript-langs">${notice.languages}</p>
    </noscript>
    <h1>${esc(notice.brandHeading)}</h1>
    <p class="zw-static-intro">${notice.introHtml}</p>
    <details class="zw-static-more">
      <summary>${esc(notice.moreSummary)}</summary>
      <h2>${esc(notice.faqTitle)}</h2>
      <div class="zw-static-faq">${faqs}</div>
      <h2>${esc(notice.pagesTitle)}</h2>
      <ul>${pageLinks}</ul>
    </details>
  </main>`;
}

/** Replaces the homepage static shell with the route's own body and appends its JSON-LD to <head>. */
export function injectStaticPage(html, routePath, origin, language = "zh-Hant") {
  const render = (["zh-Hant", "zh-Hans", "en"].includes(language) || routePath.startsWith("/serial")) && STATIC_PAGES[routePath];
  const { main, jsonLd } = render ? render(origin, language) : renderRouteSummary(routePath, language, origin);
  const shellPattern = /<main class="zw-static-shell"[\s\S]*?<\/main>/;
  if (!shellPattern.test(html)) throw new Error(`static shell not found in built index.html for ${routePath}`);
  const ld = jsonLd ? `<script type="application/ld+json"${routePath === "/serial/vol1" ? ' data-serial-jsonld="true"' : ""}>${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>\n  ` : "";
  const body = routePath === "/" && HOME_NOSCRIPT_COPY[language]
    ? renderCompactHomeStatic(language)
    : main;
  return html.replace(shellPattern, () => body).replace("</head>", () => `${ld}</head>`);
}

const SUMMARIES = JSON.parse(readFileSync(join(ROOT, "src/lib/route-static-summaries.json"), "utf8"));
const SHELL_COPY = JSON.parse(readFileSync(join(ROOT, "src/lib/seo-shell-copy.json"), "utf8"));

function localizeStaticLinks(main, language) {
  return main.replace(/href="(\/[^"\s]*)"/g, (_, path) => `href="${languagePath(path, language)}"`);
}

export function buildRouteJsonLd(origin, routePath, entry, language = "zh-Hant") {
  const url = `${origin}${seoPath(languagePath(routePath, language))}`;
  const homeUrl = `${origin}${seoPath(languagePath("/", language))}`;
  const orgName = language === "zh-Hant" || language === "zh-Hans" ? "昭梧" : "ZHAOWU";
  const publisher = { "@type": "Organization", "@id": `${origin}/#organization`, name: orgName, url: `${origin}/` };
  if (routePath === "/") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        publisher,
        {
          "@type": "WebSite",
          name: orgName,
          alternateName: "ZHAOWU",
          url,
          description: entry.description,
          inLanguage: language,
          publisher: { "@id": `${origin}/#organization` },
        },
        {
          "@type": "WebPage",
          name: entry.title,
          description: entry.description,
          url,
          inLanguage: language,
          isPartOf: { "@type": "WebSite", url },
        },
        {
          "@type": ["SoftwareApplication", "WebApplication"],
          name: orgName === "昭梧" ? "昭梧 · 個人命書" : "ZHAOWU · Personal Destiny Book",
          applicationCategory: "LifestyleApplication",
          operatingSystem: "Any",
          url,
          inLanguage: language,
          publisher: { "@id": `${origin}/#organization` },
        },
      ],
    };
  }
  const knowledgeList = ["/knowledge/true-solar-time", "/knowledge/southern-hemisphere-bazi", "/knowledge/five-elements-tone-qi", "/knowledge/shushu-boundary", "/knowledge/system-map", "/knowledge/xiuxian-cultivation", "/knowledge/nine-heavens-lamps", "/knowledge/benming-gua", "/knowledge/qingyin-jingxin", "/knowledge/ganzhi-gear", "/knowledge/stone-r65"];
  if (routePath === "/knowledge") {
    const routes = readRouteMeta().routes;
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          name: entry.title,
          description: entry.description,
          url,
          mainEntityOfPage: url,
          inLanguage: language,
          publisher,
        },
        {
          "@type": "ItemList",
          itemListElement: knowledgeList.map((p, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: (routes[p]?.[language] ?? routes[p]?.en)?.title ?? p,
            url: `${origin}${seoPath(languagePath(p, language))}`,
          })),
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: orgName, item: homeUrl },
            { "@type": "ListItem", position: 2, name: entry.title, item: url },
          ],
        },
      ],
    };
  }
  if (routePath.startsWith("/knowledge/") || routePath === "/sample-report") {
    const isSample = routePath === "/sample-report";
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": isSample ? ["CreativeWork", "Article"] : "Article",
          headline: entry.title,
          name: entry.title,
          description: entry.description,
          inLanguage: language,
          url,
          mainEntityOfPage: url,
          author: publisher,
          publisher,
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: isSample
            ? [
                { "@type": "ListItem", position: 1, name: orgName, item: homeUrl },
                { "@type": "ListItem", position: 2, name: entry.title, item: url },
              ]
            : [
                { "@type": "ListItem", position: 1, name: orgName, item: homeUrl },
                { "@type": "ListItem", position: 2, name: SHELL_COPY[language]?.knowledge ?? "Knowledge", item: `${origin}${seoPath(languagePath("/knowledge", language))}` },
                { "@type": "ListItem", position: 3, name: entry.title, item: url },
              ],
        },
      ],
    };
  }
  if (routePath === "/pricing") {
    const offers = REPORT_PRICES.systems.map(({ path, name, amount }) => ({
      "@type": "Product",
      name: name[language] ?? name.en,
      url: `${origin}${seoPath(languagePath(path, language))}`,
      offers: { "@type": "Offer", price: amount.replace(/[^0-9.]/g, ""), priceCurrency: "AUD", availability: "https://schema.org/InStock", url },
    }));
    offers.push({ "@type": "Product", name: language === "en" ? "Six-system bundle" : "六系統套裝", url, offers: { "@type": "Offer", price: REPORT_PRICES.bundle.replace(/[^0-9.]/g, ""), priceCurrency: "AUD", availability: "https://schema.org/InStock", url } });
    return { "@context": "https://schema.org", "@graph": [{ "@type": "WebPage", name: entry.title, description: entry.description, url, inLanguage: language, publisher }, ...offers] };
  }
  if (routePath === "/sky-events") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          name: entry.title,
          description: entry.description,
          url,
          mainEntityOfPage: url,
          inLanguage: language,
          publisher,
        },
        {
          "@type": "Article",
          headline: entry.title,
          description: entry.description,
          url,
          mainEntityOfPage: url,
          inLanguage: language,
          author: publisher,
          publisher,
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: orgName, item: homeUrl },
            { "@type": "ListItem", position: 2, name: entry.title, item: url },
          ],
        },
      ],
    };
  }
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: entry.title,
        description: entry.description,
        url,
        inLanguage: language,
        publisher,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: orgName, item: homeUrl },
          { "@type": "ListItem", position: 2, name: entry.title, item: url },
        ],
      },
    ],
  };
}

/** Localized title, lead and editorial body; never a claim of full article translation. */
const SKY_READING_ORDER = [getFeaturedSkyEvent(), ...getArchivedSkyEvents()];

function readingLanguage(language) {
  return language === "zh-Hant" || language === "zh-Hans" ? language : "en";
}

function renderReadingNav(language, { previous, next, related = [] }) {
  const labels = READING_LABELS[readingLanguage(language)];
  const item = (link, rel) => `<li>${rel ? `${esc(labels[rel === "prev" ? "previous" : "next"])} · ` : ""}<a ${rel ? `rel="${rel}" ` : ""}href="${esc(link.href)}">${esc(link.title)}</a></li>`;
  return `<nav aria-label="${esc(labels.related)}"><ul>${previous ? item(previous, "prev") : ""}${next ? item(next, "next") : ""}</ul>${related.length ? `<h2>${esc(labels.related)}</h2><ul>${related.map(link => item(link)).join("")}</ul>` : ""}</nav>`;
}

function renderKnowledgeReading(path, language, routes) {
  const { previous, next, related } = knowledgeReading(path);
  const link = href => href && ({ href, title: routes[href][language].title });
  return renderReadingNav(language, { previous: link(previous), next: link(next), related: related.map(link) });
}

function renderSkyReading(language, routes) {
  const lang = readingLanguage(language);
  const link = row => row && ({ href: `#${skyEventAnchor(row.id)}`, title: row.title[lang] });
  const related = ["/knowledge/southern-hemisphere-bazi", "/knowledge/true-solar-time", "/updates"]
    .map(href => ({ href, title: routes[href][language].title }));
  return SKY_READING_ORDER.map((row, index) => {
    const { previous, next } = readingLinks(SKY_READING_ORDER, index);
    const nav = renderReadingNav(language, { previous: link(previous), next: link(next), related: index === 0 ? related : [] });
    return `<section id="${skyEventAnchor(row.id)}" lang="${lang}"><h2>${esc(row.title[lang])}</h2><p>${esc(row.subtitle[lang])}</p>${nav}</section>`;
  }).join("\n");
}

export function renderRouteSummary(routePath, language = "zh-Hant", origin = readRouteMeta().origin) {
  const routes = readRouteMeta().routes;
  const client = clientRouteMeta[routePath];
  const isPublic = Boolean(routes[routePath]);
  const entry = routes[routePath]?.[language] ?? client?.[language] ?? client?.["zh-Hant"];
  if (!entry) throw new Error(`missing route metadata for ${routePath} ${language}`);
  const copy = SHELL_COPY[language];
  let links = "";
  if (routePath === "/knowledge") {
    links = `<nav aria-label="${esc(copy.knowledge)}"><h2>${esc(copy.knowledge)}</h2><ul>${KNOWLEDGE_ARTICLES.map(p => `<li><a href="${esc(p)}">${esc(routes[p][language].title)}</a></li>`).join("")}</ul></nav>`;
  } else if (KNOWLEDGE_ARTICLES.includes(routePath)) {
    links = renderKnowledgeReading(routePath, language, routes);
  } else if (routePath === "/sky-events") {
    links = renderSkyReading(language, routes);
  }
  const rssLabel = language === "en" ? "Subscribe via RSS" : language === "zh-Hans" ? "订阅 RSS" : "訂閱 RSS";
  const rssBlock = isPublic && (routePath === "/" || routePath === "/knowledge" || routePath === "/sky-events")
    ? `<p><a href="/feed.xml" data-rss-link>${rssLabel}</a></p>`
    : "";
  const paragraphs = SUMMARIES[routePath]?.[language] ?? [];
  const main = `<main class="zw-static-shell" lang="${language}"><nav aria-label="${esc(copy.home)}"><a href="/">${esc(copy.home)}</a> · <a href="/knowledge">${esc(copy.knowledge)}</a></nav><h1>${esc(entry.title)}</h1><p data-static-lead>${esc(entry.description)}</p><section data-static-summary>${paragraphs.map(p => `<p>${esc(p)}</p>`).join("\n")}</section>${links}${rssBlock}<p>${esc(copy.fallback)}</p><p><a href="/?zw_entry=chart#birth-form">${esc(copy.chart)}</a></p></main>`;
  const localizedMain = localizeStaticLinks(main, language).replace(`href="${languagePath("/feed.xml", language)}"`, 'href="/feed.xml"');
  return { main: localizedMain, jsonLd: isPublic ? buildRouteJsonLd(origin, routePath, entry, language) : null };
}

export function buildRouteHtml(distDir = join(ROOT, "dist")) {
  const indexPath = join(distDir, "index.html");
  if (!existsSync(indexPath)) {
    throw new Error(`dist/index.html not found at ${indexPath} — run "vite build" first.`);
  }
  const { origin, routes } = readRouteMeta();
  const shell = readFileSync(indexPath, "utf8");
  const written = [];
  const chapterEntries = Object.fromEntries(["ch01", "ch02", "ch03"].map((slug) => [`/serial/vol1/${slug}`, routes["/serial/vol1"]]));
  for (const [route, entries] of Object.entries({ ...clientRouteMeta, ...routes, ...chapterEntries })) {
    if (canonicalRoute(route) !== route) continue;
    for (const language of LANGUAGES) {
      const path = languagePath(route, language);
      const entry = entries[language] ?? entries["zh-Hant"];
      let html = injectRouteMeta(shell, entry, path, origin, language);
      if (!routes[route]) {
        html = html.replace(/<link[^>]*hreflang=[^>]*>\s*/g, "");
        html = html.replace('<meta name="robots" content="index,follow"', '<meta name="robots" content="noindex,nofollow"');
      }
      // Preserve the established rich default homepage and its reader recovery links.
      if (route !== "/" || language !== "zh-Hant") html = injectStaticPage(html, route, origin, language);
      if (route === "/") {
        const topics = HOME_TOPICS.map(({ route: key, id }) => {
          const copy = routes[key][language];
          return `<section id="${id}"><h2>${esc(copy.title)}</h2><p>${esc(copy.description)}</p></section>`;
        }).join("\n");
        html = html.replace(/(<main class="zw-static-shell"[\s\S]*?)<\/main>/, (_, body) => body + topics + "</main>");
      }
      const target = join(distDir, path, "index.html");
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, html);
      written.push(path);
    }
  }
  return written;
}

const invokedDirectly = process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1]);
if (invokedDirectly) {
  const written = buildRouteHtml();
  console.log(`build-route-html: wrote ${written.length} route HTML files (10 languages)`);
}
