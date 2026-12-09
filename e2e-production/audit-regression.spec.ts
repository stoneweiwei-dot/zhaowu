import { expect, test } from "@playwright/test";

test("the six-realms result uses one visible heading without dropping the art", async ({ page }) => {
  await page.goto("/en/quiz/six-realms");
  for (let question = 0; question < 6; question += 1) {
    await page.getByRole("button", { name: /^A(?:\s|[A-Z])/ }).first().click();
    await page.getByRole("button", { name: question === 5 ? "See result" : "Next question", exact: true }).click();
  }
  await expect(page.getByRole("heading", { name: "A · Heaven-realm habit", exact: true })).toHaveCount(1);
  await expect(page.locator("[data-quiz-realm-emblem] svg")).toBeVisible();
});

test("the release badge identifies the deployed build independently of numbered releases", async ({ page, request }) => {
  const build = await (await request.get("/release.json")).json();
  await page.goto("/en/about");
  const badge = page.locator("[data-site-release]");
  await expect(badge).toHaveAttribute("data-site-release", build.release);
  await expect(badge).toContainText(/Current deployment/);
});

test("English serial static HTML no longer says the title is undecided", async ({ request }) => {
  const response = await request.get("/en/serial/vol1/");
  expect(response.ok()).toBe(true);
  const html = await response.text();
  expect(html).toMatch(/<title>ZHAOWU Serial · Volume 1 \| ZHAOWU<\/title>/);
  expect(html).not.toMatch(/title to be decided|The title is not yet decided/i);
  expect(html).toContain("A$9.90");
});

test("the almanac spotlight opens the actual almanac", async ({ page }) => {
  await page.goto("/");
  await page.locator('#wl-almanac-spot a[href="#today"]').click();
  await expect(page.locator("#home-today-guide")).toBeVisible();
});
