import { expect, test, type Locator } from "@playwright/test";

/** 亮面中心相對於月面中心的水平位置（px）：正值亮在右側，負值亮在左側 */
async function getLitOffset(disc: Locator) {
  const [discBox, litBox] = await Promise.all([
    disc.boundingBox(),
    disc.getByTestId("moon-lit").boundingBox(),
  ]);
  return litBox!.x + litBox!.width / 2 - (discBox!.x + discBox!.width / 2);
}

test("moon_page_answers_next_quarters", async ({ request, baseURL }) => {
  const response = await request.get("/moon?month=2027-01&city=tokyo");
  expect(response.status()).toBe(200);
  const html = await response.text();

  // 答案隨日期改變，因此只比對句型
  expect(html).toMatch(/東京時間 \d+月\d+日 \d{2}:\d{2}，[^。]+，月面有 \d+% 被照亮。/);
  for (const name of ["滿月", "新月"]) {
    expect(html).toMatch(
      new RegExp(
        `下一次${name}是 \\d{4}年\\d+月\\d+日 \\d{2}:\\d{2}，(還有 \\d+ 天|就是明天|就在今天)。`,
      ),
    );
  }
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/moon"/>`);
});

test("moon_disc_flips_in_southern_hemisphere", async ({ page }) => {
  const hero = page.getByRole("img", { name: /看到的月面/ });
  // 1 月 12 日是眉月，兩地的亮面都只有一側
  const crescent = page
    .getByRole("cell")
    .filter({ has: page.locator('time[datetime="2027-01-12"]') })
    .getByRole("img", { name: /眉月/ });
  const note = page.getByText("上下左右都相反");

  await page.goto("/moon?month=2027-01");
  await expect(note).toHaveCount(0);
  const taipeiHero = await getLitOffset(hero);
  expect(await getLitOffset(crescent)).toBeGreaterThan(2);

  await page.goto("/moon?month=2027-01&city=sydney");
  await expect(note).toBeVisible();
  expect(Math.abs(taipeiHero + (await getLitOffset(hero)))).toBeLessThan(1);
  expect(await getLitOffset(crescent)).toBeLessThan(-2);
});

test("month_calendar_shows_every_day", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/moon?month=2027-01");
  const table = page.getByRole("region", { name: "2027年1月的月相" }).getByRole("table");
  const days = table.getByRole("cell").filter({ has: page.locator("time") });

  await expect(table.getByRole("columnheader")).toHaveCount(7);
  await expect(days).toHaveCount(31);
  await expect(days.getByRole("img", { name: /照亮 \d+%$/ })).toHaveCount(31);
  await expect(days.nth(21)).toHaveText(/滿月\s*20:1[5-9]$/);
  await expect(table.getByText("滿月", { exact: true })).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  // 未指定月份時顯示本月，並標示今天
  await page.goto("/moon");
  await expect(page.locator('td[aria-current="date"]')).toHaveCount(1);
});

test("month_navigation_keeps_city", async ({ page }) => {
  await page.goto("/moon?month=2027-01&city=tokyo");

  await page.getByRole("link", { name: "下個月" }).click();
  await expect(page).toHaveURL("/moon?month=2027-02&city=tokyo");
  await expect(page.getByRole("heading", { name: "2027年2月的月相" })).toBeVisible();

  const currentMonth = page.getByRole("link", { name: "本月" });
  await currentMonth.click();
  await expect(page).toHaveURL("/moon?city=tokyo");
  // 網址比畫面先更新；月份欄位換月時會重新掛載，太早填入的值會消失
  await expect(currentMonth).toHaveAttribute("aria-current", "true");

  await page.getByLabel("跳到月份").fill("1995-03");
  await page.getByRole("button", { name: "前往" }).click();
  await expect(page).toHaveURL("/moon?city=tokyo&month=1995-03");
  await expect(page.getByRole("heading", { name: "1995年3月的月相" })).toBeVisible();
});
