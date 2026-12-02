import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { stoneMark } from "../src/lib/stone-mark.ts";

test("stoneMark uses localized credit on non-Chinese locales", () => {
  assert.equal(stoneMark("zh-Hant"), "STONE 原創");
  assert.equal(stoneMark("zh-Hans"), "STONE 原创");
  for (const locale of ["en", "ja", "ko", "hi", "th", "id", "vi", "fil"]) {
    assert.equal(stoneMark(locale), "STONE ORIGINAL");
  }
});

test("th/hepan route meta does not leak Chinese characters", () => {
  const meta = JSON.parse(readFileSync(new URL("../src/lib/route-meta.json", import.meta.url), "utf8"));
  const thHepan = meta.routes["/hepan"].th;
  assert.doesNotMatch(thHepan.title, /[\u4e00-\u9fff]/);
  assert.doesNotMatch(thHepan.description, /[\u4e00-\u9fff]/);
});

test("login form includes accessible client-side validation attributes", () => {
  const login = readFileSync(new URL("../src/routes/login.tsx", import.meta.url), "utf8");
  assert.match(login, /<form noValidate onSubmit=\{onOwnerSubmit\}/);
  assert.match(login, /aria-invalid=/);
  assert.match(login, /aria-describedby=/);
  assert.match(login, /id="owner-login-error"/);
});
