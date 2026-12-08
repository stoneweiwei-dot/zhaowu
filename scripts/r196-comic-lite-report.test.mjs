import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const source = (path) => readFile(new URL(path, root), "utf8");

test("the Destiny Book embeds the comic in its chapters and opens by default", async () => {
  const report = await source("src/components/unified-birth-report.tsx");
  assert.match(report, /const modes = \["formal", "professional"\]/);
  assert.match(report, /useState<.*>\("formal"\)/);
  assert.match(report, /sections\.map\(\(section, index\)/);
  assert.match(report, /data-comic-scene=\{index \+ 1\}/);
  assert.doesNotMatch(report, /data-report-mode="comic-lite"/);
});

test("r196 keeps Comic Lite as presentation only and leaves payment untouched", async () => {
  const report = await source("src/components/unified-birth-report.tsx");
  assert.doesNotMatch(report, /payment|paywall|checkout|stripe|supabase|storage\.from|upload\(/i);
  assert.match(report, /buildWesternReading/);
  assert.match(report, /buildZiweiReading/);
  assert.match(report, /buildQizhengReading/);
  assert.match(report, /buildPalmReading/);
});

test("the illustrated chapters and two-option control fit narrow screens", async () => {
  const css = await source("src/report-hub.css");
  assert.match(css, /\.zhaowu-report-mode-switch \{[^}]*repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /\.zhaowu-report-mode-switch button \{[^}]*min-height: 44px/);
  assert.match(css, /\.zhaowu-chapter-illustration img \{[^}]*width: 100%/);
});

function scrollBlock(css) {
  const start = css.indexOf("r225 — Song handscroll treatment");
  const end = css.indexOf("r191 — Lite-converged mobile editorial shell");
  assert.ok(start > 0 && end > start, "r225 six-frame block must exist before the r191 shell");
  return css.slice(start, end);
}

test("six report frames use finished local art and keep each customer's words readable", async () => {
  const report = await source("src/components/unified-birth-report.tsx");
  const { stat } = await import("node:fs/promises");
  assert.doesNotMatch(report, /ComicSceneArt|zhaowu-comic-lite__bubble/);
  assert.match(report, /story-v2\/scene-\$\{index \+ 1\}\.webp/);
  assert.match(report, /section\.body\.map/);
  for (let scene = 1; scene <= 6; scene++) {
    assert.ok((await stat(new URL(`../public/comic/story-v2/scene-${scene}.webp`, import.meta.url))).size > 1000);
  }
});

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("r225 six-frame text tones keep WCAG AA (4.5:1) on both report paper surfaces", async () => {
  const css = await source("src/zhaowu-design-system.css");
  const block = scrollBlock(css);
  const tokens = ["ink", "ink-soft", "faint", "celadon", "cinnabar"].map((name) => {
    const match = block.match(new RegExp(`--zw-scroll-${name}: (#[0-9A-Fa-f]{6})`));
    assert.ok(match, `missing --zw-scroll-${name}`);
    return [name, match[1]];
  });
  for (const surface of ["#FBF7EE", "#EBE5D9"]) {
    for (const [name, hex] of tokens) {
      assert.ok(contrast(hex, surface) >= 4.5, `${name} ${hex} on ${surface} = ${contrast(hex, surface).toFixed(2)}:1`);
    }
  }
});
