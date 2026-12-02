import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";

const layeredCss = readFileSync("src/zhaowu-layered-styles.css", "utf8");
const designCss = readFileSync("src/zhaowu-design-system.css", "utf8");
const themeFullCss = readFileSync("src/theme-skins-full.css", "utf8");
const loginTsx = readFileSync("src/routes/login.tsx", "utf8");

test("zhaowu-layered-styles.css renders .stone-login-sheet as translucent frosted glass in day and night", () => {
  const baseRule = layeredCss.match(/^\.stone-login-sheet\s*\{[\s\S]*?\n\}/m);
  assert.ok(baseRule, "base .stone-login-sheet rule exists");
  assert.match(baseRule[0], /backdrop-filter:\s*blur\(/);
  assert.match(baseRule[0], /color-mix\(/);
  assert.doesNotMatch(
    baseRule[0],
    /,\s*#(?:fffdf7|ffffff)\s*;/i,
    "base .stone-login-sheet must not end with a solid #fffdf7/#ffffff background layer",
  );

  // Night rule around brand-ui-r99 must use translucent color-mix of --zw-card-night + blur.
  const nightMatch = layeredCss.match(
    /\[data-zw-theme="night"\]\s*\.zhaowu-login-sheet,\s*\[data-zw-theme="night"\]\s*\.stone-login-sheet\s*\{[\s\S]*?\}/,
  );
  assert.ok(nightMatch, "dedicated night .stone-login-sheet rule exists");
  assert.match(nightMatch[0], /color-mix\([^;]*--zw-card-night[^;]*transparent\)\s*!important/);
  assert.match(nightMatch[0], /backdrop-filter:\s*blur\(/);

  // Ensure no solid #fbf5e9 or #0f332b !important rules still include .stone-login-sheet.
  const solidLightCardRule = layeredCss.match(
    /\.zhaowu-home-sheet-shell[\s\S]*?background-color:\s*#fbf5e9\s*!important[\s\S]*?\}/,
  );
  assert.ok(solidLightCardRule);
  assert.doesNotMatch(solidLightCardRule[0], /\.stone-login-sheet/);

  const solidNightCardRule = layeredCss.match(
    /html\[data-zw-theme="night"\]\s*\.seal-border[\s\S]*?background:\s*#0f332b\s*!important[\s\S]*?\}/,
  );
  assert.ok(solidNightCardRule);
  assert.doesNotMatch(solidNightCardRule[0], /html\[data-zw-theme="night"\]\s*\.stone-login-sheet/);
  assert.match(solidNightCardRule[0], /\.seal-border:not\(\.stone-login-sheet\)/);
});

test("zhaowu-design-system.css keeps song-landing-r224 translucent and yields to active theme skins", () => {
  assert.doesNotMatch(
    designCss,
    /\.stone-login-sheet\s*\{[^}]*background:\s*rgba\(255,\s*250,\s*239,\s*\.965\)/,
    "removed opaque .965 paper override on song-landing-r224",
  );
  assert.match(
    designCss,
    /html:not\(\[data-zws\]\):not\(\[data-zw-theme="night"\]\)\s*body\s*\.zhaowu-login-shell\s*\.stone-login-screen\[data-login-surface="song-landing-r224"\]\s*\.stone-login-sheet\s*\{[\s\S]*?color-mix\([\s\S]*?transparent\)[\s\S]*?backdrop-filter:\s*blur\(/,
  );
});

test("theme-skins-full.css excludes .stone-login-sheet from solid card stacks and applies translucent frosted glass across all skins", () => {
  const cardStackMatches = [
    ...themeFullCss.matchAll(
      /html\[data-zws\][^{]*\s*body\s*:is\(([\s\S]*?)\)(?::not\([^)]*\))*\s*\{([\s\S]*?)\}/g,
    ),
  ].filter((m) => m[1].includes(".seal-border") && m[2].includes("--zws-card") && m[2].includes("!important"));
  assert.ok(cardStackMatches.length >= 2, "found card-stack selector lists in theme-skins-full.css");
  for (const m of cardStackMatches) {
    assert.doesNotMatch(
      m[1],
      /\.stone-login-sheet/,
      "card-stack :is(...) list must not include .stone-login-sheet",
    );
    assert.match(
      m[0],
      /:not\(\.stone-login-sheet\)/,
      "card-stack selector must exclude .stone-login-sheet even when .seal-border is present",
    );
  }

  const glassRule = themeFullCss.match(
    /html\[data-zws\]\s*body\s*\.stone-login-sheet\s*\{[\s\S]*?\}/,
  );
  assert.ok(glassRule, "dedicated html[data-zws] body .stone-login-sheet rule exists");
  assert.match(glassRule[0], /color-mix\([^;]*--zws-card[^;]*transparent\)\s*!important/);
  assert.match(glassRule[0], /backdrop-filter:\s*blur\(/);

  const darkGlassRule = themeFullCss.match(
    /html\[data-zws\]\[data-zws-mode="dark"\]\s*body\s*\.stone-login-sheet\s*\{[\s\S]*?\}/,
  );
  assert.ok(darkGlassRule, "dedicated dark-mode .stone-login-sheet rule exists");
  assert.match(darkGlassRule[0], /color-mix\([^;]*--zws-card[^;]*62%[^;]*transparent\)\s*!important/);
});

test("LOGIN_BACKDROP in login.tsx is unchanged and no public image files were modified", () => {
  assert.match(loginTsx, /const LOGIN_BACKDROP = "\/hero-gallery\/dragon-scholar\.webp";/);
  const status = execFileSync("git", ["status", "--porcelain", "--", "public/"], {
    encoding: "utf8",
  });
  assert.equal(status.trim(), "", "no files under public/ may be modified or untracked");
});
