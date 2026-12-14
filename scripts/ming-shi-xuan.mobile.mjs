// Usage: node scripts/ming-shi-xuan.mobile.mjs [http://127.0.0.1:48329 | https://zhao-wu.com]
import { strict as assert } from "node:assert";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { devices, webkit, chromium } from "playwright";

const origin = new URL(process.argv[2] || "http://127.0.0.1:48329").origin;
assert(["http://127.0.0.1:48329", "https://zhao-wu.com"].includes(origin));
const evidence =
  process.env.MSX_EVIDENCE || join(tmpdir(), "ming-shi-xuan-checks");
mkdirSync(evidence, { recursive: true });
const rows = [];
const locales = ["zh-Hant", "zh-Hans", "en"];
const prefix = ["", "/zh-hans", "/en"];
const route = "/ming-shi-xuan/";
const release = (
  await (await fetch(origin + "/release.json", { cache: "no-store" })).json()
).release;
if (process.env.MSX_SHA) assert.equal(release, process.env.MSX_SHA);
async function check(browser, engine, width, i) {
  const lang = locales[i];
  const key = [engine, width, lang].join("-");
  const ctx = await browser.newContext({
    ...devices["iPhone 13"],
    locale: ["zh-TW", "zh-CN", "en-AU"][i],
    timezoneId: "Australia/Sydney",
    viewport: { width, height: width === 320 ? 568 : 844 },
    deviceScaleFactor: 1,
    acceptDownloads: true,
    reducedMotion: width === 320 ? "reduce" : "no-preference",
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(14000);
  const errors = [],
    requests = [],
    failures = [];
  const action = (a) => p.locator('[data-act="' + a + '"]').first();
  const tap = (a) => action(a).tap();
  const checkScreen = async (name) => {
    await p.evaluate(() =>
      Promise.all(
        [...document.images]
          .filter((x) => x.loading !== "lazy")
          .map((x) => x.decode().catch(() => {})),
      ),
    );
    const state = await p.evaluate(() => ({
      extra: document.documentElement.scrollWidth - innerWidth,
      broken: [
        ...document.querySelectorAll("#app img,[data-ming-shi-xuan-link] img"),
      ]
        .filter((x) => !x.naturalWidth)
        .map((x) => x.getAttribute("data-art") || x.alt),
      small: [
        ...document.querySelectorAll(
          "#app button,#app select,#app input,#app summary,[data-ming-shi-xuan-link]",
        ),
      ]
        .filter(
          (x) => x.offsetHeight && Math.min(x.offsetWidth, x.offsetHeight) < 44,
        )
        .map((x) => x.textContent.slice(0, 25)),
    }));
    assert.deepEqual(
      state,
      { extra: 0, broken: [], small: [] },
      name + " " + JSON.stringify(state),
    );
    if (engine === "webkit")
      await p.screenshot({
        path: join(evidence, key + "-" + name + ".png"),
        fullPage: true,
      });
  };
  const downloadable = async (a, ext) => {
    const [d] = await Promise.all([p.waitForEvent("download"), tap(a)]);
    assert.equal(await d.failure(), null);
    const data = readFileSync(await d.path());
    if (ext === "png") {
      assert.equal(data.subarray(1, 4).toString(), "PNG");
      assert.equal(data.readUInt32BE(16), 900);
    } else {
      const body = data.toString();
      assert(!body.includes("<script"));
      const reader = await ctx.newPage();
      await reader.setContent(body);
      assert.equal(await reader.locator(".leaf:visible").count(), 3);
      assert.equal(await reader.locator(".cycles div").count(), 8);
      assert.equal(await reader.locator('img[src^="data:image/"]').count(), 2);
      assert(
        await reader.evaluate(() =>
          [...document.images].every((x) => x.naturalWidth > 0),
        ),
      );
      assert.equal(
        await reader.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        0,
      );
      await reader.close();
    }
  };
  try {
    p.on("pageerror", (e) => errors.push(e.message.slice(0, 150)));
    p.on("response", (res) => {
      if (res.url().startsWith(origin + "/assets/") && res.status() >= 400)
        failures.push(res.url());
    });
    const gateway = width === 390 ? "/pricing/" : "/sample-report/";
    const gatewayURL = origin + prefix[i] + gateway;
    const res = await p.goto(gatewayURL, { waitUntil: "domcontentloaded" });
    assert.equal(res.status(), 200);
    const link = p.locator("[data-ming-shi-xuan-link]");
    await link.waitFor();
    assert.equal(await link.getAttribute("href"), route + "?lang=" + lang);
    if (width === 390) {
      assert.equal(await p.locator("[data-pricing-card]").count(), 7);
      const amounts = await p
        .locator("[data-pricing-amount]")
        .allTextContents();
      assert.deepEqual(amounts, [
        "A$24.90",
        "A$24.90",
        ...Array(5).fill("A$14.90"),
      ]);
    } else
      assert.equal(
        await p
          .locator("[data-sample-report-page] [data-sample-access-note]")
          .count(),
        1,
      );
    await checkScreen("entry");
    await link.tap();
    await p.waitForURL(origin + route + "?lang=" + lang);
    await action("sample").waitFor();
    assert.equal(await p.locator("html").getAttribute("lang"), lang);
    assert.equal(
      await p.locator("meta[name=zhaowu-release]").getAttribute("content"),
      release,
    );
    await checkScreen("birth");
    p.on("request", (req) => {
      const url = new URL(req.url());
      if (
        req.resourceType() === "image" &&
        url.protocol === "blob:" &&
        url.origin === origin
      )
        return;
      if (
        req.method() !== "GET" ||
        !["image", "font", "stylesheet"].includes(req.resourceType()) ||
        url.origin !== origin ||
        url.search
      )
        requests.push([
          req.method(),
          req.resourceType(),
          url.pathname.slice(0, 100) + (url.search ? "?" : ""),
        ]);
    });
    await p.fill("[name=date]", "1995-04-16");
    await p.fill("[name=time]", "09:30");
    await p.selectOption("[name=city]", "17");
    await p.selectOption("[name=gender]", "female");
    await p.locator("form button.primary").tap();
    const free = await p.locator(".trio p").allInnerTexts();
    assert.equal(free.length, 3);
    assert.deepEqual(
      await p.locator(".pillars b").allTextContents(),
      i === 2
        ? ["Yi Hai", "Geng Chen", "Ding Chou", "Yi Si"]
        : ["乙亥", "庚辰", "丁丑", "乙巳"],
    );
    await checkScreen("free");
    await tap("compare");
    await checkScreen("compare");
    for (const price of ["¥44", "¥188", "¥266"])
      assert((await p.locator("main").innerText()).includes(price));
    await tap("quest");
    await checkScreen("quest");
    const name = await p.locator("h1").innerText();
    for (let j = 0; j < 3; j++) {
      await p.locator(".point").nth(j).tap();
      assert.equal(
        await p.locator("#questText p").first().innerText(),
        free[j],
      );
    }
    await p.waitForFunction(
      () => document.querySelector(".walk").style.left === "82%",
    );
    await downloadable("card", "png");
    await tap("compare");
    await tap("box");
    await checkScreen("box");
    await tap("open");
    await p.locator(".lid").waitFor({ state: "hidden" });
    assert.equal(await p.locator("h1").innerText(), name);
    assert.deepEqual(await p.locator(".trio p").allInnerTexts(), free);
    await checkScreen("figure");
    await downloadable("card", "png");
    await tap("close");
    await tap("open");
    assert.equal(await p.locator("h1").innerText(), name);
    await tap("compare");
    await tap("book");
    await checkScreen("book");
    await p.locator(".pan").evaluate((el) => (el.scrollLeft = el.clientWidth));
    await p.waitForFunction(
      () => document.querySelectorAll(".leaf")[1].hidden === false,
    );
    await tap("scene2");
    await tap("all");
    assert.deepEqual(
      await p.locator(".leaf:visible > p:first-of-type").allInnerTexts(),
      free,
    );
    await p.selectOption("#locale", String((i + 1) % 3));
    await p.selectOption("#locale", String(i));
    assert.equal(await p.locator(".leaf:visible").count(), 3);
    await downloadable("saveBook", "html");
    assert(!p.url().includes("1995"));
    const unexpected = requests.filter(
      ([method, type, path]) =>
        method !== "GET" ||
        type !== "fetch" ||
        !/^\/(brand-ui\/header-logo-g1-144|assets\/silk-[\w-]+)\.webp$/.test(
          path,
        ),
    );
    assert.deepEqual(unexpected, []);
    assert.deepEqual(failures, []);
    assert.deepEqual(errors, []);
    const fault = await browser.newPage({
      ...devices["iPhone 13"],
      timezoneId: "Australia/Sydney",
      viewport: { width, height: 700 },
      serviceWorkers: "block",
    });
    await fault.route("**/*", (r) =>
      r.request().resourceType() === "image" ? r.abort() : r.continue(),
    );
    await fault.goto(origin + route + "?lang=" + lang);
    await fault.locator("[data-act=sample]").tap();
    await fault
      .locator(".portrait img[hidden]")
      .first()
      .waitFor({ state: "attached" });
    assert.deepEqual(await fault.locator(".trio p").allInnerTexts(), free);
    assert(await fault.locator("[data-act=compare]").isVisible());
    await fault.close();
    rows.push({
      key,
      gateway,
      release,
      checks: [
        "entry",
        "chart",
        "free",
        "compare",
        "quest",
        "box",
        "book",
        "two png files",
        "offline HTML",
        "image failure",
      ],
      requests,
      errors,
    });
    console.log(key, "PASS");
  } catch (error) {
    console.error(key, p.url(), errors, failures);
    await p
      .screenshot({ path: join(evidence, key + "-failure.png") })
      .catch(() => {});
    throw error;
  } finally {
    await ctx.close();
  }
}
await Promise.all(
  Object.entries({ webkit, chromium }).map(async ([engine, driver]) => {
    const b = await driver.launch();
    try {
      for (const width of [390, 320])
        for (let i = 0; i < 3; i++) await check(b, engine, width, i);
    } finally {
      await b.close();
    }
  }),
);
writeFileSync(
  join(evidence, "results.json"),
  JSON.stringify(
    { origin, release, at: new Date().toISOString(), rows },
    null,
    2,
  ),
);
