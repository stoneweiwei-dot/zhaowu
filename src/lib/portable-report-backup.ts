import { sharedBirthFromUnknown } from "@/lib/shared-birth";
import type { AnalysisResult } from "@/lib/bazi/types";
import type { LocalReport } from "@/lib/local-report-history";

const FORMAT = "zhaowu-report-backup-v1";
const ITERATIONS = 600_000;
export const MAX_REPORT_BACKUP_BYTES = 2 * 1024 * 1024;
export const MIN_REPORT_PASSPHRASE_LENGTH = 12;
const encoder = new TextEncoder();
const aad = encoder.encode(FORMAT);
const elements = ["木", "火", "土", "金", "水"];
const readingTexts = ["kind", "directAnswer", "rhythm", "work", "love", "money", "body", "home", "action", "decree", "lastLine"];
const chartTexts = ["dayMaster", "dayMasterElement", "monthBranch", "lunarDate", "civilStamp", "trueSolarStamp", "timezone", "cityLabel", "currentYear", "taiyuan", "minggong", "provenance"];
const pillarTexts = ["key", "label", "gan", "zhi", "ganZhi", "nayin", "shiShenGan", "diShi", "xunKong", "ganElement", "zhiElement"];
const pillarKeys = ["year", "month", "day", "time"];

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
function texts(value: Record<string, unknown>, keys: string[]) {
  return keys.every(key => typeof value[key] === "string");
}
function strings(value: unknown) {
  return Array.isArray(value) && value.every(item => typeof item === "string");
}
function period(value: unknown) {
  const row = record(value);
  return row && typeof row.ganZhi === "string" && typeof row.current === "boolean" &&
    ["startYear", "endYear", "startAge", "endAge"].every(key => Number.isFinite(row[key]));
}
function asLocalReport(value: unknown): LocalReport {
  const row = record(value), result = record(row?.result), chart = record(result?.chart), reading = record(result?.reading);
  const guide = record(reading?.guide), directions = record(guide?.directions), hours = record(guide?.hours);
  const strength = record(chart?.strength), scores = record(chart?.elements), percentages = record(chart?.elementPercents);
  const review = record(chart?.birthTimeReview);
  if (!row || typeof row.savedAt !== "string" || !Number.isFinite(Date.parse(row.savedAt)) ||
      !result || typeof result.id !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(result.id) ||
      !texts(result, ["question", "createdAt"]) || !Number.isFinite(Date.parse(result.createdAt as string)) ||
      !chart || !texts(chart, chartTexts) || !review || !strength || !texts(strength, ["tendency", "summary"]) ||
      !scores || !percentages || !elements.every(e => Number.isFinite(scores[e]) && Number.isFinite(percentages[e])) ||
      !Array.isArray(chart.pillars) || chart.pillars.length !== 4 ||
      !chart.pillars.every((item, index) => {
        const pillar = record(item);
        return pillar && pillar.key === pillarKeys[index] && texts(pillar, pillarTexts) &&
          Array.isArray(pillar.hide) && pillar.hide.every(stem => { const h = record(stem); return h && texts(h, ["gan", "shiShen", "element"]); });
      }) ||
      !strings(chart.useful) || !strings(chart.drain) || !Array.isArray(chart.dayun) || !chart.dayun.every(period) ||
      (chart.currentDayun !== null && !period(chart.currentDayun)) ||
      !reading || !texts(reading, readingTexts) || !guide || typeof guide.pet !== "string" ||
      !strings(guide.colors) || !strings(guide.avoidColors) || !directions || !strings(directions.favor) || !strings(directions.rest) ||
      !hours || !strings(hours.favor) || !strings(hours.drain)) throw new Error("INVALID_REPORT");
  const birth = row.birth === null || row.birth === undefined ? null : sharedBirthFromUnknown(row.birth);
  if (row.birth != null && !birth) throw new Error("INVALID_REPORT");
  return { result: row.result as AnalysisResult, savedAt: row.savedAt, birth };
}

function encode(bytes: Uint8Array) {
  let raw = "";
  for (let offset = 0; offset < bytes.length; offset += 8192) raw += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  return btoa(raw);
}

function decode(value: unknown) {
  if (typeof value !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) throw new Error("INVALID_BACKUP");
  return Uint8Array.from(atob(value), char => char.charCodeAt(0));
}

async function derive(passphrase: string, salt: Uint8Array<ArrayBuffer>) {
  if (passphrase.length < MIN_REPORT_PASSPHRASE_LENGTH || passphrase.length > 256) throw new Error("PASSPHRASE_LENGTH");
  const keyMaterial = await crypto.subtle.importKey("raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", iterations: ITERATIONS, salt }, keyMaterial,
    { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function encryptReportBackup(report: LocalReport, passphrase: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = encoder.encode(JSON.stringify(asLocalReport(report)));
  if (plaintext.length > Math.floor(MAX_REPORT_BACKUP_BYTES * 0.7)) throw new Error("BACKUP_TOO_LARGE");
  const key = await derive(passphrase, salt);
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: aad }, key, plaintext);
  return JSON.stringify({ format: FORMAT, salt: encode(salt), iv: encode(iv), data: encode(new Uint8Array(encrypted)) });
}

export async function decryptReportBackup(file: string, passphrase: string): Promise<LocalReport> {
  if (!file.length || file.length > MAX_REPORT_BACKUP_BYTES) throw new Error("INVALID_BACKUP");
  const envelope = record(JSON.parse(file));
  if (envelope?.format !== FORMAT) throw new Error("INVALID_BACKUP");
  const salt = decode(envelope.salt), iv = decode(envelope.iv), data = decode(envelope.data);
  if (salt.length !== 16 || iv.length !== 12 || data.length <= 16) throw new Error("INVALID_BACKUP");
  const key = await derive(passphrase, salt);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: aad }, key, data);
  return asLocalReport(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(plain)));
}
