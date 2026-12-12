import assert from "node:assert/strict";
import test from "node:test";
import {
  clearLocalDailyWatch,
  dailyWatchOneLiner,
  LOCAL_DAILY_WATCH_KEY,
  readLocalDailyWatch,
  writeLocalDailyWatch,
} from "../src/lib/local-daily-watch.ts";

function makeMemoryStorage() {
  const map = new Map();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    key(index) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(k) {
      map.delete(k);
    },
    setItem(k, v) {
      map.set(k, v);
    },
  };
}

test("local daily watch defaults empty, stores locally on explicit opt-in, and clears cleanly in one click", () => {
  const store = makeMemoryStorage();
  assert.equal(readLocalDailyWatch(store), null);

  const saved = writeLocalDailyWatch(
    { dayMaster: "丙", dayMasterElement: "火", birthLabel: "1990-05-15" },
    store,
  );
  assert.ok(saved);
  assert.equal(saved.dayMaster, "丙");
  assert.equal(saved.dayMasterElement, "火");
  assert.ok(store.getItem(LOCAL_DAILY_WATCH_KEY));

  const readBack = readLocalDailyWatch(store);
  assert.deepEqual(readBack, saved);

  clearLocalDailyWatch(store);
  assert.equal(store.getItem(LOCAL_DAILY_WATCH_KEY), null);
  assert.equal(readLocalDailyWatch(store), null);
});

test("dailyWatchOneLiner produces localized daily guidance tailored to day master element and date", () => {
  const d1 = new Date("2026-12-12T10:00:00Z");
  const zhHant = dailyWatchOneLiner({ dayMaster: "丙", dayMasterElement: "火" }, "zh-Hant", d1);
  const zhHans = dailyWatchOneLiner({ dayMaster: "丙", dayMasterElement: "火" }, "zh-Hans", d1);
  const en = dailyWatchOneLiner({ dayMaster: "丙", dayMasterElement: "火" }, "en", d1);
  const wood = dailyWatchOneLiner({ dayMaster: "甲", dayMasterElement: "木" }, "zh-Hant", d1);

  assert.ok(zhHant.length > 8);
  assert.ok(zhHans.length > 8);
  assert.ok(en.length > 15);
  assert.notEqual(zhHant, en);
  assert.notEqual(zhHant, wood);
});
