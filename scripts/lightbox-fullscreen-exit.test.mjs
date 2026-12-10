import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("lightbox fullscreen stays in-page and always exposes a close control", async () => {
  const viewer = await read("../src/components/reading-image-lightbox.tsx");
  const css = await read("../src/reading-prose.css");
  const yunyi = await read("../src/routes/yunyi-shenxiang.tsx");

  // Shared lightbox is fullscreen with dark backdrop, Esc/tap close, zoom gestures.
  assert.match(viewer, /reading-image-lightbox/);
  assert.match(viewer, /showModal/);
  assert.match(viewer, /pointerdown|onPointerDown/);
  assert.match(viewer, /wheel|onWheel/);
  assert.match(viewer, /Escape/);

  assert.match(css, /\.reading-image-lightbox\b/);
  assert.match(css, /object-fit:\s*contain/);
  assert.match(css, /background:\s*#141210/);
  assert.match(css, /touch-action:\s*none/);

  // yunyi no longer uses the old mythic viewer; images use data-full-src for the shared lightbox.
  assert.doesNotMatch(yunyi, /useImageViewerFullscreen/);
  assert.match(yunyi, /data-full-src/);
  assert.doesNotMatch(yunyi, /hq-image-viewer-original[\s\S]{0,200}target="_blank"/);
});
