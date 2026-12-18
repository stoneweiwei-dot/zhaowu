import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ownerLoginHandler from "../api/owner-login.js";

test("minimal admin console supports legacy query fallback without broken tabs", () => {
  const account = readFileSync(new URL("../src/routes/account.tsx", import.meta.url), "utf8");
  assert.match(account, /resolveLegacyConsoleView/);
  assert.match(account, /if \(requested === "promo"\) return \{ view: "reports", reportsSub: "promo" \}/);
  assert.match(account, /if \(requested === "themes"\) return \{ view: "settings", settingsSub: "themes" \}/);
  assert.match(account, /if \(requested === "devices"\) return \{ view: "settings", settingsSub: "devices" \}/);
});

test("owner-login enforces per-IP brute-force rate limit using cf-connecting-ip", async () => {
  const ip = "203.0.113.77";
  const makeReq = () => ({
    method: "POST",
    headers: {
      host: "zhao-wu.com",
      origin: "https://zhao-wu.com",
      "cf-connecting-ip": ip,
    },
    body: { email: "wrong@example.com", secret: "wrong-secret" },
  });

  for (let i = 0; i < 8; i++) {
    const res = await ownerLoginHandler(makeReq());
    assert.equal(res.status, 401);
  }
  const limited = await ownerLoginHandler(makeReq());
  assert.equal(limited.status, 429);
  const body = await limited.json();
  assert.equal(body.error, "RATE_LIMITED");
  assert.ok(Number(limited.headers.get("Retry-After")) >= 1);
});
