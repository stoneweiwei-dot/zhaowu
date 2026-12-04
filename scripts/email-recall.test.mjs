import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import Module, { createRequire } from "node:module";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { transformSync } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { emailRecallEnabled, recallEmail, systems } from "../supabase/functions/_shared/recall-email-templates.ts";

for (const day of [1,3,7]) for (const locale of ["zh-Hant","en"]) {
  test(`day ${day}, ${locale}`, () => {
    for (const [system,[route]] of Object.entries(systems)) {
      const unsub = "https://example.test/unsubscribe";
      const mail = recallEmail(day,locale,system,unsub);
      for (const format of [mail.text,mail.html]) {
        for (const link of [unsub,"https://zhao-wu.com/sample-report","https://zhao-wu.com"+route]) assert.ok(format.includes(link));
        assert.doesNotMatch(mail.subject + format,/折扣|優惠碼|coupon|discount|promo|(?:A|US)?\$\s*\d/i);
      }
    }
  });
}
test("both sender settings are required",() => {
  for (const env of [{},{EMAIL_FROM:"from"},{RESEND_API_KEY:"key"}]) assert.equal(emailRecallEnabled(env),false);
  assert.equal(emailRecallEnabled({EMAIL_FROM:"from",RESEND_API_KEY:"key"}),true);
});

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
function fixture(path,source) {
  const filename = resolve(path);
  const mod = new Module(filename);
  mod.filename = filename;
  mod.paths = Module._nodeModulePaths(resolve("."));
  mod._compile(transformSync(source,{loader:"tsx",jsx:"automatic",format:"cjs"}).code,filename);
  return mod.exports;
}
test("disabled summary exactly matches origin/main",() => {
  const path = "src/components/free-summary-email.tsx";
  const baseline = execFileSync("git",["show","origin/main:"+path],{encoding:"utf8"});
  const original = fixture(path,baseline).FreeSummaryEmail;
  const current = require("../"+path).FreeSummaryEmail;
  for (const locale of ["zh-Hant","zh-Hans","en"]) {
    const render = Component => renderToStaticMarkup(React.createElement(Component,{locale}));
    assert.equal(render(current),render(original));
    assert.match(render(current),/data-free-summary-email/);
    assert.doesNotMatch(render(current),/data-email-recall/);
  }
});
test("resolved quick access has no opt-in before status is enabled",() => {
  const path = "src/components/report-access-gate.tsx";
  const source = readFileSync(path,"utf8").replace('useState<ReportAccessLevel>("none")','useState<ReportAccessLevel>("quick")')
    .replace("const [checking, setChecking] = useState(true)","const [checking, setChecking] = useState(false)");
  const {ReportAccessGate} = fixture(path,source);
  const markup = renderToStaticMarkup(React.createElement(ReportAccessGate,{system:"ziwei",locale:"en",quick:"Quick fixture",full:"Full"}));
  assert.match(markup,/data-report-access="quick"/);
  assert.doesNotMatch(markup,/data-email-recall/);
});
