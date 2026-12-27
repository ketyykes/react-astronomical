import { expect, test } from "@playwright/test";

test("mars_page_answers_distance_and_delay", async ({ request, baseURL }) => {
  const response = await request.get("/mars");
  expect(response.status()).toBe(200);
  const html = await response.text();

  // 數值隨時間改變，因此只比對句型
  expect(html).toMatch(/此刻火星距離地球約 \d\.\d{2} 億公里，無線電訊號單程要 \d+ 分 \d+ 秒。/);
  expect(html).toMatch(/下一次火星衝是 \d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/mars"/>`);
});

test("launch_window_is_marked_as_estimate", async ({ page }) => {
  await page.goto("/mars");
  const section = page.getByRole("region", { name: "下一次適合出發去火星是什麼時候？" });

  await expect(
    section.getByText(/^下一次適合從地球出發去火星，大約在 \d{4}年\d{1,2}月/),
  ).toBeVisible();
  await expect(section.getByText(/霍曼轉移.*理想估計.*差幾週/)).toBeVisible();
  // 只到年月，不寫出假精確的日期
  const rows = section
    .getByRole("table")
    .getByRole("row")
    .filter({ has: page.getByRole("cell") });
  await expect(rows).toHaveCount(4);
  for (const row of await rows.all()) {
    await expect(row).toHaveText(/^\d{4}年\d{1,2}月\d{4}年\d{1,2}月$/);
  }
});

test("mars_faq_has_answers_and_sources", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();

  for (const [path, title] of [
    ["/mars", "上火星的難題"],
    ["/en/mars", "Why going to Mars is hard"],
  ]) {
    await page.goto(path);
    const questions = page.getByRole("region", { name: title }).getByRole("heading", { level: 3 });
    expect(await questions.count(), path).toBeGreaterThanOrEqual(4);
    for (const question of await questions.all()) {
      await expect(question).toHaveText(/[？?]$/);
      const answer = question.locator("xpath=following-sibling::p");
      await expect(answer).toHaveText(/.{40,}/);
      await expect(answer.locator('a[href^="https://"]').first()).toBeVisible();
    }
  }
  await context.close();
});
