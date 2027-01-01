import { expect, type Page, test } from "@playwright/test";

const PATH = "/constellations/zodiac";

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("zodiac_page_answers_without_script", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(PATH);

  // 今天的星座以真實時間計算，標題、方向圖與對照表的第一列要一致
  const title = await page.getByRole("heading", { level: 1 }).innerText();
  const name = title.replace("太陽今天在", "");
  expect(title).toMatch(/^太陽今天在.+座$/);
  await expect(page.getByTestId("sun-answer")).toContainText(name);
  await expect(page.getByRole("img", { name: new RegExp(`太陽在${name}，占星是`) })).toBeVisible();
  const rows = page.getByRole("table").getByRole("row");
  await expect(rows).toHaveCount(14);
  await expect(rows.nth(1)).toContainText(name);
  await expect(rows.nth(1)).toContainText("現在");
  await expect(rows.filter({ hasText: "蛇夫座" })).toContainText("占星沒有");

  await page.getByLabel("查哪一天").fill("2027-12-01");
  await page.getByRole("button", { name: "查詢" }).click();
  await expect(page).toHaveURL(`${PATH}?date=2027-12-01`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("2027年12月1日，太陽在蛇夫座");
  await context.close();
});

test("choosing_a_date_updates_answer", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(`${PATH}?date=2026-12-25`);
  const answer = page.getByTestId("sun-answer");
  await expect(answer).toContainText("12月19日到 1月20日這 33 天");
  await expect(answer).toContainText("占星說的是摩羯座");
  await expect(answer).toContainText("蛇夫座是 12月1日到 12月18日");

  const rows = page.getByRole("table").getByRole("row");
  await expect(rows.nth(1)).toContainText("這一天");
  await expect(rows.nth(1)).toContainText("11月23日到 12月21日");
  await expect(rows.nth(13)).toContainText("蛇夫座");

  await expect(async () => {
    await page.getByLabel("查哪一天").fill("2027-12-01");
    await expect(page).toHaveURL(`${PATH}?date=2027-12-01`, { timeout: 2000 });
  }).toPass();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("2027年12月1日，太陽在蛇夫座");
  await expect(answer).toContainText("占星說的是射手座");
  await expect(answer).toContainText("占星的 12 個星座裡沒有蛇夫座");
  await expect(page).toHaveTitle("2027年12月1日，太陽在蛇夫座");

  // 兩邊相同的日子
  await page.goto(`${PATH}?date=2027-08-15`);
  await expect(answer).toContainText("占星說的也是獅子座");
  expect(errors).toEqual([]);
});

test("invalid_date_shows_today", async ({ page }) => {
  for (const date of ["2027-02-30", "1899-12-31", "abc"]) {
    await page.goto(`${PATH}?date=${date}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("太陽今天在");
  }
});

for (const [prefix, width] of [
  ["", 320],
  ["/en", 320],
  ["/en", 1280],
] as const) {
  test(`ring_names_stay_in_their_segments ${prefix || "zh"} ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${prefix}${PATH}?date=2027-12-01`);
    await page.evaluate(() => document.fonts.ready);
    const names = await page.locator("main figure svg > text").evaluateAll((texts) =>
      (texts as SVGTextElement[]).map((text) => {
        // 旋轉前的座標：沿著半徑排，所以高度就是佔用的角度
        const box = text.getBBox();
        const nearEnd = Math.min(Math.abs(box.x), Math.abs(box.x + box.width));
        const size = parseFloat(getComputedStyle(text).fontSize);
        const scale = text.ownerSVGElement!.getBoundingClientRect().width / 368;
        return { text: text.textContent, nearEnd, pixels: size * scale };
      }),
    );
    expect(names).toHaveLength(13);
    for (const { text, nearEnd, pixels } of names) {
      // 外圈由 78 開始
      expect(nearEnd, text!).toBeGreaterThan(80);
      expect(pixels, text!).toBeGreaterThanOrEqual(11.5);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });
}

test("related_pages_link_to_zodiac", async ({ page }) => {
  await page.goto("/constellations/oph");
  await expect(
    page.getByRole("main").getByRole("link", { name: "太陽在哪個星座" }),
  ).toHaveAttribute("href", PATH);
  await page.goto("/birthday?date=1990-12-01");
  await expect(
    page.getByRole("main").getByRole("link", { name: /占星的日期不同/ }),
  ).toHaveAttribute("href", `${PATH}?date=1990-12-01`);
});
