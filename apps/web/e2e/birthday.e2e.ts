import { expect, test, type Page } from "@playwright/test";

const RESULT = "/birthday?date=1995-08-17&city=taipei";
const RESULT_TITLE = "1995年8月17日，台北的星空";
const RESULT_SECTIONS = ["你的農曆生日", "你在其他行星上幾歲", "你的生日星"];

function getForm(page: Page) {
  return {
    date: page.getByLabel("生日", { exact: true }),
    city: page.getByLabel("出生城市"),
    submit: page.getByRole("button", { name: "看那晚的星空" }),
  };
}

async function expectNoResult(page: Page) {
  await expect(page.getByRole("img", { name: /的星圖$/ })).toHaveCount(0);
  for (const name of RESULT_SECTIONS) {
    await expect(page.getByRole("region", { name })).toHaveCount(0);
  }
}

test("submitting_birthday_updates_url", async ({ page, browser, baseURL }) => {
  // hydrate 前由瀏覽器原生送出，hydrate 後由前端換頁，兩者的網址與結果相同
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  for (const current of [page, await context.newPage()]) {
    await current.goto("/birthday?city=tokyo");
    const { date, city, submit } = getForm(current);
    await expect(city).toHaveValue("tokyo");

    await date.fill("1995-08-17");
    await city.selectOption("taipei");
    await submit.click();

    const heading = current.getByRole("heading", { level: 1 });
    await expect(heading).toHaveText(RESULT_TITLE);
    await expect(current).toHaveURL(RESULT);
    await expect(
      current.getByRole("img", { name: /^台北 1995年8月17日 21:00 的星圖$/ }),
    ).toBeVisible();
    await expect(date).toHaveValue("1995-08-17");

    const sections = current.getByRole("main").getByRole("region");
    const texts = await sections.allInnerTexts();
    expect(texts.length).toBeGreaterThan(2);
    await current.reload();
    await expect(heading).toHaveText(RESULT_TITLE);
    expect(await sections.allInnerTexts()).toEqual(texts);
  }
  await context.close();

  // 換一個生日後按上一頁，欄位要跟著網址
  const { date, submit } = getForm(page);
  await expect(async () => {
    await date.fill("2000-02-29");
    await submit.click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("2000年2月29日，台北的星空", {
      timeout: 1000,
    });
  }).toPass();
  // 報讀器會讀出新的標題
  await expect(page.getByRole("status").filter({ hasText: "2000年2月29日" })).toHaveCount(1);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(RESULT_TITLE);
  await expect(date).toHaveValue("1995-08-17");
});

test("birthday_page_starts_empty", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  expect((await page.goto("/birthday"))?.status()).toBe(200);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("你出生那晚的星空");
  const { date, submit } = getForm(page);
  await expect(date).toHaveValue("");
  await expect(date).not.toHaveAttribute("aria-invalid", "true");
  await expect(submit).toBeVisible();
  // 說明可以得到什麼
  await expect(page.getByRole("main").getByRole("listitem").getByRole("heading")).toHaveText([
    "那晚的星圖",
    "農曆生日",
    "其他行星上的年齡",
    "你的生日星",
  ]);
  await expectNoResult(page);
  await context.close();
});

