import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const encryptedWorkflow = await readFile(
  new URL("../.github/workflows/supabase-backup-encrypted.yml", import.meta.url),
  "utf8",
);

const publicBackupWorkflow = await readFile(
  new URL("../.github/workflows/supabase-backup.yml", import.meta.url),
  "utf8",
);

test("1. encrypted workflow never uses upload-artifact or actions/cache", () => {
  assert.doesNotMatch(encryptedWorkflow, /upload-artifact/i);
  assert.doesNotMatch(encryptedWorkflow, /actions\/cache/i);
});

test("2. encrypted workflow streams pg_dump | gzip | age -r without writing plaintext .sql", () => {
  assert.match(encryptedWorkflow, /\bage\s+-r\b/);
  assert.match(
    encryptedWorkflow,
    /pg_dump\b[\s\S]*?\|\s*gzip\b[\s\S]*?\|\s*age\s+-r\b/,
  );
  assert.doesNotMatch(encryptedWorkflow, />\s*"?\$[^"\n]*\.sql(?:\s|"|$)/);
  assert.doesNotMatch(encryptedWorkflow, />\s*[^\s\n]*\.sql(?:\s|"|$)/);
});

test("3. encrypted workflow uses Session pooler port 5432 and never 6543", () => {
  assert.match(encryptedWorkflow, /PGPORT="5432"/);
  assert.match(
    encryptedWorkflow,
    /PGHOST="aws-0-ap-northeast-1\.pooler\.supabase\.com"/,
  );
  assert.doesNotMatch(encryptedWorkflow, /6543/);
});

test("4. preflight checks all six secrets, validates age1 prefix, and exits 0 with ready=false when missing", () => {
  const requiredSecrets = [
    "SUPABASE_DB_PASSWORD",
    "SUPABASE_PROJECT_REF",
    "BACKUP_AGE_RECIPIENT",
    "DROPBOX_APP_KEY",
    "DROPBOX_APP_SECRET",
    "DROPBOX_REFRESH_TOKEN",
  ];
  for (const name of requiredSecrets) {
    assert.ok(
      encryptedWorkflow.includes(`secrets.${name}`),
      `Missing secret mapping for ${name}`,
    );
    assert.ok(
      encryptedWorkflow.includes(`"${name}"`),
      `Missing preflight missing-list check for ${name}`,
    );
  }
  assert.match(encryptedWorkflow, /age1\*/);
  assert.match(
    encryptedWorkflow,
    /::warning::Encrypted backup skipped; missing secrets:/,
  );
  assert.match(encryptedWorkflow, /ready=false/);
  assert.match(encryptedWorkflow, /exit 0/);
});

test("5. uploads only to /Zhaowu-Backup/encrypted/ via content.dropboxapi.com/2/files/upload", () => {
  assert.match(
    encryptedWorkflow,
    /https:\/\/content\.dropboxapi\.com\/2\/files\/upload/,
  );
  assert.match(encryptedWorkflow, /\/Zhaowu-Backup\/encrypted\//);
});

test("6. masks Dropbox access token and never enables set -x", () => {
  assert.ok(encryptedWorkflow.includes("::add-mask::"));
  assert.doesNotMatch(encryptedWorkflow, /\bset\s+-x\b/);
});

test("7. permissions block is contents: read only", () => {
  const permissionsMatch = encryptedWorkflow.match(
    /^permissions:\r?\n((?:[ \t]+[^\r\n]+\r?\n?)+)/m,
  );
  assert.ok(permissionsMatch, "Expected top-level permissions block");
  const lines = permissionsMatch[1]
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  assert.deepEqual(lines, ["contents: read"]);
});

test("8. existing supabase-backup.yml remains non-PII allowlist artifact backup", () => {
  const uploadMatches = publicBackupWorkflow.match(/upload-artifact/g) ?? [];
  assert.equal(uploadMatches.length, 1);
  assert.match(publicBackupWorkflow, /path:\s*zhaowu-backup-\*\.sql/);

  const allowlistedTables = [
    "public.article_editor_overrides",
    "public.background_assets",
    "public.background_music_assets",
    "public.classic_passages",
    "public.classic_sources",
    "public.gallery_asset_knowledge",
    "public.gallery_assets",
    "public.life_view_article_ids",
    "public.life_view_article_views",
    "public.release_history",
    "public.site_settings",
  ];
  assert.equal(allowlistedTables.length, 11);
  for (const table of allowlistedTables) {
    assert.ok(
      publicBackupWorkflow.includes(`--table=${table}`),
      `Expected --table=${table} in supabase-backup.yml`,
    );
    assert.ok(
      publicBackupWorkflow.includes(`"${table}"`),
      `Expected allowlist entry "${table}" in supabase-backup.yml`,
    );
  }
});
