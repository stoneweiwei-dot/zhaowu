import assert from "node:assert/strict";
import test from "node:test";
import { LANGUAGES, LANGUAGE_PREFIXES, parseLanguagePath } from "../src/lib/language-routing.js";
import {
  createNovelSiteRewrite,
  isInternalSerialPath,
  isNovelAppPath,
  isNovelHost,
  isNovelPublicPath,
  isZhaowuHost,
  NOVEL_HOST,
  NOVEL_ORIGIN,
  toInternal,
  toPublic,
  ZHAOWU_ORIGIN,
} from "../src/lib/novel-site.ts";

test("host detection identifies novel and zhao-wu origins accurately", () => {
  assert.equal(NOVEL_HOST, "novel.zhao-wu.com");
  assert.equal(NOVEL_ORIGIN, "https://novel.zhao-wu.com");
  assert.equal(ZHAOWU_ORIGIN, "https://zhao-wu.com");

  assert.equal(isNovelHost("novel.zhao-wu.com"), true);
  assert.equal(isNovelHost("NOVEL.ZHAO-WU.COM"), true);
  assert.equal(isNovelHost("novel.zhao-wu.com:8788"), true);
  assert.equal(isNovelHost("novel.localhost"), true);
  assert.equal(isNovelHost("novel.localhost:4173"), true);
  assert.equal(isNovelHost("zhao-wu.com"), false);
  assert.equal(isNovelHost("www.zhao-wu.com"), false);
  assert.equal(isNovelHost("localhost"), false);
  assert.equal(isNovelHost("preview.zhaowu-prod.pages.dev"), false);

  assert.equal(isZhaowuHost("zhao-wu.com"), true);
  assert.equal(isZhaowuHost("www.zhao-wu.com"), true);
  assert.equal(isZhaowuHost("novel.zhao-wu.com"), false);
});

test("toInternal and toPublic map every route across all 10 languages and preserve query + hash", () => {
  for (const lang of LANGUAGES) {
    const prefix = LANGUAGE_PREFIXES[lang];
    const pubHome = prefix ? `${prefix}/` : "/";
    const intHome = `${prefix}/serial`;
    const pubVol1 = `${prefix}/vol1/`;
    const intVol1 = `${prefix}/serial/vol1`;
    const pubCh = `${prefix}/vol1/ch05`;
    const intCh = `${prefix}/serial/vol1/ch05`;

    assert.equal(toInternal(pubHome), intHome);
    assert.equal(toPublic(intHome), pubHome);
    assert.equal(toPublic(`${intHome}/`), pubHome);

    assert.equal(toInternal(pubVol1), intVol1);
    assert.equal(toInternal(`${prefix}/vol1`), intVol1);
    assert.equal(toPublic(intVol1), pubVol1);
    assert.equal(toPublic(`${intVol1}/`), pubVol1);

    assert.equal(toInternal(pubCh), intCh);
    assert.equal(toInternal(`${pubCh}/`), intCh);
    assert.equal(toPublic(intCh), pubCh);
    assert.equal(toPublic(`${intCh}/`), pubCh);

    const suffix = "?session_id=cs_live_AbCdEf123456&utm_source=test#buy";
    assert.equal(toInternal(`${pubHome}${suffix}`), `${intHome}${suffix}`);
    assert.equal(toPublic(`${intHome}${suffix}`), `${pubHome}${suffix}`);
    assert.equal(toInternal(`${pubVol1}${suffix}`), `${intVol1}${suffix}`);
    assert.equal(toPublic(`${intVol1}${suffix}`), `${pubVol1}${suffix}`);
    assert.equal(toInternal(`${pubCh}${suffix}`), `${intCh}${suffix}`);
    assert.equal(toPublic(`${intCh}${suffix}`), `${pubCh}${suffix}`);
  }

  // Missing trailing slash on prefix home /vol1 canonicalises cleanly
  assert.equal(toPublic("/en"), "/en/");
  assert.equal(toPublic("/vol1"), "/vol1/");
  assert.equal(toPublic("/en/vol1"), "/en/vol1/");
  assert.equal(toPublic("/vol1/ch05/"), "/vol1/ch05");
  assert.equal(toPublic("/en/vol1/ch05/"), "/en/vol1/ch05");
});

