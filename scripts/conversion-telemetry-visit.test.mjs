import test from "node:test";
import assert from "node:assert/strict";

const { trackConversion, visitProperties } = await import("../src/lib/observability/conversion-telemetry.ts");

test("zhaowu_visit sends only the landing path, referring host and allowed campaign tags", () => {
  const url = new URL("https://zhao-wu.com/palm?session_id=secret&utm_source=News&utm_medium=" + "a".repeat(50) + "#secret");
  const calls = [];
  globalThis.fetch = (...args) => { calls.push(args); return Promise.resolve(); };
  globalThis.window = { location: url, fetch: globalThis.fetch, sessionStorage: { getItem: () => "test", setItem() {} } };
  const visit = visitProperties(url, "https://example.org/private?token=secret#secret", "en");
  assert.deepEqual(visit, { landing_path: "/palm", locale: "en", referrer_host: "example.org", utm_source: "news", utm_medium: "a".repeat(40) });
  const keys = ["birth", "birthdata", "birth_data", "name", "Email", "session_id", "access_key", "client_reference_id", "report_id"];
  trackConversion("zhaowu_visit", { ...visit, ...Object.fromEntries(keys.map((key) => [key, "secret"])) });
  assert.equal(calls.length, 1);
  const payload = JSON.parse(calls[0][1].body);
  assert.equal(payload.event, "zhaowu_visit");
  for (const key of keys) assert.ok(!(key in payload.properties), `${key} must be filtered`);
  assert.ok(!JSON.stringify(payload).includes("secret"));
});

test("visit omits malformed campaign tags and defaults an absent referrer to direct", () => {
  assert.deepEqual(
    visitProperties(new URL("https://zhao-wu.com/?utm_medium=user@example.org"), "", "en"),
    { landing_path: "/", locale: "en", referrer_host: "direct" },
  );
});
