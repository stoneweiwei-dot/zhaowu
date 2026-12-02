import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");

test("index.html ships a non-JS readable summary inside #root", async () => {
  const html = await read("index.html");
  const rootMatch = html.match(/<div id="root">([\s\S]*?)<\/main>\s*<\/div>/);
  assert.ok(rootMatch, "root must wrap a static <main> summary");
  const summary = rootMatch[1];
  assert.match(summary, /<h1>昭梧｜昭於未見，梧於有歸<\/h1>/);
  assert.match(summary, /子平八字/);
  assert.match(summary, /<h2>常見問題<\/h2>/);
  assert.match(summary, /href="\/knowledge"/);
});

test("static summary is hidden immediately for JS-capable browsers while staying visible without JS or on script failure", async () => {
  const html = await read("index.html");
  assert.match(
    html,
    /<head>\s*<meta charset="UTF-8"\s*\/>\s*<script>[^<]*classList\.add\(['"]js['"]\)/,
    "head must synchronously mark html.js before styles and body paint",
  );
  const headScript = html.match(/<head>\s*<meta charset="UTF-8"\s*\/>\s*<script>([\s\S]*?)<\/script>/)?.[1] ?? "";
  assert.match(headScript, /'noModule'\s+in\s+HTMLScriptElement\.prototype/, "head script must guard module support");
  assert.match(headScript, /addEventListener\(['"]error['"]/, "head script must listen for script resource error");
  assert.match(headScript, /,\s*true\)/, "head error listener must use capture phase");
  assert.match(headScript, /\/assets\//, "head error listener must restrict fallback to /assets/ scripts");
  assert.match(headScript, /\/src\/main/, "head error listener must restrict fallback to /src/main scripts");
  assert.match(headScript, /8000/, "head script must fall back after 8000ms if static shell remains");
  assert.match(headScript, /\.zw-static-shell/, "head script must check .zw-static-shell");
  assert.match(headScript, /\.remove\(['"]js['"]\)/, "head script must remove js class on failure");
  assert.match(html, /html\.js\s+\.zw-static-shell\s*\{\s*display:\s*none;\s*\}/);
  const tag = html.match(/<main class="zw-static-shell"[^>]*>/)?.[0] ?? "";
  assert.ok(tag, "static <main> shell tag must exist");
  assert.doesNotMatch(tag, /display:\s*none/);
  assert.doesNotMatch(tag, /\bhidden\b/);
  assert.doesNotMatch(html, /(?:^|[,{]\s*)\.zw-static-shell\s*\{[^}]*display:\s*none/m);
});

test("public/llms.txt exists and is plain text with canonical origin", async () => {
  const txt = await read("public/llms.txt");
  assert.match(txt, /^# 昭梧/);
  assert.match(txt, /https:\/\/zhao-wu\.com\//);
  assert.match(txt, /## 核心功能/);
});

test("createRoot is still used (no hydration of the static summary)", async () => {
  const main = await read("src/main.tsx");
  assert.match(main, /createRoot\(root\)\.render/);
  assert.doesNotMatch(main, /hydrateRoot/);
});