test("static serial assets and non-serial routes are left untouched by path mapping", () => {
  for (const passthrough of ["/pricing", "/en/pricing?foo=bar#sec", "/serial/img/ch01-1.webp", "/audio/ch01-zh.mp3", "/serial-gallery/i1-banner.webp"]) {
    assert.equal(toInternal(passthrough), passthrough);
    assert.equal(toPublic(passthrough), passthrough);
    assert.equal(isInternalSerialPath(passthrough), false);
    assert.equal(isNovelPublicPath(passthrough), false);
    assert.equal(isNovelAppPath(passthrough), false);
  }
  assert.equal(isInternalSerialPath("/serial"), true);
  assert.equal(isInternalSerialPath("/en/serial/vol1/ch01"), true);
  assert.equal(isNovelPublicPath("/"), true);
  assert.equal(isNovelPublicPath("/en/vol1/ch05"), true);
});

test("router rewrite maps novel host URLs <-> internal /serial routes without losing query/hash", () => {
  for (const lang of LANGUAGES) {
    const rewrite = createNovelSiteRewrite(() => lang, () => "novel.zhao-wu.com");
    const prefix = LANGUAGE_PREFIXES[lang];

    const homeUrl = new URL(`https://novel.zhao-wu.com${prefix ? `${prefix}/` : "/"}?a=1#top`);
    assert.equal(rewrite.input({ url: homeUrl }).pathname, "/serial");
    assert.equal(homeUrl.search, "?a=1");
    assert.equal(homeUrl.hash, "#top");
    assert.equal(rewrite.output({ url: homeUrl }).pathname, prefix ? `${prefix}/` : "/");
    assert.equal(homeUrl.search, "?a=1");
    assert.equal(homeUrl.hash, "#top");

    const chUrl = new URL(`https://novel.zhao-wu.com${prefix}/vol1/ch05?session_id=cs_live_1234567890#buy`);
    assert.equal(rewrite.input({ url: chUrl }).pathname, "/serial/vol1/ch05");
    assert.equal(chUrl.search, "?session_id=cs_live_1234567890");
    assert.equal(chUrl.hash, "#buy");
    assert.equal(rewrite.output({ url: chUrl }).pathname, `${prefix}/vol1/ch05`);
    assert.equal(chUrl.search, "?session_id=cs_live_1234567890");
    assert.equal(chUrl.hash, "#buy");
  }

  // Non-novel hosts preserve standard language-only rewrite
  const zhaowuRewrite = createNovelSiteRewrite(() => "en", () => "zhao-wu.com");
  const u = new URL("https://zhao-wu.com/en/pricing?x=1");
  assert.equal(zhaowuRewrite.input({ url: u }).pathname, "/pricing");
  assert.equal(zhaowuRewrite.output({ url: u }).pathname, "/en/pricing");
  assert.equal(parseLanguagePath(u.pathname).language, "en");
});


test("legacy chapter cutover is opt-in, preserves checkout queries, and can be rolled back", async () => {
  const { onRequest } = await import("../functions/_middleware.js");
  const next = () => new Response("old reader");
  for (const [legacy, target] of [
    ["/serial/vol1/", "/vol1/"],
    ["/en/serial/vol1/ch05", "/en/vol1/ch05"],
  ]) {
    const query = "?session_id=example%2Bfixture&utm_source=old";
    const request = new Request("https://zhao-wu.com" + legacy + query);
    const before = await onRequest({ request, env: {}, next });
    assert.equal(before.status, 301);
    assert.equal(before.headers.get("location"), NOVEL_ORIGIN + target + query);
    assert.equal(before.headers.get("cache-control"), "no-store");
    const cutover = await onRequest({ request, env: { NOVEL_LEGACY_REDIRECT: "1" }, next });
    assert.equal(cutover.status, 301);
    assert.equal(cutover.headers.get("location"), NOVEL_ORIGIN + target + query);
    assert.equal(cutover.headers.get("cache-control"), "no-store");
    const rollback = await onRequest({ request, env: { NOVEL_LEGACY_REDIRECT: "0" }, next });
    assert.equal(await rollback.text(), "old reader");
  }
  const request = new Request("https://zhao-wu.com/serial/img/ch01-1.webp");
  assert.equal(await (await onRequest({ request, env: { NOVEL_LEGACY_REDIRECT: "1" }, next })).text(), "old reader");
});

