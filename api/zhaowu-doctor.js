import { fetchMingshuJson, jsonResponse, mingshuOrigin } from "../lib/mingshu-client.js";
import { ZHAOWU_ENGINE_VERSION, ZHAOWU_INSTRUCTION_SOURCE, ZHAOWU_INSTRUCTION_VERSION, ZHAOWU_RELEASE } from "../lib/zhaowu-verification.js";
import { ZHAOWU_BUILD_RELEASE } from "../lib/release-id.js";

export default async function handler(req, res) {
  const url = String(req.url || "");
  if ((req.method || "GET") === "POST" && url.includes("csp-report")) {
    const headers = { "Cache-Control": "no-store" };
    if (res && typeof res.writeHead === "function") {
      res.writeHead(204, headers);
      res.end();
      return;
    }
    return new Response(null, { status: 204, headers });
  }
  if ((req.method || "GET") !== "GET") {
    return jsonResponse(res, 405, { ok: false, error: { code: "METHOD_NOT_ALLOWED" } });
  }

  const result = await fetchMingshuJson("/api/v1/capabilities", { timeoutMs: 8000 });
  const mingshuReachable = Boolean(result.okHttp && result.json && result.json.ok !== false);

  return jsonResponse(res, 200, {
    ok: true,
    release: ZHAOWU_BUILD_RELEASE,
    ledgerRelease: ZHAOWU_RELEASE,
    local: {
      status: "reachable",
      engineVersion: ZHAOWU_ENGINE_VERSION,
      instructionVersion: ZHAOWU_INSTRUCTION_VERSION,
      instructionSource: ZHAOWU_INSTRUCTION_SOURCE,
      calculationTruthReady: true,
    },
    sideChannels: {
      mingshu: {
        required: false,
        status: mingshuReachable ? "reachable" : "failed",
        origin: mingshuOrigin(),
        apiVersion: result.json?.apiVersion ?? null,
        error: mingshuReachable ? null : (result.json?.error ?? { code: "CONNECTION_FAILED" }),
      },
    },
    safeguards: {
      failOpen: true,
      sideChannelOverridesCalculationTruth: false,
      birthDataSentByDoctor: false,
    },
  });
}
