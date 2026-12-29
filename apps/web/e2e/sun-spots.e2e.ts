import { expect, type Page, test } from "@playwright/test";

const getField = (page: Page) => page.getByLabel("查哪一天");
const getAnswer = (page: Page) => page.getByTestId("spot-answer");

/** 按下前後一天的按鈕；hydrate 之前沒有反應，因此重試到日期改變 */
async function goToNextDay(page: Page, expected: string) {
  await expect(async () => {
    await page.getByRole("button", { name: "後一天" }).click();
    await expect(getField(page)).toHaveValue(expected, { timeout: 1000 });
  }).toPass();
}

test("list_changes_date", async ({ page, browser, baseURL }) => {
  await page.goto("/sun/taiwan");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("台灣看日出、日落的地點");
  const answer = page.getByTestId("spots-answer");
  await expect(answer).toContainText(/^(今天|明天)最早看得到日出的，高山是玉山，/);
  await expect(page.getByTestId("spots-sunrise").getByRole("listitem")).toHaveCount(16);
  await expect(page.getByTestId("spots-sunset").getByRole("listitem")).toHaveCount(7);

  // 元旦捷徑：日期欄位、清單與地點的連結都跟著改變
  await page.getByRole("link", { name: /^\d{4} 元旦$/ }).click();
  await expect(page).toHaveURL(/\?date=\d{4}-01-01$/);
  await expect(answer).toContainText(/^\d{4}年1月1日最早看得到日出的，高山是玉山，06:29；/);
  await expect(getField(page)).toHaveValue(/-01-01$/);
  await expect(page.getByRole("link", { name: /^07:04 阿里山/ })).toHaveAttribute(
    "href",
    /^\/sun\/taiwan\/alishan\?date=\d{4}-01-01$/,
  );

  // 連按兩次後一天，不會漏掉其中一次
  await getField(page).fill("2025-06-20");
  await expect(answer).toContainText("2025年6月20日");
  await page.getByRole("button", { name: "後一天" }).dblclick();
  await expect(getField(page)).toHaveValue("2025-06-22");
  await expect(page).toHaveURL(/\?date=2025-06-22$/);
  await expect(answer).toContainText("2025年6月22日");

  await page.getByRole("link", { name: "下一次" }).click();
  await expect(page).toHaveURL(/\/sun\/taiwan$/);
  await expect(answer).toContainText(/^(今天|明天)/);

  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }

  // 沒有 JavaScript 時以表單送出日期
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const plain = await context.newPage();
  await plain.goto("/sun/taiwan");
  await getField(plain).fill("2027-01-01");
  await plain.getByRole("button", { name: "查詢" }).click();
  await expect(plain).toHaveURL(/\?date=2027-01-01$/);
  await expect(plain.getByTestId("spots-answer")).toContainText("2027年1月1日");
  await context.close();
});

test("spot_page_works", async ({ page }) => {
  await page.goto("/sun/taiwan?date=2025-01-01");
  await page.getByRole("link", { name: /^\d{2}:\d{2} 阿里山/ }).click();
  await expect(page).toHaveURL(/\/sun\/taiwan\/alishan\?date=2025-01-01$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "阿里山 2025年1月1日幾點看得到日出？",
  );
  await expect(getAnswer(page)).toContainText(/看得到太陽 ?07:05 ?東南方 11[78] 度，玉山南峰旁邊/);
  await expect(page.getByRole("img", { name: /^從祝山觀日平台看過去的天際線/ })).toBeVisible();
  await expect(
    page.getByRole("table", { name: "阿里山 2025 年的日出時刻" }).getByRole("row"),
  ).toHaveCount(13);

  await goToNextDay(page, "2025-01-02");
  await expect(page).toHaveURL(/\?date=2025-01-02$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("2025年1月2日");

  // 下一次：網址不留日期
  await page.getByRole("button", { name: "下一次" }).click();
  await expect(page).toHaveURL(/\/sun\/taiwan\/alishan$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /^阿里山(今天|明天)幾點看得到日出？$/,
  );

  await page.getByRole("link", { name: /^下一個/ }).click();
  await expect(page).toHaveURL(/\/sun\/taiwan\/hehuanshan$/);
  await page.getByRole("link", { name: "看所有地點" }).click();
  await expect(page).toHaveURL(/\/sun\/taiwan$/);

  // 最窄的手機放得下圖上的文字
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ["/sun/taiwan/sun-moon-lake?date=2027-01-01", "/en/sun/taiwan/waiao"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320);
  }
});

test("unknown_spot_is_not_found", async ({ request }) => {
  expect((await request.get("/sun/taiwan/atlantis")).status()).toBe(404);
  expect((await request.get("/en/sun/taiwan/gaomei")).status()).toBe(200);
});

test("sun_page_links_to_spots", async ({ page }) => {
  const link = page.getByRole("link", { name: "台灣看日出、日落的地點，幾點看得到太陽" });

  await page.goto("/sun?city=tainan&date=2025-06-21");
  await link.click();
  await expect(page).toHaveURL(/\/sun\/taiwan\?date=2025-06-21&city=tainan$/);
  await expect(page.getByTestId("spots-answer")).toContainText("2025年6月21日");

  // 今天不帶日期，改用下一次；其他國家的城市沒有這個連結
  await page.goto("/sun");
  await expect(link).toHaveAttribute("href", "/sun/taiwan");
  await page.goto("/sun?city=london");
  await expect(link).toHaveCount(0);
});

test("spot_page_is_available_in_english_and_markdown", async ({ request }) => {
  const html = await (await request.get("/en/sun/taiwan/alishan?date=2027-01-01")).text();
  expect(html).toContain("When does the Sun appear at Alishan on January 1, 2027?");
  expect(html).toMatch(/<link[^>]*rel="canonical"[^>]*href="[^"]*\/en\/sun\/taiwan\/alishan"/);
  expect(html).toContain("<title>Alishan sunrise time: when you can see the Sun today");

  const markdown = await (
    await request.get("/sun/taiwan/alishan?date=2027-01-01&format=md")
  ).text();
  expect(markdown).toMatch(/07:04/);
  expect(markdown).toMatch(/\| 1月 *\| 07:04 *\|/);
});
