import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const resolveFromRoot = (path) => new URL(path, root);

test("login.tsx uses the slim w720 dragon-scholar WebP backdrop and preserves the original", async () => {
  const loginSource = await readFile(resolveFromRoot("src/routes/login.tsx"), "utf8");
  assert.match(loginSource, /dragon-scholar-login-w720\.webp/);

  const slimUrl = resolveFromRoot("public/hero-gallery/dragon-scholar-login-w720.webp");
  const [slimStat, slimBytes] = await Promise.all([stat(slimUrl), readFile(slimUrl)]);
  assert.ok(slimStat.isFile(), "slim backdrop file must exist");
  assert.ok(slimBytes.length > 12, "slim backdrop must have a valid WebP header");
  assert.equal(slimBytes.subarray(0, 4).toString("ascii"), "RIFF");
  assert.equal(slimBytes.subarray(8, 12).toString("ascii"), "WEBP");
  assert.ok(slimStat.size <= 150000, `expected slim backdrop <= 150000 bytes, got ${slimStat.size}`);

  const originalStat = await stat(resolveFromRoot("public/hero-gallery/dragon-scholar.webp"));
  assert.equal(originalStat.size, 439728);
});
