import { expect, type Page, test } from "@playwright/test";

const getSlider = (page: Page) => page.getByRole("slider", { name: "選擇日期" });
const getField = (page: Page) => page.getByLabel(/^查哪一天/);
const getAnswer = (page: Page) => page.getByTestId("sun-answer");

// 用過去的年份：今年的標題不寫年份，選到今天時網址不留日期

/** 開啟 3 月 31 日再移到 1 月 1 日；hydrate 之前按鍵不會有反應，因此重試到日期改變 */
async function openNewYear(page: Page) {
  await page.goto("/sun?date=2025-03-31");
  const slider = getSlider(page);
  await slider.focus();
  await expect(async () => {
    await slider.press("Home");
    await expect(slider).toHaveAttribute("aria-valuetext", "2025年1月1日", { timeout: 500 });
  }).toPass();
}

test("sun_answer_is_in_the_first_screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sun");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("台北今天幾點日出日落？");
  const answer = getAnswer(page);
  await expect(answer).toContainText(/日出.*\d{2}:\d{2}.*日落.*\d{2}:\d{2}/);
  // 依現在的時刻，三種說法之一
  await expect(answer).toContainText(/離日出還有|離日落還有|今天已經日落，明天/);
  for (const time of await answer.getByRole("time").all()) {
    const box = (await time.boundingBox())!;
    expect(box.y + box.height).toBeLessThan(844);
  }

  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("sun_page_changes_date_and_city", async ({ page, browser, baseURL }) => {
  await openNewYear(page);
  await expect(getAnswer(page)).toContainText(/日出 ?06:39.*日落 ?17:16/);
  await expect(getAnswer(page)).not.toContainText("還有");

  // 前後一天：停手後才寫回網址
  await page.getByRole("button", { name: "後一天" }).click();
  await expect(getField(page)).toHaveValue("2025-01-02");
  await expect(page).toHaveURL(/\?date=2025-01-02$/);

  await getField(page).fill("2025-06-21");
  await expect(getAnswer(page)).toContainText(/日出 ?05:05.*日落 ?18:46/);
  await expect(page.getByRole("heading", { name: "2025年6月的日出日落時刻表" })).toBeVisible();
  await expect(page).toHaveURL(/\?date=2025-06-21$/);

  // 換城市時保留日期，時刻改為當地時間
  await page.getByLabel("觀測城市").selectOption("london");
  await expect(getAnswer(page)).toContainText(/日出 ?04:43.*日落 ?21:22.*但整夜都不會全黑/);
  await expect(page).toHaveURL(/date=2025-06-21/);
  await expect(page).toHaveURL(/city=london/);

  // 剛選好日期、網址還沒更新就換城市，也要保留日期
  await getField(page).fill("2025-07-04");
  await page.getByLabel("觀測城市").selectOption("sydney");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "雪梨 2025年7月4日幾點日出日落？",
  );
  await expect(page).toHaveURL(/date=2025-07-04/);
  await getField(page).fill("2025-06-21");
  await page.getByLabel("觀測城市").selectOption("london");
  await expect(page).toHaveURL(/date=2025-06-21/);

  // 時刻表換月份
  await page.getByRole("link", { name: "上個月" }).click();
  await expect(getField(page)).toHaveValue("2025-05-21");
  await expect(page.getByRole("heading", { name: "2025年5月的日出日落時刻表" })).toBeVisible();
  await page.goBack();
  await expect(getField(page)).toHaveValue("2025-06-21");

  // 回到今天時網址不留日期
  await page.getByRole("button", { name: "今天" }).click();
  await expect(page).toHaveURL(/\/sun\?city=london$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("倫敦今天幾點日出日落？");

  // 沒有 JavaScript 時以表單送出日期，不顯示按了沒有反應的控制項
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const plain = await context.newPage();
  await plain.goto("/sun?city=sydney");
  await expect(plain.getByRole("button", { name: "後一天" })).toBeHidden();
  await getField(plain).fill("2025-12-22");
  await plain.getByRole("button", { name: "查詢" }).click();
  await expect(plain).toHaveURL(/city=sydney&date=2025-12-22/);
  await expect(getAnswer(plain)).toContainText(/日出 ?05:41.*日落 ?20:06/);
  await context.close();
});

test("year_chart_works_with_keyboard", async ({ page }) => {
  await openNewYear(page);
  const slider = getSlider(page);
  await expect(getAnswer(page)).toContainText("06:39");

  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "2025年1月2日");
  await slider.press("PageUp");
  await expect(slider).toHaveAttribute("aria-valuetext", "2025年2月2日");
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "2025年12月31日");
  // 不會離開這一年
  await slider.press("ArrowRight");
  await slider.press("PageUp");
  await expect(slider).toHaveAttribute("aria-valuetext", "2025年12月31日");

  // 點圖的正中間是年中
  await slider.click();
  await expect(slider).toHaveAttribute("aria-valuetext", /^2025年7月[1-3]日$/);
  await expect(page).toHaveURL(/date=2025-07-0[1-3]$/);
});

test("page_left_open_overnight_moves_to_the_next_day", async ({ page }) => {
  await page.clock.install();
  await page.goto("/sun");
  const field = getField(page);
  const today = await field.inputValue();
  const tomorrow = new Date(Date.parse(today) + 86_400_000).toISOString().slice(0, 10);

  // 等頁面可以操作，計時才會開始
  await expect(async () => {
    await page.clock.fastForward("24:00:00");
    await expect(field).not.toHaveValue(today, { timeout: 500 });
  }).toPass();
  expect((await field.inputValue()) >= tomorrow).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("台北今天幾點日出日落？");
  await expect(getAnswer(page)).toContainText(/離日出還有|離日落還有|今天已經日落，明天/);
});

test("home_links_to_sun_times", async ({ page }) => {
  await page.goto("/?city=tokyo");
  await page.getByRole("link", { name: "查任何一天的日出日落" }).click();

  await expect(page).toHaveURL(/\/sun\?city=tokyo$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("東京今天幾點日出日落？");
});

test("sun_page_is_available_in_english_and_markdown", async ({ request }) => {
  const html = await (await request.get("/en/sun?city=london&date=2025-06-21")).text();
  expect(html).toContain("Sunrise and sunset in London on June 21, 2025");
  expect(html).toMatch(/<link[^>]*rel="canonical"[^>]*href="[^"]*\/en\/sun"/);

  const markdown = await (await request.get("/sun?date=2025-01-01&format=md")).text();
  expect(markdown).toMatch(/日出\*\*[^\n]*06:39/);
  expect(markdown).toMatch(/\| 1月1日 週三 *\| 06:39 *\| 17:16 *\| 10 小時 37 分 *\|/);
  expect(markdown).toContain("05:17 天文曙光");
  // 圖與操作說明不放進純文字版
  expect(markdown).not.toContain("方向鍵");
});
