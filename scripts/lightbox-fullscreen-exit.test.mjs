import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("lightbox fullscreen stays in-page and always exposes a close control", async () => {
  const viewer = await read("../src/routes/-mythic-image-viewer.tsx");
  const css = await read("../src/routes/-mythic-image-viewer.css");
  const yunyi = await read("../src/routes/yunyi-shenxiang.tsx");

  assert.match(viewer, /canUseNativeFullscreen/);
  assert.match(viewer, /fullscreenEnabled/);
  assert.match(viewer, /enterFullscreen/);
  assert.match(viewer, /hq-image-viewer-close/);
  assert.match(viewer, /popstate/);
  assert.doesNotMatch(viewer, /hq-image-viewer-original[\s\S]{0,200}target="_blank"/);
  assert.doesNotMatch(viewer, /requestFullscreen\(\)/);

  assert.match(css, /z-index:\s*2147483646/);
  assert.match(css, /safe-area-inset-top/);
  assert.match(css, /\.hq-image-viewer\.is-fullscreen/);
  assert.match(css, /\.hq-image-viewer:fullscreen/);

  assert.match(yunyi, /useImageViewerFullscreen/);
  assert.doesNotMatch(yunyi, /hq-image-viewer-original[\s\S]{0,200}target="_blank"/);
});