test("novel host serves the matching Chinese and English internal route", async () => {
  const { onRequest } = await import("../functions/_middleware.js");
  for (const [publicPath, assetPath] of [
    ["/vol1/", "/serial/vol1/"],
    ["/en/vol1/", "/en/serial/vol1/"],
    ["/vol1/ch01", "/serial/vol1/ch01"],
    ["/en/vol1/ch01", "/en/serial/vol1/ch01"],
  ]) {
    const seen = [];
    const response = await onRequest({
      request: new Request(NOVEL_ORIGIN + publicPath + "?session_id=example"),
      env: { ASSETS: { fetch(request) {
        seen.push(new URL(request.url).pathname);
        return new Response("fixture: " + assetPath);
      } } },
      next() { throw new Error("unexpected passthrough"); },
    });
    assert.equal(response.status, 200);
    assert.deepEqual(seen, [assetPath]);
    assert.equal(await response.text(), "fixture: " + assetPath);
  }
});

test("only catalogued reader routes switch, including every bilingual chapter", async () => {
  const { onRequest } = await import("../functions/_middleware.js");
  const { VOL1_CHAPTERS, chapterBySlug } = await import("../src/lib/novel-vol1.ts");
  const query = "?src=old%20link&tag=a&tag=b&empty=&plus=%2B";
  const next = () => new Response("unchanged");
  for (const prefix of ["", "/en"]) {
    for (const suffix of ["", "/vol1", ...VOL1_CHAPTERS.map(({ slug }) => "/vol1/" + slug)]) {
      const legacy = prefix + "/serial" + suffix;
      const request = new Request(ZHAOWU_ORIGIN + legacy + "/" + query);
      for (const mode of [undefined, "1", "0"]) {
        const response = await onRequest({ request, env: { NOVEL_LEGACY_REDIRECT: mode }, next });
        const chapter = suffix.startsWith("/vol1/ch") ? chapterBySlug(suffix.slice("/vol1/".length)) : null;
        if (chapter?.hidden) {
          assert.equal(response.status, 302);
          assert.equal(response.headers.get("location"), NOVEL_ORIGIN + (prefix ? prefix + "/" : "/"));
          continue;
        }
        if (mode === "0") {
          assert.equal(await response.text(), "unchanged");
          continue;
        }
        assert.equal(response.status, 301);
        assert.equal(response.headers.get("cache-control"), "no-store");
        const canonical = prefix + suffix + (suffix.includes("/ch") ? "" : "/");
        assert.equal(response.headers.get("location"), NOVEL_ORIGIN + canonical + query);
        assert.equal(toInternal(canonical), legacy);
      }
    }
  }
  for (const path of ["/", "/pricing", "/en/sky-events", "/wutong-study", "/api/owner-session", "/sb/functions/v1/novel-chapter",
    "/assets/app.js", "/serial/img/ch01-1.webp", "/audio/ch01-zh.mp3", "/serial-gallery/i1-banner.webp",
    "/serial/vol1/ch00", "/en/serial/vol1/ch99", "/serial/vol1/ch01/extra", "/serial/vol1/file.pdf", "/serial/vol1/notes"]) {
    const request = new Request(ZHAOWU_ORIGIN + path + query);
    const response = await onRequest({ request, env: { NOVEL_LEGACY_REDIRECT: "1" }, next });
    assert.equal(await response.text(), "unchanged", path);
    assert.equal(toPublic(path), path);
  }
  const request = new Request(ZHAOWU_ORIGIN + "/serial/vol1/ch01", { method: "POST" });
  assert.equal(await (await onRequest({ request, env: { NOVEL_LEGACY_REDIRECT: "1" }, next })).text(), "unchanged");
});

