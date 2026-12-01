import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = join(ROOT_DIR, 'public');
const SUBMIT_SCRIPT_PATH = join(ROOT_DIR, 'scripts', 'indexnow-submit.mjs');

const REQUIRED_URLS = [
  'https://zhao-wu.com/',
  'https://zhao-wu.com/sitemap.xml',
  'https://zhao-wu.com/about/',
  'https://zhao-wu.com/pricing/',
  'https://zhao-wu.com/brand-archetypes',
];

function findCanonicalKeyFiles() {
  return readdirSync(PUBLIC_DIR).filter((entry) => /^[0-9a-f]{32}\.txt$/.test(entry));
}

test('IndexNow canonical and alias key files are present and consistent', () => {
  const keyFiles = findCanonicalKeyFiles();
  assert.ok(keyFiles.length === 1, `Expected exactly 1 canonical public/<32-hex>.txt file, found ${keyFiles.length}`);

  const filename = keyFiles[0];
  const stem = filename.slice(0, -4);
  const canonicalRaw = readFileSync(join(PUBLIC_DIR, filename), 'utf8');
  const canonicalTrimmed = canonicalRaw.trim();

  assert.ok(/^[0-9a-f]{32}$/.test(canonicalTrimmed), 'Canonical key file body must be 32 lowercase hex characters');
  assert.ok(canonicalTrimmed === stem, 'Canonical key file trimmed body must match its filename stem');
  assert.ok(canonicalRaw === `${stem}\n`, 'Canonical key file must end with a single trailing LF newline');

  const indexnowKeyRaw = readFileSync(join(PUBLIC_DIR, 'indexnow-key.txt'), 'utf8');
  const wellKnownRaw = readFileSync(join(PUBLIC_DIR, '.well-known', 'indexnow.txt'), 'utf8');

  assert.ok(indexnowKeyRaw.trim() === canonicalTrimmed, 'public/indexnow-key.txt trimmed body must match canonical key');
  assert.ok(wellKnownRaw.trim() === canonicalTrimmed, 'public/.well-known/indexnow.txt trimmed body must match canonical key');
});

test('IndexNow submit script targets api.indexnow.org with required URLs and no hard-coded key', () => {
  const keyFiles = findCanonicalKeyFiles();
  assert.ok(keyFiles.length === 1, 'Expected exactly 1 canonical key file');
  const canonicalKey = readFileSync(join(PUBLIC_DIR, keyFiles[0]), 'utf8').trim();

  const submitScript = readFileSync(SUBMIT_SCRIPT_PATH, 'utf8');
  assert.ok(submitScript.includes('api.indexnow.org/indexnow'), 'Submit script must target api.indexnow.org/indexnow');

  for (const url of REQUIRED_URLS) {
    assert.ok(submitScript.includes(url), `Submit script must include ${url}`);
  }

  assert.ok(!submitScript.includes(canonicalKey), 'Submit script must not hard-code the canonical IndexNow key');
  assert.ok(!/[0-9a-f]{32}/i.test(submitScript), 'Submit script must not contain any hard-coded 32-hex key');
  assert.ok(submitScript.includes('--dry-run'), 'Submit script must support --dry-run');
  assert.ok(submitScript.includes('[redacted]'), 'Submit script must redact the key in dry-run / response output');
});
