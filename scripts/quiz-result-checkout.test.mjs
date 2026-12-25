import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("quiz-result single tier A$14.90 is wired end to end", () => {
  const access = read("src/lib/report-access.ts");
  assert.match(access, /QUIZ_RESULT_PRODUCT_ID = "quiz-result"/);
  assert.match(access, /A\$14\.90/);
  assert.match(access, /plink_1UqNCWFAzopdCCaxvG7nYSPM/);
  assert.match(access, /capability/);
  assert.match(access, /QUIZ_PAYMENT_NOT_READY/);
  const webhook = read("supabase/functions/stripe-webhook/index.ts");
  assert.match(webhook, /plink_1UqNCWFAzopdCCaxvG7nYSPM: \{ product: "quiz-result", system: null, amount: 1490, amounts: \{ aud: 1490, usd: \[\] \} \}/);
  const checkout = read("supabase/functions/stripe-checkout/index.ts");
  assert.match(checkout, /capability.*quiz-result/s);
  assert.match(checkout, /neq\("product_id", "quiz-result"\)/);
  const migration = read("supabase/migrations/20261225123000_quiz_result_entitlement.sql");
  assert.match(migration, /'quiz-result' and currency = 'aud' and amount_cents in \(0, 1490\)/);
  assert.match(migration, /report_purchase_product_scope_check/);
});

test("every quiz route gates only the deep section", () => {
  for (const [path, id] of [
    ["src/routes/fun-tests.tsx", "animal"],
    ["src/routes/fun-tests.tsx", "element"],
    ["src/routes/quiz.six-realms.tsx", "six-realms"],
    ["src/routes/quiz.five-element-overdrive.tsx", "five-element-overdrive"],
    ["src/routes/quiz.divine-affinity.tsx", "divine-affinity"],
    ["src/routes/quiz.cultivation-destiny.tsx", "cultivation-destiny"],
  ]) {
    assert.match(read(path), new RegExp(`QuizPaywall quizId="${id}"`), `${path} ${id}`);
  }
  const paywall = read("src/components/quiz-paywall.tsx");
  assert.match(paywall, /PurchaseConsent/);
  assert.match(paywall, /quiz_paywall_viewed/);
  assert.match(read("src/lib/observability/conversion-telemetry.ts"), /quiz_result_unlocked/);
});

test("share card keeps watermark and share tracking", () => {
  assert.match(read("src/lib/quiz-share-card.ts"), /marks: \{ site: "zhao-wu\.com", original: "STONE 原創" \}/);
  assert.match(read("src/components/quiz-share-button.tsx"), /quiz_shared/);
});
