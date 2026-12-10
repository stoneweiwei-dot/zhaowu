import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('shared image viewer has visible safe-area close and releases iOS scroll lock', async () => {
  const [component, css] = await Promise.all([
    read('../src/components/reading-image-lightbox.tsx'),
    read('../src/reading-prose.css'),
  ]);
  assert.match(component, /event\.key === "Escape"/);
  assert.match(component, /event\.target === event\.currentTarget\) event\.currentTarget\.close\(\)/);
  assert.match(component, /popstate/);
  assert.match(component, /Object\.assign\(body, previous\)/);
  assert.match(component, /window\.scrollTo\(0, scrollY\)/);
  assert.match(css, /height:\s*44px/);
  assert.match(css, /safe-area-inset-top/);
});

test('Vercel analytics is limited to the official host', async () => {
  const main = await read('../src/main.tsx');
  assert.match(main, /hostname === 'zhao-wu\.com'/);
  assert.match(main, /_vercel\/insights\/script\.js/);
  assert.match(main, /analytics\.onerror/);
});

test('owner image previews can be closed with Escape and restore locked page scroll', async () => {
  const [gallery, themes] = await Promise.all([
    read('../src/components/owner-gallery-manager.tsx'),
    read('../src/components/owner-theme-skins-manager.tsx'),
  ]);
  for (const source of [gallery, themes]) {
    assert.match(source, /<ReadingImageLightbox gallery=/);
  }
});
