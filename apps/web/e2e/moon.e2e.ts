import { expect, test, type Locator, type Page } from "@playwright/test";

import { optionalYear } from "./fixtures/optional-year";

/** 亮面或暗面的中心，在月面中心右邊多少像素 */
async function getOffset(disc: Locator, part: "moon-lit" | "moon-shade") {
  const [discBox, litBox] = await Promise.all([
    disc.boundingBox(),
    disc.getByTestId(part).boundingBox(),
  ]);
  return litBox!.x + litBox!.width / 2 - (discBox!.x + discBox!.width / 2);
}

test("moon_page_answers_next_quarters", async ({ request, baseURL }) => {
  const response = await request.get("/moon?month=2027-01&city=tokyo");
  expect(response.status()).toBe(200);
  const html = await response.text();

  // 答案隨日期改變，因此只比對句型
  expect(html).toMatch(
    />(接近)?[^<，。]+，(整晚看得到|整晚看不到|[^<。]*\d{2}:\d{2} (升起|落下)[^<。]*)。</,
  );
  expect(html).toMatch(/現在（\d{2}:\d{2}）月亮(在天上|在地平線下)，月面有 \d+% 被照亮。/);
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
  const note = page.getByText("上下左右都相反");

  // 1 月 12 日是眉月，兩地的亮面都只有一側
  await page.goto("/moon?date=2027-01-12");
  const crescent = page
    .getByRole("table", { name: "2027年1月的月相" })
    .getByRole("link", { name: /^12 .*眉月/ })
    .getByRole("img");
  await expect(note).toHaveCount(0);
  expect(await getOffset(hero, "moon-shade")).toBeLessThan(-10);
  expect(await getOffset(crescent, "moon-lit")).toBeGreaterThan(2);

  await page.goto("/moon?date=2027-01-12&city=sydney");
  // 上方的示意圖與下方的月面圖各說明一次
  await expect(note).toHaveCount(2);
  expect(await getOffset(hero, "moon-shade")).toBeGreaterThan(10);
  expect(await getOffset(crescent, "moon-lit")).toBeLessThan(-2);
});

test("month_calendar_shows_every_day", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/moon?month=2027-01");
  const table = page.getByRole("table", { name: "2027年1月的月相" });
  const days = table.getByRole("link");

  await expect(table.getByRole("columnheader")).toHaveCount(7);
  await expect(days).toHaveCount(31);
  await expect(days.getByRole("img", { name: /照亮 \d+%$/ })).toHaveCount(31);
  await expect(days.nth(21)).toHaveText(/^22\s*十五\s*照亮 100%\s*滿月\s*20:17$/);
  await expect(table.getByText("滿月", { exact: true })).toHaveCount(1);
  for (const day of await days.all()) {
    const { width, height } = (await day.boundingBox())!;
    expect(Math.min(width, height)).toBeGreaterThan(40);
  }

  const times = page.getByRole("table", { name: "2027年1月的月出與月落" });
  await expect(times.getByRole("row")).toHaveCount(32);
  await expect(times.getByText("沒有", { exact: true })).toHaveCount(2);

  // 未指定月份時顯示本月，並標示今晚
  await page.goto("/moon");
  await expect(page.locator('td a[aria-current="date"]')).toHaveCount(1);
  await expect(page.locator('tr[aria-current="date"]')).toHaveCount(1);
});

test("moon_page_fits_small_screens", async ({ playwright, baseURL }) => {
  // 以瀏覽器的預設字級放大，樣式的斷點才會跟著改變；24px 是一般的 1.5 倍
  for (const [width, fontSize] of [
    [320, 16],
    [360, 24],
  ]) {
    const browser = await playwright.chromium.launch({
      args: [`--blink-settings=defaultFontSize=${fontSize}`],
    });
    const page = await browser.newPage({ baseURL, viewport: { width, height: 740 } });
    for (const path of [
      "/moon?date=2027-09-15",
      "/en/moon?date=2027-09-15&city=los-angeles",
      "/moon/2027",
      "/en/moon/2028?city=los-angeles",
    ]) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveCSS("font-size", `${fontSize}px`);
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, `${path} ${width} ${fontSize}`).toBeLessThanOrEqual(width);
    }
    await browser.close();
  }
});