test("invalid_birthday_is_explained", async ({ page, browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const staticPage = await context.newPage();
  const nextYear = new Date().getFullYear() + 1;
  for (const [value, message] of [
    ["1995-02-30", /沒有這一天/],
    ["1899-12-31", /最早/],
    [`${nextYear}-01-02`, /還沒到/],
    ["abc", /完整的日期/],
    ["", /完整的日期/],
  ] as const) {
    const response = await staticPage.goto(`/birthday?date=${value}&city=tokyo`);
    expect(response?.status(), value).toBe(200);

    const { date, city, submit } = getForm(staticPage);
    await expect(date, value).toHaveAttribute("aria-invalid", "true");
    await expect(date, value).toHaveAccessibleDescription(message);
    // 可用的範圍
    await expect(date, value).toHaveAccessibleDescription(
      /1900年1月1日.*\d{4}年\d{1,2}月\d{1,2}日/,
    );
    await expect(city, value).toHaveValue("tokyo");
    await expect(submit).toBeVisible();
    await expectNoResult(staticPage);
  }
  await context.close();

  // 有 JavaScript 時不換頁就說明，焦點回到欄位
  const { date, submit } = getForm(page);
  // hydrate 之前會由瀏覽器送出，因此重試到沒有換頁為止
  await expect(async () => {
    await page.goto("/birthday");
    await date.fill(`${nextYear}-01-02`);
    await submit.click();
    await expect(date).toBeFocused({ timeout: 500 });
    await expect(page).toHaveURL("/birthday", { timeout: 500 });
  }).toPass();
  await expect(date).toHaveAccessibleDescription(/還沒到/);
  await expect(date).toHaveAttribute("aria-invalid", "true");

  // 改好後點一次就送出：錯誤訊息不可在按下的瞬間消失，讓按鈕從游標下移開。
  // 訊息只有一行時按鈕移動不到半個按鈕高，因此按在偏下的位置，並停一下再放開
  await date.fill("1995-08-17");
  const box = (await submit.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.8);
  await page.mouse.down();
  await page.waitForTimeout(100);
  await page.mouse.up();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/1995年8月17日/);

  // 沒改內容再送出，不多一筆瀏覽紀錄
  const historyLength = await page.evaluate(() => history.length);
  await submit.click();
  await expect(page.getByRole("status").filter({ hasText: "1995年8月17日" })).toBeAttached();
  expect(await page.evaluate(() => history.length)).toBe(historyLength);
});

