import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeLife } from "../src/lib/actions.ts";
import { decryptReportBackup, encryptReportBackup } from "../src/lib/portable-report-backup.ts";
import { readLocalReports, restoreLocalReport } from "../src/lib/local-report-history.ts";

const passphrase = "合成測試-QA-long-passphrase";
const birth = {
  year: 1995, month: 6, day: 15, hour: 12, minute: 0, timeUnknown: true,
  gender: "unspecified", relation: "unset", ziPolicy: "midnight", useTrueSolar: true, liveCity: null,
  city: {name:"臺北",country:"臺灣",display:"臺北，臺灣",latitude:25.033,longitude:121.5654,timezone:"Asia/Taipei"},
};
const result = await analyzeLife({ data: {...birth, question:"QA-PORTABLE-514", locale:"zh-Hant"} });
const row = {result, birth, savedAt: result.createdAt, cloudSaved: true};

function memoryStorage() {
  const map = new Map();
  return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key) };
}

test("two clean storage contexts restore the exact original result and birth data without payment credentials", async () => {
  const backup = await encryptReportBackup({...row, accessKey:"FAKE-ACCESS-EXCLUDE", session_id:"FAKE-STRIPE-EXCLUDE"}, passphrase);
  assert.ok(!backup.includes(result.question));
  assert.ok(!backup.includes(passphrase));
  assert.notEqual(backup, await encryptReportBackup(row, passphrase));
  const restored = await decryptReportBackup(backup, passphrase);
  assert.deepEqual(restored, JSON.parse(JSON.stringify({result, birth, savedAt: row.savedAt})));
  const dest = memoryStorage();
  assert.equal(restoreLocalReport(restored, dest), "restored");
  assert.equal(restoreLocalReport({...restored, result:{...result,question:"forged replacement"}}, dest), "exists");
  assert.deepEqual(readLocalReports(dest), [restored]);
  assert.equal(dest.getItem("zhaowu.report-access-key.v1"), null);
  assert.equal(dest.getItem("zhaowu.report-access-sessions.v1"), null);
});

test("invalid backup, wrong passphrase, modified ciphertext and failed storage do not restore", async () => {
  const backup = await encryptReportBackup(row, passphrase);
  await assert.rejects(decryptReportBackup(backup, "This is a wrong passphrase"));
  const envelope = JSON.parse(backup);
  envelope.data = (envelope.data[0] === "A" ? "B" : "A") + envelope.data.slice(1);
  await assert.rejects(decryptReportBackup(JSON.stringify(envelope), passphrase));
  await assert.rejects(decryptReportBackup('{}', passphrase));
  await assert.rejects(encryptReportBackup({...row, result:{...result, chart:{}}}, passphrase));
  const dest = memoryStorage();
  dest.setItem = () => { throw new Error("quota"); };
  assert.equal(restoreLocalReport(row, dest), "unavailable");
  assert.deepEqual(readLocalReports(dest), []);
});