test("the homepage handoff obeys rollback and does not intercept a purchase restore", async () => {
  const { onRequest } = await import("../functions/_middleware.js");
  const { readFileSync } = await import("node:fs");
  const routes = JSON.parse(readFileSync(new URL("../public/_routes.json", import.meta.url), "utf8"));
  assert.ok(routes.include.includes("/novel-handoff/*"));
  const handoff = (to, mode) => onRequest({
    request: new Request(ZHAOWU_ORIGIN + "/novel-handoff/?to=" + encodeURIComponent(to)),
    env: { NOVEL_LEGACY_REDIRECT: mode }, next: () => new Response("handoff"),
  });
  for (const prefix of ["", "/en"]) {
    const rollback = await handoff(prefix + "/?x=1&x=2", "0");
    assert.equal(rollback.status, 307);
    assert.equal(rollback.headers.get("location"), prefix + "/serial?x=1&x=2");
    assert.equal(rollback.headers.get("cache-control"), "no-store");

    assert.equal(await (await handoff(prefix + "/?x=1&x=2", undefined)).text(), "handoff");
    assert.equal(await (await handoff(prefix + "/", "1")).text(), "handoff");
    assert.equal(await (await handoff(prefix + "/vol1/ch04")).text(), "handoff");
  }
  for (const invalid of ["//", "/tools", "/vol1/ch99", "/vol1/ch01/more"]) {
    assert.equal((await handoff(invalid, "1")).status, 404);
  }
});

test("reader canonicalization retains duplicate query keys without copying them to other links", async () => {
  const { createNovelRouterRewrite } = await import("../src/lib/novel-router.ts");
  const { defaultParseSearch, defaultStringifySearch } = await import("@tanstack/react-router");
  const query = "?src=old%20link&x=1&x=2&blank=&plus=%2B";
  const normalized = defaultStringifySearch(defaultParseSearch(query));
  for (const origin of [NOVEL_ORIGIN, ZHAOWU_ORIGIN]) {
    for (const prefix of ["", "/en"]) {
      const publicPath = prefix + (origin === NOVEL_ORIGIN ? "" : "/serial") + "/vol1/ch01";
      const current = new URL(origin + publicPath + query);
      const router = createNovelRouterRewrite(() => prefix ? "en" : "zh-Hant", () => current);
      const output = path => router.output({ url: new URL(origin + path) });
      assert.equal(output("/serial/vol1/ch01" + normalized + "#read").href, current.href + "#read");
      assert.equal(output("/serial/vol1/ch02").search, "");
      assert.equal(output("/serial/vol1/ch01?x=changed").search, "?x=changed");
      assert.equal(output("/serial/vol1/ch02" + normalized).search, normalized);
    }
  }
  const current = new URL(ZHAOWU_ORIGIN + "/pricing" + query);
  const router = createNovelRouterRewrite(() => "zh-Hant", () => current);
  assert.equal(router.output({ url: new URL(ZHAOWU_ORIGIN + "/pricing" + normalized) }).search, normalized);
});

test("GET cutover answers 301 to matching novel host; HEAD and legacy escape work as expected", async () => {
  const { onRequest } = await import("../functions/_middleware.js");
  const query = "?tag=a&tag=b&empty=&q=%2B";
  const base = ZHAOWU_ORIGIN + "/en/serial/vol1/ch05";
  const env = { NOVEL_LEGACY_REDIRECT: "1" };
  const next = () => new Response("old reader");
  const redirected = await onRequest({ request: new Request(base + query), env, next });
  assert.equal(redirected.status, 301);
  const location = new URL(redirected.headers.get("location"), base);
  assert.equal(location.origin, NOVEL_ORIGIN);
  assert.equal(location.pathname + location.search, "/en/vol1/ch05" + query);
  const escape = await onRequest({ request: new Request(base + query + "&zw_legacy_reader=1"), env, next });
  assert.equal(await escape.text(), "old reader");
  const head = await onRequest({ request: new Request(base + query, { method: "HEAD" }), env, next });
  assert.equal(head.status, 301);
  assert.equal(head.headers.get("location"), NOVEL_ORIGIN + "/en/vol1/ch05" + query);
  const canonical = await onRequest({ request: new Request(NOVEL_ORIGIN + "/en/serial/vol1/ch05" + query), env, next });
  assert.equal(canonical.status, 307);
  assert.equal(canonical.headers.get("cache-control"), "no-store");
});