test("birthday_result_describes_sky", async ({ request }) => {
  const getHtml = async (path: string) => {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    // 移除 React 在文字之間加上的註解
    return (await response.text()).replaceAll("<!-- -->", "");
  };

  const html = await getHtml(RESULT);
  expect(html).toContain("這是 1995年8月17日星期四 21:00 的星空");
  expect(html).toMatch(/月相是虧凸月，月面有 5\d% 被照亮。/);
  expect(html).toContain("這一晚看得到火星、木星和土星。");
  expect(html).toMatch(/太陽在<a [^>]*href="\/constellations\/leo[^>]*>獅子座<\/a>的範圍裡.*占星/);

  const en = await getHtml("/en/birthday?date=1995-08-17&city=taipei");
  expect(en).toContain("This is the sky at 21:00 on Thursday, August 17, 1995.");
  expect(en).toMatch(/The Moon is in its waning gibbous phase, 5\d% lit\./);
  expect(en).toMatch(
    /the Sun was in front of <a [^>]*href="\/en\/constellations\/leo[^>]*>Leo<\/a>\..*astrology/,
  );

  // 倫敦六月晚上 9 點天還沒暗，而且整晚都有微光
  const london = await getHtml("/birthday?date=1995-06-21&city=london");
  expect(london).toMatch(/這是 1995年6月21日星期三 22:\d{2} 的星空/);
  expect(london).toContain("晚上 9 點天還沒暗");
  expect(london).toContain("天空仍有微光");
  expect(html).not.toContain("天空仍有微光");
});

test("copy_link_announces_success", async ({ page, context, baseURL }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(RESULT);
  const main = page.getByRole("main");
  await expect(main.getByText("連結裡有這個生日")).toBeVisible();

  const status = main.getByRole("status").filter({ hasText: "已複製" });
  await expect(async () => {
    await main.getByRole("button", { name: "複製連結" }).click();
    await expect(status).toBeVisible({ timeout: 500 });
  }).toPass();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL}${RESULT}`);
});

test("birthday_result_is_not_indexed", async ({ page, baseURL }) => {
  const canonical = page.locator('link[rel="canonical"]');
  const robots = page.locator('meta[name="robots"]');

  for (const query of ["?date=1995-08-17&city=tokyo", "?date=abc"]) {
    await page.goto(`/birthday${query}`);
    await expect(canonical, query).toHaveAttribute("href", `${baseURL}/birthday`);
    await expect(robots, query).toHaveAttribute("content", "noindex");
  }
  for (const path of ["/birthday", "/birthday?city=tokyo"]) {
    await page.goto(path);
    await expect(canonical, path).toHaveAttribute("href", `${baseURL}/birthday`);
    await expect(robots, path).toHaveCount(0);
  }
});

test("birthday_faq_has_answers_and_sources", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();

  for (const [path, title] of [
    ["/birthday", "常見問題"],
    [RESULT, "常見問題"],
    ["/en/birthday", "FAQ"],
  ]) {
    await page.goto(path);
    const questions = page.getByRole("region", { name: title }).getByRole("heading", { level: 3 });
    await expect(questions, path).toHaveCount(4);
    for (const question of await questions.all()) {
      await expect(question).toHaveText(/[？?]$/);
      const answer = question.locator("xpath=following-sibling::p");
      await expect(answer).toHaveText(/.{40,}/);
      await expect(answer.locator('a[href^="https://"]').first()).toBeVisible();
    }
  }
  await context.close();
});

test("birthday_resource_matches_page", async ({ page, request, baseURL }) => {
  const response = await request.get("/api/v1/birthday?date=1995-08-17&city=taipei");
  expect(response.status()).toBe(200);
  const { data, meta } = await response.json();

  expect(meta.url).toBe(`${baseURL}/birthday?date=1995-08-17`);
  expect(data).toMatchObject({
    date: "1995-08-17",
    chartTime: "1995-08-17T21:00:00+08:00",
    isTwilightAllNight: false,
    sunConstellation: { id: "leo", name: "獅子座" },
  });

  await page.goto(meta.url);
  const main = page.getByRole("main");
  await expect(main).toContainText(
    `月相是${data.moon.phaseName}，月面有 ${Math.round(data.moon.illuminationFraction * 100)}% 被照亮`,
  );
  const names = data.visiblePlanets.map(({ name }: { name: string }) => name);
  await expect(main).toContainText(`這一晚看得到${new Intl.ListFormat("zh-TW").format(names)}。`);

  const planets = page.getByRole("region", { name: "你在其他行星上幾歲" }).getByRole("listitem");
  await expect(planets).toHaveCount(7);
  expect(data.planetAges).toHaveLength(7);
  for (const [index, { name, years, nextBirthday }] of data.planetAges.entries()) {
    const planet = planets.nth(index);
    await expect(planet).toContainText(name);
    await expect(planet.getByRole("time")).toHaveAttribute("datetime", nextBirthday);
    // 頁面四捨五入到小數一位，API 到兩位
    const text = await planet.getByText(/^[\d.]+ 歲$/).innerText();
    expect(Math.abs(Number.parseFloat(text) - years), name).toBeLessThan(0.056);
  }

  const star = page.getByRole("region", { name: "你的生日星" });
  await expect(star).toContainText(data.birthdayStar.name);
  await expect(star).toContainText(`${Math.round(data.birthdayStar.distanceLightYears)} 光年`);
  await expect(star).toContainText(String(data.birthdayStar.departureYear));

  const lunar = page.getByRole("region", { name: "你的農曆生日" });
  await expect(lunar).toContainText("農曆七月廿二");
  expect(data.lunarBirthday.lunarDate).toEqual({ month: 7, day: 22, isLeapMonth: false });
  expect(data.lunarBirthday.upcoming).toHaveLength(5);
  for (const { date } of data.lunarBirthday.upcoming.slice(1)) {
    await expect(lunar.locator(`time[datetime="${date}"]`)).toBeVisible();
  }
  for (const { age } of data.lunarBirthday.sameDayBirthdays) {
    await expect(lunar).toContainText(`${age} 歲`);
  }

  // 缺少日期或日期無效
  for (const query of [
    "",
    "?date=1995-02-30",
    "?date=1899-12-31",
    "?date=2999-01-01",
    "?date=abc",
  ]) {
    const invalid = await request.get(`/api/v1/birthday${query}`);
    expect(invalid.status(), query).toBe(400);
    const { error } = await invalid.json();
    expect(error.details, query).toEqual([
      { parameter: "date", message: expect.stringMatching(/./) },
    ]);
  }
});

test("birthday_page_covers_ages_and_screens", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // 未啟動的後端以外，主控台不可有錯誤（包含 hydration 不一致）
  page.on("console", (message) => {
    if (message.type() === "error" && !message.location().url.includes("/api/auth/")) {
      errors.push(message.text());
    }
  });
  const year = new Date().getFullYear();

  for (const [path, star] of [
    [`/birthday?date=${year - 2}-01-01&city=singapore`, "南門二"],
    [`/birthday?date=${year - 2}-01-01&city=taipei`, "天狼星"],
    [`/en/birthday?date=${year - 80}-01-01&city=london`, "Regulus"],
    ["/en/birthday", null],
  ] as const) {
    for (const width of [320, 360, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      if (star) {
        await expect(
          page.getByRole("region", { name: /你的生日星|Your birthday star/ }),
        ).toContainText(star);
      }
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, `${path} ${width}`).toBeLessThanOrEqual(width);
    }
  }
  expect(errors).toEqual([]);
});
