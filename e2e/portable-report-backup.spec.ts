import { expect, test, type BrowserContext } from "@playwright/test";
import { analyzeLife } from "../src/lib/actions";

const PASS = "local-test-portable-514";
const SESSION = "cs_live_FIXTUREONLYPORTABLE514";
const birth = {
  year: 1995, month: 6, day: 15, hour: 12, minute: 0, timeUnknown: true,
  gender: "unspecified", relation: "unset", ziPolicy: "midnight", useTrueSolar: true, liveCity: null,
  city: {name:"臺北",country:"臺灣",display:"臺北，臺灣",latitude:25.033,longitude:121.5654,timezone:"Asia/Taipei"},
} as const;

async function offline(context: BrowserContext, language = "zh-Hant") {
  await context.addInitScript(({ session, language }) => {
    if (location.hostname !== "127.0.0.1") return;
    localStorage.setItem("zhaowu.display-language", language);
    localStorage.setItem("zhaowu.intro.seen.public.v1", "1");
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : String(input), location.href);
      const fake = (value: unknown) => new Response(JSON.stringify(value), { headers: { "Content-Type": "application/json" } });
      if (url.pathname.includes("/api/owner-session")) return fake({ authenticated: false });
      if (url.pathname.endsWith("/stripe-checkout")) return fake(url.searchParams.get("session_id") === session
        ? { ok: true, paid: true, system: "bazi", product: "system", live: true, createdAt: "2026-12-09T01:00:00Z" }
        : { ok: true, paid: false });
      if (url.origin !== location.origin || url.pathname.includes("/functions/v1/") || url.pathname.includes("/rest/v1/")) {
        return fake({ ok: false, paid: false });
      }
      return original(input, init);
    };
  }, { session: SESSION, language });
  await context.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
}

test("new WebKit device restores the exact report; purchase is rechecked separately", async ({ browser }, info) => {
  test.skip(!info.project.use.baseURL || new URL(info.project.use.baseURL).hostname !== "127.0.0.1", "Checkout fixture must only run on loopback.");
  const result = await analyzeLife({ data: { ...birth, question: "QA-PORTABLE-514", locale: "zh-Hant" } });
  const row = JSON.parse(JSON.stringify({ result, birth, savedAt: result.createdAt }));
  const a = await browser.newContext({ ...info.project.use, acceptDownloads: true });
  const b = await browser.newContext({ ...info.project.use, acceptDownloads: true });
  try {
    await offline(a);
    await offline(b);
    await a.addInitScript(({ row, session }) => {
      localStorage.setItem("zhaowu.report-history.v1", JSON.stringify([row]));
      localStorage.setItem("zhaowu.report-access-sessions.v1", JSON.stringify([session]));
    }, { row, session: SESSION });
    const original = await a.newPage();
    await original.goto("/history/");
    await original.locator("[data-portable-report-backup] summary").click();
    await original.getByRole("button", { name: "下載加密備份" }).click();
    await original.getByLabel("備份密碼", { exact: true }).fill(PASS);
    await original.getByLabel("確認備份密碼").fill(PASS);
    const downloading = original.waitForEvent("download");
    await original.getByRole("button", { name: "加密並下載" }).click();
    const backup = await downloading;
    const path = info.outputPath("encrypted-backup.zwb");
    await backup.saveAs(path);

    const fresh = await b.newPage();
    await fresh.goto("/history/");
    await expect(fresh.getByText("還沒有報告")).toBeVisible();
    await fresh.locator("[data-portable-report-backup] summary").click();
    await fresh.getByLabel("備份檔案").setInputFiles(path);
    await fresh.getByLabel("備份密碼", { exact: true }).fill("another-invalid-phrase");
    await fresh.getByRole("button", { name: "解密並匯入" }).click();
    await expect(fresh.getByRole("alert").filter({hasText:"請核對備份檔與密碼"})).toBeVisible();
    await expect(fresh.getByText("還沒有報告")).toBeVisible();
    await fresh.getByLabel("備份密碼", { exact: true }).fill(PASS);
    await fresh.getByRole("button", { name: "解密並匯入" }).click();
    await expect(fresh.getByRole("status").filter({hasText:"原命書已匯入"})).toBeVisible();
    const restored = await fresh.evaluate(() => ({
      row: JSON.parse(localStorage.getItem("zhaowu.report-history.v1") || "[]")[0],
      payment: localStorage.getItem("zhaowu.report-access-sessions.v1"),
    }));
    expect(restored.row).toEqual(row);
    expect(restored.payment).toBeNull();

    await fresh.getByRole("button", { name: "下載加密備份" }).click();
    await fresh.getByLabel("備份密碼", { exact: true }).fill(PASS);
    await fresh.getByLabel("確認備份密碼").fill(PASS);
    await fresh.getByRole("button", { name: "加密並下載" }).click();
    await expect(fresh.getByRole("alert").filter({hasText:"尚未確認這台裝置的付費權益"})).toBeVisible();
    await fresh.getByRole("button", { name: "閱讀報告", exact: true }).click();
    await expect(fresh.locator("[data-follow-up-locked]")).toBeVisible({timeout:15000});
    await fresh.goto(`/?checkout=success&session_id=${SESSION}`);
    await expect.poll(() => fresh.evaluate(() => location.search)).not.toContain("session_id");
    await fresh.goto(`/?report=${result.id}#report`);
    await expect(fresh.locator("[data-answer-detail]")).toBeVisible({timeout:18000});
    await expect(fresh.locator("[data-follow-up-locked]")).toHaveCount(0);
    await expect(fresh.getByRole("heading", { name: result.question, exact: true })).toBeVisible();
    await expect(fresh.locator("[data-destiny-unlock-gate]")).toContainText("已解鎖");
    expect(await fresh.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  } finally {
    await a.close();
    await b.close();
  }
});


test("the recovery controls fit and use all three customer languages", async ({ browser }, info) => {
  test.skip(!info.project.use.baseURL || new URL(info.project.use.baseURL).hostname !== "127.0.0.1", "Checkout fixture must only run on loopback.");
  for (const [locale, title, button] of [
    ["zh-Hant", "換裝置：備份與匯入命書", "解密並匯入"],
    ["zh-Hans", "换设备：备份与导入命书", "解密并导入"],
    ["en", "Move a report to another device", "Decrypt and restore"],
  ]) {
    const context = await browser.newContext({ ...info.project.use });
    try {
      await offline(context, locale);
      const page = await context.newPage();
      await page.goto("/history/");
      await page.locator("[data-portable-report-backup] summary").filter({hasText:title}).click();
      await expect(page.getByRole("button", { name: button, exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    } finally {
      await context.close();
    }
  }
});
