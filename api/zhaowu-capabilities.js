import { jsonResponse } from "../lib/mingshu-client.js";
import {
  SOURCE_KINDS,
  ZHAOWU_ENGINE_VERSION,
  ZHAOWU_INSTRUCTION_SOURCE,
  ZHAOWU_INSTRUCTION_VERSION,
  ZHAOWU_RELEASE,
} from "../lib/zhaowu-verification.js";
import { ZHAOWU_BUILD_RELEASE } from "../lib/release-id.js";

function headerValue(req, name) {
  const headers = req?.headers;
  if (!headers) return "";
  if (typeof headers.get === "function") return String(headers.get(name) ?? "");
  const raw = headers[name] ?? headers[name.toLowerCase()];
  return String(Array.isArray(raw) ? raw[0] : raw ?? "");
}

function decodeHeader(value) {
  if (!value) return "";
  try { return decodeURIComponent(value); } catch { return value; }
}

function numberOrNull(value) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function queryValue(req, name) {
  const direct = req?.query?.[name];
  if (direct !== undefined) return Array.isArray(direct) ? direct[0] : direct;
  try {
    const url = new URL(req?.url || "", "https://zhaowu.local");
    return url.searchParams.get(name) || "";
  } catch {
    return "";
  }
}

function visitorLocation(req) {
  return {
    ok: true,
    source: "ip",
    accuracy: "coarse",
    city: decodeHeader(headerValue(req, "x-vercel-ip-city")),
    country: headerValue(req, "x-vercel-ip-country"),
    region: headerValue(req, "x-vercel-ip-country-region"),
    postalCode: headerValue(req, "x-vercel-ip-postal-code"),
    latitude: numberOrNull(headerValue(req, "x-vercel-ip-latitude")),
    longitude: numberOrNull(headerValue(req, "x-vercel-ip-longitude")),
    timezone: decodeHeader(headerValue(req, "x-vercel-ip-timezone")),
  };
}

export default async function handler(req, res) {
  if ((req.method || "GET") !== "GET") {
    return jsonResponse(res, 405, { ok: false, error: { code: "METHOD_NOT_ALLOWED" } });
  }
  if (queryValue(req, "mode") === "visitor-hemisphere") {
    const latitude = numberOrNull(headerValue(req, "x-vercel-ip-latitude"));
    const hemisphere = latitude === null || Math.abs(latitude) < 1 || Math.abs(latitude) > 90 ? "unknown" : latitude < 0 ? "south" : "north";
    return jsonResponse(res, 200, { hemisphere });
  }
  if (queryValue(req, "mode") === "visitor-location") {
    return jsonResponse(res, 200, visitorLocation(req));
  }
  return jsonResponse(res, 200, {
    ok: true,
    apiVersion: "1",
    release: ZHAOWU_BUILD_RELEASE,
    ledgerRelease: ZHAOWU_RELEASE,
    engine: {
      name: "Zhaowu BaZi",
      version: ZHAOWU_ENGINE_VERSION,
      calculationTruth: "STONE ZiPing R6.2.1",
      instructionVersion: ZHAOWU_INSTRUCTION_VERSION,
      instructionSource: ZHAOWU_INSTRUCTION_SOURCE,
    },
    sourceKinds: SOURCE_KINDS,
    capabilities: {
      bazi: {
        trueSolarTime: true,
        unknownBirthTime: "supported-with-degraded-judgment",
        evidenceLabels: true,
        chartFingerprint: true,
        externalCrossCheck: true,
      },
      verification: {
        mingshu: "optional-side-channel",
        sideChannelOverridesCalculationTruth: false,
      },
    },
    endpoints: {
      capabilities: "/api/zhaowu-capabilities",
      visitorLocation: "/api/zhaowu-capabilities?mode=visitor-location",
      doctor: "/api/zhaowu-doctor",
      mingshuDoctor: "/api/mingshu-doctor",
      mingshuLocations: "/api/mingshu-locations",
      mingshuChart: "/api/mingshu-chart",
      mingshuCompare: "/api/mingshu-compare",
    },
    privacy: {
      discoverySendsBirthData: false,
      comparisonStored: false,
      externalBirthDataRequiresOwnerAction: true,
    },
  });
}
