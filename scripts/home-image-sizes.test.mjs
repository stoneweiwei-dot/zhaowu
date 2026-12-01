import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { HOME_IMAGE_SIZES } from "../src/lib/home-image-sizes.ts";

const root = new URL("../", import.meta.url);
const readText = (path) => readFile(new URL(path, root), "utf8");
const readBytes = (path) => readFile(new URL(path, root));

function readWebpDimensions(buf) {
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8 ") {
    return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  }
  if (chunk === "VP8L") {
    const bits = buf.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
  }
  if (chunk === "VP8X") {
    return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
  }
  throw new Error(`Unsupported WebP chunk: ${chunk}`);
}

function readSvgDimensions(svg) {
  const w = svg.match(/\bwidth=["'](\d+)/);
  const h = svg.match(/\bheight=["'](\d+)/);
  assert.ok(w && h, "SVG must declare numeric width and height");
  return [Number(w[1]), Number(h[1])];
}

test("HOME_IMAGE_SIZES matches real intrinsic pixel sizes of files in public/", async () => {
  for (const [src, [expectedW, expectedH]] of Object.entries(HOME_IMAGE_SIZES)) {
    const publicPath = `public${src}`;
    const [actualW, actualH] = src.endsWith(".svg")
      ? readSvgDimensions(await readText(publicPath))
      : readWebpDimensions(await readBytes(publicPath));
    assert.deepEqual([expectedW, expectedH], [actualW, actualH], `${src} size mismatch`);
  }
});

test("all homepage <img> paths in painted-home.tsx and home-tree.tsx are covered", async () => {
  const painted = await readText("src/components/painted-home.tsx");
  const tree = await readText("src/components/home-tree.tsx");

  const assetPaths = new Set();
  for (const match of tree.matchAll(/(?:thumb:\s*|src=)["'](\/[^"']+\.(?:webp|svg))["']/g)) {
    assetPaths.add(match[1]);
  }
  const portalsBlock = painted.match(/id="wl-portals"[\s\S]*?<\/nav>/)?.[0] ?? "";
  assert.ok(portalsBlock, "wl-portals block must exist in painted-home.tsx");
  for (const match of portalsBlock.matchAll(/["'](\/[^"']+\.(?:webp|svg))["']/g)) {
    assetPaths.add(match[1]);
  }
  for (const match of painted.matchAll(/<img[^>]+src=["'](\/[^"']+\.(?:webp|svg))["']/g)) {
    assetPaths.add(match[1]);
  }

  assert.ok(assetPaths.size >= 18, `expected >=18 homepage <img> paths, got ${assetPaths.size}`);
  for (const assetPath of assetPaths) {
    assert.ok(HOME_IMAGE_SIZES[assetPath], `Missing HOME_IMAGE_SIZES entry for ${assetPath}`);
  }
});
