import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { injectRouteMeta, injectStaticPage, readRouteMeta } from "./build-route-html.mjs";
import { languagePath } from "../src/lib/language-routing.js";
import { buildSerialJsonLd, serialCopyrightNotice } from "../src/lib/novel-vol1.ts";
import { pageHead } from "../src/lib/route-meta.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

const EXPECTED_SERIAL_COPYRIGHT = {
  "zh-Hant": "《九天破妄記》為 S（昭梧）原創作品。© 2026 昭梧 ZHAOWU 版權所有，未經授權禁止轉載、改編或商業使用。",
  "zh-Hans": "《九天破妄记》为 S（昭梧）原创作品。© 2026 昭梧 ZHAOWU 版权所有，未经授权禁止转载、改编或商业使用。",
  en: "The Ninefold Empyrean: A Chronicle of Maya's End is an original work by S (ZHAOWU). © 2026 ZHAOWU. All rights reserved. No reproduction, adaptation or commercial use without permission.",
};

test("serial vol1 copyright notices match all three required languages", () => {
  for (const [locale, expected] of Object.entries(EXPECTED_SERIAL_COPYRIGHT)) {
    assert.equal(serialCopyrightNotice(locale), expected);
  }
});

test("serial vol1 page and site shell include body, footer, and head copyright metadata", () => {
  const serialPage = read("src/routes/serial.vol1.tsx");
  const siteShell = read("src/components/site-shell.tsx");
  const novelShell = read("src/components/novel-shell.tsx");
  const copyrightData = JSON.parse(read("src/lib/serial-copyright.json"));

  assert.match(serialPage, /data-novel-vol1-copyright/);
  assert.match(serialPage, /serialCopyrightNotice\(locale\)/);

  assert.match(novelShell, /data-serial-footer-copyright/);
  assert.match(siteShell, /data-site-copyright/);
  assert.match(siteShell, /upsertSerialMeta\("author", SERIAL_AUTHOR\)/);
  assert.match(siteShell, /upsertSerialMeta\("copyright", SERIAL_COPYRIGHT_META\)/);
  assert.match(siteShell, /upsertSerialJsonLd\(/);
  assert.equal(copyrightData.siteFooter["zh-Hant"], "© 2026 昭梧 ZHAOWU 版權所有");
});

test("pageHead and static HTML inject author, copyright, Book/CreativeWork JSON-LD, and three-locale serial notices", () => {
  const origin = "https://zhao-wu.com";
  const { routes } = readRouteMeta();
  const baseShell = read("index.html");

  for (const language of ["zh-Hant", "zh-Hans", "en"]) {
    const path = languagePath("/serial/vol1", language);
    const head = pageHead({ matches: [{ pathname: path }] });
    assert.ok(head.meta.some((m) => m.name === "author" && m.content === "S（昭梧）"), `${language} pageHead author`);
    assert.ok(head.meta.some((m) => m.name === "copyright" && m.content === "© 2026 昭梧 ZHAOWU"), `${language} pageHead copyright`);

    const entry = routes["/serial/vol1"][language];
    const html = injectStaticPage(injectRouteMeta(baseShell, entry, path, origin, language), "/serial/vol1", origin, language);

    assert.match(html, /<meta name="author" content="S（昭梧）"/, `${language} static meta author`);
    assert.match(html, /<meta name="copyright" content="© 2026 昭梧 ZHAOWU"/, `${language} static meta copyright`);

    const expectedNotice = EXPECTED_SERIAL_COPYRIGHT[language];
    assert.ok(html.includes(`data-novel-vol1-copyright>${expectedNotice}<`), `${language} body-end copyright`);
    assert.ok(html.includes(`data-serial-footer-copyright>${expectedNotice}<`), `${language} footer copyright`);

    const ldMatch = html.match(/<script type="application\/ld\+json"[^>]*data-serial-jsonld="true"[^>]*>([\s\S]*?)<\/script>/);
    assert.ok(ldMatch, `${language} serial JSON-LD script`);
    const ld = JSON.parse(ldMatch[1].replaceAll("\\u003c", "<"));
    assert.deepEqual(ld["@type"], ["Book", "CreativeWork"]);
    assert.equal(ld.author?.name, "S（昭梧）");
    assert.equal(ld.copyrightHolder?.name, "昭梧 ZHAOWU");
    assert.equal(ld.copyrightYear, 2026);
    assert.equal(ld.copyrightNotice, expectedNotice);

    const runtimeLd = buildSerialJsonLd(origin, `${origin}${path}/`, entry.title, entry.description, language);
    assert.deepEqual(runtimeLd["@type"], ["Book", "CreativeWork"]);
    assert.equal(runtimeLd.author.name, "S（昭梧）");
    assert.equal(runtimeLd.copyrightHolder.name, "昭梧 ZHAOWU");
    assert.equal(runtimeLd.copyrightYear, 2026);
  }
});
