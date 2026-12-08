#!/usr/bin/env node
/**
 * Deterministic daily Sydney sky observation generator (#1017).
 *
 * - Uses the repository's approved self-hosted astronomy-engine bundle
 *   (`public/vendor/astronomy-engine-2.1.19.browser.min.js`) to compute
 *   verifiable Sydney (`Australia/Sydney`, -33.8688, 151.2093) Moon and
 *   planetary rise/set/transit times and meridian-transit illumination.
 * - Produces identical numerical values across `zh-Hant`, `zh-Hans`, and `en`.
 * - Idempotent & non-destructive: if `OBSERVATIONS` in
 *   `src/components/daily-sky-observation.tsx` already contains the target
 *   date, it exits 0 without overwriting curated/BoM-verified records unless
 *   `--force` is explicitly passed.
 * - Never fabricates S/A major planetary events, JPL Horizons verification,
 *   or unverified weather/light-pollution readings: unverified layers are
 *   explicitly marked as "資料暫缺" / "资料暂缺" / "Data unavailable".
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { sydneyDate as sydneyDateString } from "../src/lib/daily-sky-date.ts";
import { buildDailySkySnapshot as computeDailySkySnapshot } from "../src/lib/daily-sky-ephemeris.ts";

export { sydneyDateString };

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ENGINE_PATH = join(ROOT, "public/vendor/astronomy-engine-2.1.19.browser.min.js");
const COMPONENT_PATH = join(ROOT, "src/components/daily-sky-observation.tsx");
export function loadAstronomyEngine() {
  const code = readFileSync(ENGINE_PATH, "utf8");
  const ctx = { window: {}, globalThis: {}, Date, Math, Number, Error };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const engine = ctx.Astronomy || ctx.window.Astronomy;
  if (!engine) throw new Error("Failed to load self-hosted Astronomy Engine");
  return engine;
}

export function buildDailySkySnapshot(dateStr) {
  return computeDailySkySnapshot(dateStr, loadAstronomyEngine(), sydneyDateString);
}

export function upsertObservationSource(sourceText, snapshot, { force = false } = {}) {
  const existingPattern = new RegExp(`date:\\s*"${snapshot.date}"`);
  if (existingPattern.test(sourceText) && !force) {
    return { updated: false, content: sourceText, reason: `Snapshot for ${snapshot.date} already exists` };
  }
  const serialized = `  {\n    date: ${JSON.stringify(snapshot.date)},\n    moon: {\n      "zh-Hant": ${JSON.stringify(snapshot.moon["zh-Hant"])},\n      "zh-Hans": ${JSON.stringify(snapshot.moon["zh-Hans"])},\n      en: ${JSON.stringify(snapshot.moon.en)}\n    },\n    planets: {\n      "zh-Hant": ${JSON.stringify(snapshot.planets["zh-Hant"])},\n      "zh-Hans": ${JSON.stringify(snapshot.planets["zh-Hans"])},\n      en: ${JSON.stringify(snapshot.planets.en)}\n    },\n    events: {\n      "zh-Hant": ${JSON.stringify(snapshot.events["zh-Hant"])},\n      "zh-Hans": ${JSON.stringify(snapshot.events["zh-Hans"])},\n      en: ${JSON.stringify(snapshot.events.en)}\n    },\n    weather: {\n      "zh-Hant": ${JSON.stringify(snapshot.weather["zh-Hant"])},\n      "zh-Hans": ${JSON.stringify(snapshot.weather["zh-Hans"])},\n      en: ${JSON.stringify(snapshot.weather.en)}\n    },\n    sources: [\n${snapshot.sources.map((s) => `      { title: ${JSON.stringify(s.title)}, url: ${JSON.stringify(s.url)} }`).join(",\n")}\n    ]\n  }`;

  // Find first record with a later date to maintain ascending chronological order
  const dateRegex = /\{\s*date:\s*"(\d{4}-\d{2}-\d{2})"/g;
  let match;
  let insertIndex = -1;
  while ((match = dateRegex.exec(sourceText)) !== null) {
    if (match[1] > snapshot.date) {
      insertIndex = match.index;
      break;
    }
  }

  if (insertIndex !== -1) {
    const nextContent = `${sourceText.slice(0, insertIndex)}${serialized},\n${sourceText.slice(insertIndex)}`;
    return { updated: true, content: nextContent, reason: `Inserted snapshot for ${snapshot.date} in chronological order` };
  }

  const marker = "\n];\n\nconst UI:";
  const idx = sourceText.indexOf(marker);
  if (idx === -1) {
    throw new Error("OBSERVATIONS array closing marker not found in daily-sky-observation.tsx");
  }
  const nextContent = `${sourceText.slice(0, idx)},\n${serialized}${sourceText.slice(idx)}`;
  return { updated: true, content: nextContent, reason: `Appended snapshot for ${snapshot.date}` };
}

const isCli = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isCli) {
  const dateArg = process.argv.find((a) => a.startsWith("--date="))?.slice(7);
  const rangeArg = process.argv.find((a) => a.startsWith("--range="))?.slice(8);
  const dryRun = process.argv.includes("--dry-run");
  const force = process.argv.includes("--force");

  let targetDates = [];
  if (rangeArg && rangeArg.includes("..")) {
    const [startStr, endStr] = rangeArg.split("..");
    const cur = new Date(`${startStr}T00:00:00Z`);
    const end = new Date(`${endStr}T00:00:00Z`);
    while (cur <= end) {
      targetDates.push(cur.toISOString().slice(0, 10));
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
  } else if (dateArg) {
    targetDates = [dateArg];
  } else {
    targetDates = [sydneyDateString(new Date())];
  }

  let content = readFileSync(COMPONENT_PATH, "utf8");
  for (const date of targetDates) {
    const snapshot = buildDailySkySnapshot(date);
    const result = upsertObservationSource(content, snapshot, { force });
    if (result.updated) {
      content = result.content;
    }
    console.log(`[generate-daily-sky-observation] ${date}: ${result.reason}${dryRun ? " (dry-run)" : ""}`);
  }
  if (!dryRun) {
    writeFileSync(COMPONENT_PATH, content, "utf8");
  }
}
