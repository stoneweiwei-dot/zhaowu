import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import { sydneyDate } from "../src/lib/daily-sky-date.ts";
import {
  LOGIN_BACKDROP_FALLBACK,
  LOGIN_DAILY_BACKDROPS,
  loginDailyBackdrop,
} from "../src/lib/login-daily-backdrop.ts";

const root = new URL("../", import.meta.url);

function addUtcDays(isoDay, delta) {
  const [y, m, d] = isoDay.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

test("same instant and same Sydney civil date return the same backdrop twice", () => {
  const instant = new Date("2026-12-02T06:30:00Z");
  const morningSydney = new Date("2026-12-01T14:00:00Z"); // 2026-12-02 01:00 AEDT
  const nightSydney = new Date("2026-12-02T12:59:59Z"); // 2026-12-02 23:59:59 AEDT

  assert.equal(sydneyDate(morningSydney), "2026-12-02");
  assert.equal(sydneyDate(nightSydney), "2026-12-02");

  const first = loginDailyBackdrop(instant);
  const second = loginDailyBackdrop(instant);
  assert.equal(first, second);
  assert.equal(loginDailyBackdrop(morningSydney), loginDailyBackdrop(nightSydney));
  assert.equal(loginDailyBackdrop("2026-12-02"), first);
  assert.equal(loginDailyBackdrop(sydneyDate(instant)), first);
});

test("different Sydney dates rotate across all 6 backdrops", () => {
  const dec02 = loginDailyBackdrop("2026-12-02");
  const dec03 = loginDailyBackdrop("2026-12-03");
  assert.notEqual(dec02, dec03);

  // UTC instant still 2026-12-02 in Sydney vs 1 second later (2026-12-03 in Sydney)
  const beforeMidnightSydney = new Date("2026-12-02T12:59:59Z");
  const afterMidnightSydney = new Date("2026-12-02T13:00:00Z");
  assert.equal(sydneyDate(beforeMidnightSydney), "2026-12-02");
  assert.equal(sydneyDate(afterMidnightSydney), "2026-12-03");
  assert.notEqual(
    loginDailyBackdrop(beforeMidnightSydney),
    loginDailyBackdrop(afterMidnightSydney),
  );

  const fourteen = new Set(
    Array.from({ length: 14 }, (_, i) => loginDailyBackdrop(addUtcDays("2026-12-02", i))),
  );
  assert.ok(fourteen.size >= 2, `expected >= 2 distinct images in 14 days, got ${fourteen.size}`);

  const sixty = new Set(
    Array.from({ length: 60 }, (_, i) => loginDailyBackdrop(addUtcDays("2026-12-02", i))),
  );
  assert.equal(sixty.size, 6, `expected all 6 images in 60 days, got ${sixty.size}`);
  for (const path of LOGIN_DAILY_BACKDROPS) {
    assert.ok(sixty.has(path), `missing ${path} in 60-day span`);
  }
});

test("all 6 backdrop WebP files exist on disk and original dragon-scholar.webp is unchanged", () => {
  assert.equal(LOGIN_DAILY_BACKDROPS.length, 6);
  assert.equal(LOGIN_BACKDROP_FALLBACK, "/hero-gallery/dragon-scholar.webp");

  const dragonUrl = new URL("../public/hero-gallery/dragon-scholar.webp", import.meta.url);
  assert.equal(statSync(dragonUrl).size, 439728);

  for (const rel of LOGIN_DAILY_BACKDROPS) {
    assert.ok(rel.startsWith("/hero-gallery/"));
    const fileUrl = new URL(`../public${rel}`, import.meta.url);
    const bytes = readFileSync(fileUrl);
    assert.equal(bytes.subarray(0, 4).toString("ascii"), "RIFF", `${rel} missing RIFF header`);
    assert.equal(bytes.subarray(8, 12).toString("ascii"), "WEBP", `${rel} missing WEBP signature`);
    if (rel !== LOGIN_BACKDROP_FALLBACK) {
      assert.ok(bytes.length <= 400 * 1024, `${rel} exceeds 400 KB (${bytes.length} bytes)`);
    }
  }
});

test("login.tsx wires loginDailyBackdrop with sydneyDate instead of a static-only backdrop", () => {
  const login = readFileSync(new URL("src/routes/login.tsx", root), "utf8");
  assert.match(login, /import\s*\{\s*sydneyDate\s*\}\s*from\s*["']@\/lib\/daily-sky-date["']/);
  assert.match(login, /import\s*\{\s*loginDailyBackdrop\s*\}\s*from\s*["']@\/lib\/login-daily-backdrop["']/);
  assert.match(login, /loginDailyBackdrop\(sydneyDate\(new Date\(\)\)\)/);
  assert.doesNotMatch(login, /const LOGIN_BACKDROP\s*=/);
});