test("month_navigation_keeps_city", async ({ page }) => {
  await page.goto("/moon?month=2027-01&city=tokyo");

  await page.getByRole("link", { name: "下個月" }).click();
  await expect(page).toHaveURL("/moon?city=tokyo&month=2027-02");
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

test("selected_date_is_shareable", async ({ page, request }) => {
  const title = page.getByRole("heading", { level: 1 });
  const answer = page.getByTestId("moon-answer");

  // 看著別的月份時換日期，月曆跟著換
  await page.goto("/moon?month=2027-02&city=taipei");
  const field = page.getByLabel("日期", { exact: true });
  await expect(async () => {
    await field.fill("2027-09-15");
    await expect(page).toHaveURL("/moon?city=taipei&date=2027-09-15", { timeout: 1000 });
  }).toPass();
  await expect(title).toHaveText(optionalYear("台北2027年9月15日的月亮"));
  await expect(answer).toContainText("接近滿月，整晚看得到。");
  await expect(answer).toContainText("農曆八月十五，中秋節。");
  await expect(answer).toContainText("滿月是 2027年9月16日 07:03，也就是隔天。");
  await expect(page.getByRole("heading", { name: "2027年9月的月相" })).toBeVisible();

  await page.getByRole("button", { name: "後一天" }).click();
  await expect(page).toHaveURL("/moon?city=taipei&date=2027-09-16");
  await expect(answer).toContainText("就在這一天");

  await page.getByRole("form", { name: "選擇日期" }).getByRole("button", { name: "今晚" }).click();
  await expect(page).toHaveURL("/moon?city=taipei");
  await expect(title).toHaveText("台北今晚的月亮");

  // 沒有 JavaScript 也能用網址看；無效的日期等於沒有指定
  const html = await (await request.get("/moon?date=2028-07-06")).text();
  expect(html).toContain("農曆閏五月十四。");
  expect(await (await request.get("/moon?date=2027-02-30")).text()).toContain("今晚的月亮");
});

/** 換頁資料晚一點才回來 */
async function slowDown(page: Page, delay: number) {
  await page.route("**/*.data*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, delay));
    await route.continue();
  });
}

test("slow_network_keeps_the_chosen_date", async ({ page }) => {
  await page.goto("/moon?date=2027-03-01", { waitUntil: "networkidle" });
  await slowDown(page, 220);
  const title = page.getByRole("heading", { level: 1 });

  // 邊打字邊換頁：月、日、年都要留下來（瀏覽器的日期格式是月/日/年）
  await page.getByLabel("日期", { exact: true }).focus();
  await page.keyboard.type("12252027", { delay: 260 });
  await expect(title).toHaveText(optionalYear("台北2027年12月25日的月亮"));
  await expect(page).toHaveURL("/moon?date=2027-12-25");
  await expect(page.getByLabel("日期", { exact: true })).toHaveValue("2027-12-25");

  // 連按後一天，一天都不能少
  const next = page.getByRole("button", { name: "後一天" });
  for (let count = 0; count < 10; count += 1) {
    await next.click();
    await page.waitForTimeout(120);
  }
  await expect(title).toHaveText(optionalYear("台北2028年1月4日的月亮"));
  await expect(page).toHaveURL("/moon?date=2028-01-04");
});

test("city_and_date_can_change_together", async ({ page }) => {
  await page.goto("/moon?city=tokyo&date=2027-03-01", { waitUntil: "networkidle" });
  await slowDown(page, 500);
  const title = page.getByRole("heading", { level: 1 });
  const city = page.getByLabel("觀測城市");
  const next = page.getByRole("button", { name: "後一天" });

  await city.selectOption("london");
  await page.waitForTimeout(200);
  await next.click();
  await expect(title).toHaveText(optionalYear("倫敦2027年3月2日的月亮"));
  await expect(city).toHaveValue("london");

  await next.click();
  await city.selectOption("sydney");
  await expect(title).toHaveText(optionalYear("雪梨2027年3月3日的月亮"));
  await expect(page).toHaveURL(/city=sydney/);
  await expect(page).toHaveURL(/date=2027-03-03/);

  // 點月曆的連結，還沒載入完就換日期：以後面選的為準
  await page
    .getByRole("table", { name: /2027年3月/ })
    .first()
    .getByRole("link", { name: /^20/ })
    .click();
  await page.waitForTimeout(150);
  await next.click();
  await expect(title).toHaveText(optionalYear("雪梨2027年3月4日的月亮"));
});

test("calendar_day_opens_that_date", async ({ page }) => {
  await page.goto("/moon?month=2027-09&city=tokyo");
  const answer = page.getByTestId("moon-answer");
  await page
    .getByRole("table", { name: "2027年9月的月相" })
    .getByRole("link", { name: /^15 中秋節/ })
    .click();

  await expect(page).toHaveURL("/moon?city=tokyo&date=2027-09-15");
  await expect(answer).toContainText("中秋節。");
  // 結論在最上面，要捲回去才看得到
  await expect(answer).toBeInViewport();
  await expect(page.locator('td a[aria-current="date"]')).toHaveText(/^15/);

  await page
    .getByRole("table", { name: "接下來的新月與滿月" })
    .getByRole("row", { name: /滿月/ })
    .first()
    .getByRole("link")
    .click();
  await expect(answer).toContainText(/滿月是 [^。]+，就在這一天。/);
});

test("full_moon_year_is_linked_and_indexed", async ({ page, request, baseURL }) => {
  await page.goto("/moon?month=2027-09&city=tokyo");
  await page.getByRole("link", { name: "2027 年", exact: true }).click();
  await expect(page).toHaveURL("/moon/2027?city=tokyo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("2027 年的滿月");
  const answer = page.getByTestId("moon-year-answer");
  await expect(answer).toContainText("2027 年有 12 次滿月，最大的是 1月22日。");
  await expect(page.getByRole("table", { name: "每一次滿月" }).getByRole("row")).toHaveCount(13);

  await page.getByRole("navigation", { name: "切換年份" }).getByRole("link").last().click();
  await expect(page).toHaveURL("/moon/2028?city=tokyo");
  await expect(answer).toContainText("2028 年有");

  // 日期連到那一天的月亮，月食連到專頁
  const table = page.getByRole("table", { name: "每一次滿月" });
  await expect(table.getByRole("link", { name: /月偏食/ }).first()).toHaveAttribute(
    "href",
    "/eclipses/partial-lunar-eclipse-2028-01-12?city=tokyo",
  );
  await table.getByRole("link", { name: "1月12日" }).click();
  await expect(page).toHaveURL("/moon?date=2028-01-12&city=tokyo");

  await page.goto("/calendar/2027");
  await page.getByRole("link", { name: "2027 年的滿月、中秋與超級月亮" }).click();
  await expect(page).toHaveURL("/moon/2027");

  for (const path of ["/moon/2025", "/moon/2051", "/moon/abc"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const english = await (await request.get("/en/moon/2027")).text();
  for (const year of [2026, 2035]) {
    expect(sitemap).toContain(`<loc>${baseURL}/moon/${year}</loc>`);
  }
  expect(sitemap).not.toContain("/moon/2036");
  expect(english).toContain(`<link rel="canonical" href="${baseURL}/en/moon/2027"/>`);
  expect(english).toContain(
    "<title>Full moons in 2027: dates, times, supermoons and lunar eclipses",
  );
  expect(english).toContain(`<meta property="og:image" content="${baseURL}/og/moon.en.jpg"/>`);
});

test("approach_opens_the_sky", async ({ page }) => {
  // 月相頁：那一刻的星圖
  await page.goto("/moon?date=2027-03-19&city=tokyo");
  const neighbors = page.getByTestId("moon-neighbors");
  await expect(neighbors).toContainText("離月亮最近的是木星");
  await neighbors.getByRole("link", { name: "看那一刻的星圖" }).click();
  await expect(page).toHaveURL(/\/sky\?date=2027-03-19&time=1\d%3A\d\d&city=tokyo$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/東京(2027年)?3月19日/);

  // 行星頁：清單上的日期與時刻，和星圖的相同
  await page.goto("/planets?city=tokyo");
  const section = page.getByRole("region", { name: "接下來月亮靠近哪顆行星" });
  await expect(section.getByRole("listitem")).toHaveCount(6);
  const link = section.getByRole("link").first();
  const moment = await link.innerText();
  await link.click();
  await expect(page).toHaveURL(/\/sky\?/);
  const [, date, time] = moment.match(/^(?:\d{4}年)?(\d+月\d+日) (\d\d:\d\d)$/)!;
  await expect(page.getByRole("heading", { level: 1 })).toContainText(`${date} ${time}`);
});

test("city_chosen_before_hydration_is_kept", async ({ page }) => {
  // 程式碼還沒載入完就換城市，載入後要照著選擇，不可還原成原本的城市
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\.(js|mjs|ts|tsx)(\?|$)|\/@id\/|\/@vite|\/node_modules\//, async (route) => {
    await released;
    await route.continue();
  });
  await page.goto("/moon", { waitUntil: "commit" });
  await page.getByLabel("觀測城市").selectOption("tokyo");
  release();
  await expect(page).toHaveURL(/\/moon\?city=tokyo/);
  await expect(page.getByLabel("觀測城市")).toHaveValue("tokyo");
});

test("dark_patches_are_named_without_script", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/moon?date=2027-01-15");
  await page.getByRole("link", { name: "月亮上的黑影是什麼？" }).click();
  await expect(page).toHaveURL(/#moon-surface$/);

  const map = page.getByRole("img", { name: /^月球正面的影像/ });
  await expect(map).toBeInViewport();
  await expect(map.getByText("寧靜海").filter({ visible: true })).toHaveCount(1);
  await expect(page.getByTestId("moon-lit-seas")).toContainText(
    "除了雨海、風暴洋、雲海和濕海，都照得到太陽",
  );
  // 影像確實載入，且和名稱疊在同一個位置
  const image = page
    .getByRole("region", { name: "月亮上的黑影是什麼？" })
    .locator('img[src="/moon-near-side.webp"]');
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBe(720);
  expect(await image.boundingBox()).toEqual(await map.boundingBox());
  await context.close();
});
