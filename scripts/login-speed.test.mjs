import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");

test("src/main.tsx does not inject _vercel/insights analytics script", async () => {
  const main = await read("src/main.tsx");
  assert.doesNotMatch(main, /_vercel\/insights/);
});

test("site-stats and SiteShell skip public stats requests on /login", async () => {
  const siteStats = await read("src/lib/site-stats.ts");
  assert.match(siteStats, /isLoginPath/);
  const siteShell = await read("src/components/site-shell.tsx");
  assert.match(siteShell, /if\s*\(\s*isLogin\s*\|\|/);
});

test("theme-skins dedupes concurrent refreshSharedSkin requests", async () => {
  const themeSkins = await read("src/lib/theme-skins.ts");
  assert.match(themeSkins, /inflightSharedSkinRefresh/);
});

test("login page disables eager preload on home Link", async () => {
  const login = await read("src/routes/login.tsx");
  assert.match(login, /<Link\s+to="\/"\s+preload=\{false\}/);
});
