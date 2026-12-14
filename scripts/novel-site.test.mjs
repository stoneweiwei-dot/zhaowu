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
    assert.equal(await before.text(), "old reader");
    const cutover = await onRequest({ request, env: { NOVEL_LEGACY_REDIRECT: "1" }, next });
    assert.equal(cutover.status, 307);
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
  const { VOL1_CHAPTERS } = await import("../src/lib/novel-vol1.ts");
  const query = "?src=old%20link&tag=a&tag=b&empty=&plus=%2B";
  const next = () => new Response("unchanged");
  for (const prefix of ["", "/en"]) {
    for (const suffix of ["", "/vol1", ...VOL1_CHAPTERS.map(({ slug }) => "/vol1/" + slug)]) {
      const legacy = prefix + "/serial" + suffix;
      const request = new Request(ZHAOWU_ORIGIN + legacy + "/" + query);
      for (const mode of [undefined, "1", "0"]) {
        const response = await onRequest({ request, env: { NOVEL_LEGACY_REDIRECT: mode }, next });
        if (mode !== "1") {
          assert.equal(await response.text(), "unchanged");
          continue;
        }
        assert.equal(response.status, 307);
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
    for (const mode of [undefined, "0"]) {
      const response = await handoff(prefix + "/?x=1&x=2", mode);
      assert.equal(response.status, 307);
      assert.equal(response.headers.get("location"), prefix + "/serial?x=1&x=2");
      assert.equal(response.headers.get("cache-control"), "no-store");
    }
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
