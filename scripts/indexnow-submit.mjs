import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const HOST = 'zhao-wu.com';
const URL_LIST = [
  'https://zhao-wu.com/',
  'https://zhao-wu.com/sitemap.xml',
  'https://zhao-wu.com/about/',
  'https://zhao-wu.com/pricing/',
  'https://zhao-wu.com/brand-archetypes',
];
const KEY_FILE_PATTERN = /^[0-9a-f]{32}\.txt$/;
const KEY_VALUE_PATTERN = /^[0-9a-f]{32}$/;
const MAX_BODY_CHARS = 300;

function redactKey(text, key) {
  return key ? text.split(key).join('[redacted]') : text;
}

function discoverCanonicalKey(publicDir) {
  const matches = readdirSync(publicDir).filter((name) => KEY_FILE_PATTERN.test(name));
  if (matches.length !== 1) {
    throw new Error(`Expected exactly 1 canonical IndexNow key file in public/, found ${matches.length}.`);
  }

  const filename = matches[0];
  const stem = filename.slice(0, -4);
  const body = readFileSync(join(publicDir, filename), 'utf8').trim();
  if (!KEY_VALUE_PATTERN.test(body) || body !== stem) {
    throw new Error('Canonical IndexNow key file body does not match its 32-hex filename.');
  }

  return body;
}

async function main() {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const publicDir = resolve(scriptDir, '..', 'public');
  const key = discoverCanonicalKey(publicDir);
  const dryRun = process.argv.slice(2).includes('--dry-run');

  const payload = {
    host: HOST,
    key,
    keyLocation: `https://${HOST}/${key}.txt`,
    urlList: URL_LIST,
  };

  if (dryRun) {
    const redactedPayload = {
      host: payload.host,
      key: '[redacted]',
      keyLocation: payload.keyLocation,
      urlList: payload.urlList,
    };
    console.log(JSON.stringify(redactedPayload, null, 2));
    return;
  }

  let response;
  try {
    response = await fetch(INDEXNOW_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    const message = redactKey(error instanceof Error ? error.message : String(error), key);
    console.error(`IndexNow request failed: ${message}`);
    process.exitCode = 1;
    return;
  }

  const rawBody = await response.text();
  const shortBody = redactKey(rawBody, key).replace(/\s+/g, ' ').trim().slice(0, MAX_BODY_CHARS);
  console.log(shortBody ? `HTTP ${response.status} ${shortBody}` : `HTTP ${response.status}`);

  if (response.status >= 500) {
    process.exitCode = 1;
  }
}

await main();
