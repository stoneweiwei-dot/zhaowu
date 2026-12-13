import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { injectRouteMeta, injectStaticPage, readRouteMeta } from "./build-route-html.mjs";
import { languagePath, ogLocaleFor } from "../src/lib/language-routing.js";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("birth form uses localized page-level error summary, aria-invalid, aria-describedby, and role=alert", () => {
  const form = read("src/components/analysis-form.tsx");
  const picker = read("src/components/city-picker.tsx");
  assert.match(form, /<form id="birth-form"[^>]*noValidate/);
  assert.match(form, /data-birth-error-summary/);
  assert.match(form, /role="alert"/);
  for (const id of ["birth-year", "birth-month", "birth-day", "birth-gender-error", "birth-hour-error", "birth-minute-error", "analysis-question-error"]) {
    assert.ok(form.includes(id), `missing error id ${id}`);
  }
  assert.match(form, /const errId = `\$\{field\.id\}-error`/);
  assert.match(form, /aria-describedby=\{msg \? errId : undefined\}/);
  assert.match(form, /if \(checked\) clearFieldError\("hour", "minute"\)/);
  assert.match(form, /onQueryChange=\{\(q\) =>/);
  assert.match(form, /invalid=\{Boolean\(fieldErrors\.city\)\}/);
  assert.match(form, /errorMessage=\{fieldErrors\.city\}/);
  assert.match(picker, /onQueryChange\?\.\(/);
  assert.match(picker, /id=\{emptyId\}/);
  assert.match(picker, /id=\{tzErrorId\}/);
});

test("Chinese /member, /login, /history are not hijacked to homepage by _redirects or vercel.json", () => {
  const redirects = read("public/_redirects");
  const vercel = JSON.parse(read("vercel.json"));
  for (const route of ["/login", "/member", "/history"]) {
    assert.doesNotMatch(redirects, new RegExp(`^${route}(?:/\\*)?\\s+/\\s+200$`, "m"));
    assert.ok(!vercel.rewrites.some((r) => r.source === `${route}/:path*`), `vercel rewrite should not override ${route}`);
  }
  const baseShell = read("index.html");
  for (const [route, expectedTitle] of [
    ["/member", "會員中心"],
    ["/login", "登入昭梧"],
    ["/history", "我的報告"],
  ]) {
    const out = injectStaticPage(injectRouteMeta(baseShell, { title: expectedTitle, description: "desc" }, route, "https://zhao-wu.com", "zh-Hant"), route, "https://zhao-wu.com", "zh-Hant");
    assert.match(out, new RegExp(`<title>${expectedTitle}</title>`));
    assert.match(out, new RegExp(`<h1>${expectedTitle}</h1>`));
    assert.doesNotMatch(out, /<h1>昭梧｜昭於未見，梧於有歸<\/h1>/);
  }
});

test("og:locale, content JSON-LD, /serial/ index, and RSS alternate are wired across static HTML", () => {
  assert.equal(ogLocaleFor("en"), "en_US");
  assert.equal(ogLocaleFor("zh-Hans"), "zh_CN");
  assert.equal(ogLocaleFor("zh-Hant"), "zh_TW");

  const indexHtml = read("index.html");
  assert.match(indexHtml, /<link rel="alternate" type="application\/rss\+xml"[^>]*href="https:\/\/zhao-wu\.com\/feed\.xml"/);
  assert.ok(existsSync(new URL("../src/routes/serial.tsx", import.meta.url)));

  const routes = readRouteMeta().routes;
  assert.ok(routes["/serial"]?.en?.title);
  assert.doesNotMatch(read("public/sitemap.xml"), /https:\/\/zhao-wu\.com\/serial\/<\/loc>/);
  assert.doesNotMatch(read("public/sitemap.xml"), /https:\/\/zhao-wu\.com\/serial\/vol1\/<\/loc>/);

  for (const routePath of ["/", "/sample-report", "/knowledge", "/knowledge/true-solar-time", "/sky-events", "/serial", "/serial/vol1"]) {
    const entry = routes[routePath].en;
    const urlPath = languagePath(routePath, "en");
    const html = injectStaticPage(injectRouteMeta(indexHtml, entry, urlPath, "https://zhao-wu.com", "en"), routePath, "https://zhao-wu.com", "en");
    assert.match(html, /<html[^>]* lang="en"/);
    assert.match(html, /<meta property="og:locale" content="en_US" \/>/);
    assert.match(html, /<script type="application\/ld\+json"/, `missing JSON-LD for /en${routePath}`);
    assert.match(html, /rel="alternate" type="application\/rss\+xml"/);
  }
});

test("content continuity, share, local bookmark limit note, and RSS links are present", () => {
  const continuation = read("src/components/content-continuation.tsx");
  assert.match(continuation, /data-content-continuation/);
  assert.match(continuation, /data-content-share/);
  assert.match(continuation, /data-content-bookmark/);
  assert.match(continuation, /data-bookmark-limit-note/);
  assert.match(continuation, /href="\/feed\.xml"/);

  for (const file of [
    "src/routes/knowledge.tsx",
    "src/routes/knowledge.true-solar-time.tsx",
    "src/routes/knowledge.southern-hemisphere-bazi.tsx",
    "src/routes/knowledge.five-elements-tone-qi.tsx",
    "src/routes/knowledge.system-map.tsx",
    "src/routes/knowledge.shushu-boundary.tsx",
    "src/routes/knowledge.xiuxian-cultivation.tsx",
    "src/routes/knowledge.nine-heavens-lamps.tsx",
    "src/routes/sky-events.tsx",
    "src/routes/serial.tsx",
    "src/routes/serial.vol1.tsx",
    "src/routes/updates.tsx",
  ]) {
    assert.match(read(file), /ContentContinuation/, `${file} missing ContentContinuation`);
  }
  assert.match(read("src/components/site-shell.tsx"), /href="\/feed\.xml"[^>]*data-rss-link/);
});

test("hero contrast backdrop, almanac placement, HTML cache headers, and CSP Report-Only are configured", () => {
  const home = read("src/components/painted-home.tsx");
  assert.match(home, /className="wl-hero__card"/);
  assert.ok(home.indexOf("zw-home-birth-desk-container") < home.indexOf("<HomeAlmanacSpotlight />"), "Almanac should appear after the birth desk");

  const headers = read("public/_headers");
  assert.match(headers, /Content-Security-Policy-Report-Only:[\s\S]*report-uri \/api\/csp-report/);
  assert.match(headers, /\/\s*\r?\n\s*Cache-Control: public, max-age=60, s-maxage=300, stale-while-revalidate=600/);
  assert.match(headers, /\/member\*\r?\n\s*X-Robots-Tag: noindex, nofollow\r?\n\s*Cache-Control: no-store, max-age=0/);

  const vercel = JSON.parse(read("vercel.json"));
  const globalHeaders = vercel.headers.find((h) => h.source === "/(.*)").headers;
  assert.ok(globalHeaders.some((h) => h.key === "Content-Security-Policy-Report-Only" && h.value.includes("report-uri /api/csp-report")));
  assert.ok(vercel.rewrites.some((r) => r.source === "/api/csp-report" && r.destination.includes("csp-report")));
  assert.match(read("api/zhaowu-doctor.js"), /csp-report/);
  assert.ok(existsSync(new URL("../functions/api/csp-report.js", import.meta.url)));
});