test("handoff script retains original query, transfers synthetic credentials, and stops safely on storage failure", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const html = readFileSync(new URL("../public/novel-handoff/index.html", import.meta.url), "utf8");
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const to = "/en/vol1/ch05?x=1&x=2&empty=&q=%2B";
  const key = "synthetic-access-key-00000001";
  const session = "cs_live_SyntheticReceipt00000001";
  for (const fails of [false, true]) {
    const nodes = Object.fromEntries(["legacy-reader", "handoff-status", "handoff-failure"].map(id => [id, {}]));
    let destination = null;
    const window = {
      location: { origin: ZHAOWU_ORIGIN, search: "?to=" + encodeURIComponent(to), replace(value) { destination = value; } },
      btoa,
      get localStorage() {
        if (fails) throw new DOMException("fixture", "SecurityError");
        return { getItem(name) { return name.includes("sessions") ? JSON.stringify([session]) : key; } };
      },
    };
    runInNewContext(script, { window, document: { getElementById: id => nodes[id] }, URL, URLSearchParams, DOMException });
    if (fails) {
      assert.equal(destination, null);
      assert.equal(nodes["handoff-failure"].hidden, false);
      assert.equal(nodes["legacy-reader"].href, "/en/serial/vol1/ch05?x=1&x=2&empty=&q=%2B&zw_legacy_reader=1");
    } else {
      assert.ok(destination.startsWith(NOVEL_ORIGIN + to + "#zw-restore="));
      assert.deepEqual(JSON.parse(Buffer.from(destination.split("#zw-restore=")[1], "base64url")), { k: key, s: [session] });
    }
  }
});

test("service worker never caches the handoff or legacy reader under the home shell", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const listeners = {};
  let cached = 0;
  const self = { location: { origin: ZHAOWU_ORIGIN }, addEventListener(name, callback) { listeners[name] = callback; } };
  runInNewContext(readFileSync(new URL("../public/sw.js", import.meta.url), "utf8"), {
    self, URL, fetch: async () => new Response("handoff", { headers: { "cache-control": "no-store" } }),
    caches: { open: async () => ({ put: async () => { cached++; } }) }, Response,
  });
  for (const path of ["/novel-handoff/?to=%2Fvol1", "/en/serial/vol1/ch05?zw_legacy_reader=1", "/pricing"]) {
    let response;
    listeners.fetch({ request: { method: "GET", mode: "navigate", url: ZHAOWU_ORIGIN + path }, respondWith(promise) { response = promise; } });
    assert.equal((await response).status, 200);
  }
  assert.equal(cached, 0);
});


test("static handoff rejects unknown chapters and non-novel destinations before storage", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const script = readFileSync(new URL("../public/novel-handoff/index.html", import.meta.url), "utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
  for (const target of ["/pricing", "/vol1/ch22", "/vol1/ch00", "/vol1/../pricing", "/%2e%2e/pricing", "//evil.example", "/en//vol1", "/\\evil.example", "/vol1/ch01#unexpected"]) {
    let reads = 0;
    let redirects = 0;
    const nodes = Object.fromEntries(["handoff-status", "handoff-failure", "legacy-reader"].map(id => [id, {}]));
    const window = { location: { search: "?to=" + encodeURIComponent(target), replace() { redirects++; } }, get localStorage() { reads++; return {}; } };
    runInNewContext(script, { window, document: { getElementById: id => nodes[id] }, URLSearchParams, URL });
    assert.equal(reads, 0, target);
    assert.equal(redirects, 0, target);
    assert.equal(nodes["handoff-failure"].hidden, false, target);
  }
});

test("non-GET requests pass through the novel host and legacy return stays private", async () => {
  const { onRequest } = await import("../functions/_middleware.js");
  const next = async () => new Response("fixture", { headers: { "Cache-Control": "public" } });
  for (const path of ["/serial/vol1/ch04", "/vol1/ch04", "/robots.txt", "/sitemap.xml"]) {
    const response = await onRequest({ request: new Request(NOVEL_ORIGIN + path, { method: "POST" }), env: {}, next });
    assert.equal(await response.text(), "fixture", path);
  }
  const legacy = await onRequest({ request: new Request(ZHAOWU_ORIGIN + "/serial/vol1/ch04?session_id=cs_live_SyntheticReceipt00000001"), env: {}, next });
  assert.equal(legacy.headers.get("cache-control"), "no-store");
  assert.equal(legacy.headers.get("referrer-policy"), "no-referrer");
});
