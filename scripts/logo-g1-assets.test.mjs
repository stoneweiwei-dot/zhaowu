import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readText = (rel) => readFileSync(resolve(ROOT, rel), "utf8");
const readBytes = (rel) => readFileSync(resolve(ROOT, rel));

function pngDimensions(buf) {
  assert.equal(buf.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", "invalid PNG signature");
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function jpegDimensions(buf) {
  assert.equal(buf.subarray(0, 2).toString("hex"), "ffd8", "invalid JPEG SOI");
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1];
    if (marker === 0xd8 || marker === 0xd9) {
      i += 2;
      continue;
    }
    const size = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
    }
    i += 2 + size;
  }
  assert.fail("JPEG SOF dimensions not found");
}

function webpDimensions(buf) {
  assert.equal(buf.subarray(0, 4).toString("ascii"), "RIFF");
  assert.equal(buf.subarray(8, 12).toString("ascii"), "WEBP");
  const chunk = buf.subarray(12, 16).toString("ascii");
  if (chunk === "VP8X") {
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return { width, height };
  }
  if (chunk === "VP8 ") {
    return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === "VP8L") {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  assert.fail(`unsupported WebP chunk: ${chunk}`);
}

function icoSizes(buf) {
  assert.equal(buf.readUInt16LE(0), 0);
  assert.equal(buf.readUInt16LE(2), 1);
  const count = buf.readUInt16LE(4);
  const sizes = [];
  for (let i = 0; i < count; i += 1) {
    const base = 6 + i * 16;
    sizes.push({
      width: buf[base] === 0 ? 256 : buf[base],
      height: buf[base + 1] === 0 ? 256 : buf[base + 1],
    });
  }
  return sizes;
}

const EXPECTED_SIZES = {
  "/apple-touch-icon-g1.png": { width: 180, height: 180 },
  "/apple-touch-icon-g1-precomposed.png": { width: 180, height: 180 },
  "/favicon-g1-16x16.png": { width: 16, height: 16 },
  "/favicon-g1-32x32.png": { width: 32, height: 32 },
  "/icons/zhaowu-logo-g1-192.png": { width: 192, height: 192 },
  "/icons/zhaowu-logo-g1-512.png": { width: 512, height: 512 },
  "/icons/zhaowu-logo-g1-1024.png": { width: 1024, height: 1024 },
  "/brand-ui/header-logo-g1-144.webp": { width: 144, height: 144 },
  "/brand-ui/header-logo-g1-288.webp": { width: 288, height: 288 },
  "/brand-ui/header-logo-g1.png": { width: 512, height: 512 },
  "/og-g1.jpg": { width: 1200, height: 630 },
};

function assertAssetMatchesDeclaredSize(assetPath) {
  const rel = `public${assetPath}`;
  assert.equal(existsSync(resolve(ROOT, rel)), true, `missing ${rel}`);
  if (assetPath === "/favicon-g1.ico") {
    const sizes = icoSizes(readBytes(rel));
    assert.ok(sizes.some((s) => s.width === 16 && s.height === 16), "ICO missing 16x16");
    assert.ok(sizes.some((s) => s.width === 32 && s.height === 32), "ICO missing 32x32");
    return;
  }
  if (assetPath.endsWith(".svg")) {
    const svg = readText(rel);
    assert.match(svg, /<svg[^>]*viewBox="0 0 512 512"/);
    return;
  }
  const expected = EXPECTED_SIZES[assetPath];
  assert.ok(expected, `no expected size registered for ${assetPath}`);
  const buf = readBytes(rel);
  if (assetPath.endsWith(".png")) assert.deepEqual(pngDimensions(buf), expected, rel);
  else if (assetPath.endsWith(".webp")) assert.deepEqual(webpDimensions(buf), expected, rel);
  else if (assetPath.endsWith(".jpg")) assert.deepEqual(jpegDimensions(buf), expected, rel);
  else assert.fail(`unhandled asset extension: ${assetPath}`);
}

test("every -g1 asset referenced in HTML, manifests, sw.js, and brand-seal.tsx exists in public/ with declared dimensions", () => {
  const sources = [
    "index.html",
    "public/manifest.webmanifest",
    "public/manifest.en.webmanifest",
    "public/manifest.zh-Hans.webmanifest",
    "public/sw.js",
    "src/components/brand-seal.tsx",
    "src/components/painted-home.tsx",
  ];
  const g1Paths = new Set();
  for (const rel of sources) {
    const content = readText(rel);
    for (const match of content.matchAll(/["'](?:https:\/\/zhao-wu\.com)?(\/[A-Za-z0-9._/-]*-g1[A-Za-z0-9._/-]*\.(?:png|webp|jpg|ico|svg))/g)) {
      g1Paths.add(match[1]);
    }
  }
  assert.ok(g1Paths.size >= 11, `expected >= 11 -g1 references, got ${g1Paths.size}`);
  for (const assetPath of g1Paths) {
    assertAssetMatchesDeclaredSize(assetPath);
  }
});

test("no r113 icon or /og.jpg reference remains in HTML, manifests, sw, or components", () => {
  const files = [
    "index.html",
    "public/manifest.webmanifest",
    "public/manifest.en.webmanifest",
    "public/manifest.zh-Hans.webmanifest",
    "public/sw.js",
    "scripts/sw-template.js.txt",
    "src/components/brand-seal.tsx",
    "src/components/home-screen-install-prompt.tsx",
    "src/lib/route-meta.ts",
  ];
  for (const rel of files) {
    const content = readText(rel);
    assert.doesNotMatch(content, /r113/, `${rel} still references r113`);
    assert.doesNotMatch(content, /\/og\.jpg\b/, `${rel} still references /og.jpg`);
  }
});

test("homepage painted-home header uses Style G mark instead of old red CSS disc", () => {
  const paintedHome = readText("src/components/painted-home.tsx");
  assert.match(paintedHome, /header-logo-g1-144\.webp/);
  assert.ok(!paintedHome.includes('<b aria-hidden="true">昭梧</b>'), "painted-home.tsx must not render old <b>昭梧</b>");
});
