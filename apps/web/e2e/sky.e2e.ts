import { expect, type Page, test } from "@playwright/test";

import { optionalYear } from "./fixtures/optional-year";

const EVENING = "date=2027-01-01&time=21%3A00";

/** 把滑桿移動幾分鐘 */
async function drag(page: Page, minutes: number) {
  const slider = page.getByRole("slider", { name: "拖曳時間" });
  await slider.evaluate((element, offset) => {
    const input = element as HTMLInputElement;
    const { set } = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!;
    set!.call(input, String(input.valueAsNumber + offset * 60_000));
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, minutes);
}

const readChart = (page: Page) =>
  page
    .getByRole("img", { name: /的星圖$/ })
    .locator("path")
    .first()
    .getAttribute("d");

test("slider_turns_the_sky", async ({ page }) => {
  await page.goto(`/sky?${EVENING}`);
  const title = page.getByRole("heading", { level: 1 });
  const answer = page.getByTestId("sky-answer");
  await expect(answer).toContainText("土星在天上，沒有月光。");
  const before = await readChart(page);

  // 恆星資料與換頁資料都不必重新向伺服器要
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/sky.data")) requests.push(request.url());
  });
  await expect(async () => {
    await drag(page, 0);
    await page.getByRole("slider", { name: "拖曳時間" }).focus();
    await drag(page, 300);
    await expect(title).toHaveText(optionalYear("台北2027年1月2日 02:00 的星空"), {
      timeout: 1000,
    });
  }).toPass();
  await expect(answer).toContainText("木星和火星在天上，月亮照亮 31%。");
  await expect(page).toHaveURL("/sky?date=2027-01-02&time=02%3A00");
  expect(await readChart(page)).not.toBe(before);
  // 木星升高之後，比天狼星亮
  await expect(page.getByTestId("brightest").getByRole("listitem").first()).toContainText("木星");
  expect(requests).toEqual([]);

  // 重新整理後由伺服器計算，內容相同
  const [chart, around, brightest] = [
    await readChart(page),
    await page.getByRole("region", { name: "朝哪邊看" }).innerText(),
    await page.getByTestId("brightest").innerText(),
  ];
  await page.reload();
  expect(await readChart(page)).toBe(chart);
  expect(await page.getByRole("region", { name: "朝哪邊看" }).innerText()).toBe(around);
  expect(await page.getByTestId("brightest").innerText()).toBe(brightest);
});

test("moon_shape_hydrates_cleanly", async ({ page }) => {
  // 這一刻的月亮形狀，伺服器與瀏覽器算出的末位小數不同
  const errors: string[] = [];
  page.on("console", (message) => {
    if (/hydrat/i.test(message.text())) errors.push(message.text());
  });
  await page.goto("/en/sky?city=london&date=2027-06-23&time=00%3A00");
  await expect(async () => {
    await page.getByRole("button", { name: "Play" }).click({ timeout: 1000 });
    await expect(page.getByRole("button", { name: "Pause" })).toBeVisible({ timeout: 1000 });
  }).toPass();
  expect(errors).toEqual([]);
});

test("date_and_time_fields_change_the_sky", async ({ page }) => {
  await page.goto(`/sky?${EVENING}&city=tokyo`);
  const title = page.getByRole("heading", { level: 1 });
  const time = page.getByLabel("時刻", { exact: true });
  await expect(async () => {
    await time.fill("19:30");
    await expect(title).toHaveText(optionalYear("東京2027年1月1日 19:30 的星空"), {
      timeout: 1000,
    });
  }).toPass();

  // 換到另一天要向伺服器取得新的內容
  await page.getByRole("button", { name: "後一天" }).click();
  await page.getByRole("button", { name: "後一天" }).click();
  await expect(title).toHaveText(optionalYear("東京2027年1月3日 19:30 的星空"));
  await expect(page).toHaveURL(/date=2027-01-03&time=19%3A30/);
  await expect(page).toHaveURL(/city=tokyo/);

  await page.getByRole("link", { name: "現在" }).click();
  await expect(page).toHaveURL("/sky?city=tokyo");
});

test("slow_network_keeps_the_chosen_moment", async ({ page }) => {
  await page.goto(`/sky?${EVENING}`, { waitUntil: "networkidle" });
  await page.route("**/*.data*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.continue();
  });
  const title = page.getByRole("heading", { level: 1 });
  const next = page.getByRole("button", { name: "後一天" });

  await page.getByLabel("日期", { exact: true }).focus();
  await page.keyboard.type("12252027", { delay: 260 });
  await expect(title).toHaveText(optionalYear("台北2027年12月25日 21:00 的星空"));
  for (let count = 0; count < 10; count += 1) {
    await next.click();
    await page.waitForTimeout(120);
  }
  await expect(title).toHaveText(optionalYear("台北2028年1月4日 21:00 的星空"));
  await expect(page).toHaveURL("/sky?date=2028-01-04&time=21%3A00");

  // 換城市途中再換日期，保留當地的時刻
  await page.getByLabel("觀測城市").selectOption("london");
  await page.waitForTimeout(100);
  await next.click();
  await expect(title).toHaveText(optionalYear("倫敦2028年1月5日 21:00 的星空"));
  await expect(page).toHaveURL(/date=2028-01-05&time=21%3A00/);
});

test("sky_can_be_played", async ({ page }) => {
  await page.goto(`/sky?${EVENING}`);
  const title = page.getByRole("heading", { level: 1 });
  const play = page.getByRole("button", { name: "播放" });
  const pause = page.getByRole("button", { name: "暫停" });
  await expect(async () => {
    await play.click();
    await expect(pause).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(title).toContainText(/2[2-9]:|2[23]:|00:|01:/);
  await pause.click();
  const stopped = await title.innerText();
  await page.waitForTimeout(600);
  expect(await title.innerText()).toBe(stopped);
  // 停下來才寫進網址
  await expect(page).toHaveURL(/time=(2[1-3]|0\d)%3A\d\d/);
});

test("now_link_and_back_stop_playback", async ({ page }) => {
  const title = page.getByRole("heading", { level: 1 });
  const play = page.getByRole("button", { name: "播放" });
  // 選一個不會是「今天」的日期，才分得出已經回到現在
  for (const search of ["", "?date=2100-01-01&time=21%3A00"]) {
    await page.goto(`/sky${search}`, { waitUntil: "networkidle" });
    await play.click();
    await expect(page.getByRole("button", { name: "暫停" })).toBeVisible();
    await page.waitForTimeout(700);
    await page.getByRole("link", { name: "現在" }).click();
    await expect(play).toBeVisible();
    await expect(page).toHaveURL("/sky");
    await expect(title).not.toContainText("2100年");
    const now = await title.innerText();
    await page.waitForTimeout(900);
    expect(await title.innerText()).toBe(now);
    await expect(page).toHaveURL("/sky");
  }
  // 拖曳後馬上按現在，也以現在為準
  const now = await title.innerText();
  await drag(page, 120);
  await page.getByRole("link", { name: "現在" }).click();
  await page.waitForTimeout(900);
  expect(await title.innerText()).toBe(now);
  await expect(page).toHaveURL("/sky");
});

test("playback_stops_at_the_end_of_the_day", async ({ page }) => {
  await page.goto("/sky?date=2027-01-02&time=10%3A30", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "播放" }).click();
  await expect(page).toHaveURL("/sky?date=2027-01-02&time=11%3A55");
  await page.waitForTimeout(800);
  await expect(page.getByRole("button", { name: "播放" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    optionalYear("台北2027年1月2日 11:55 的星空"),
  );
  // 停在終點時，再按一次從頭開始
  await page.getByRole("button", { name: "播放" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("1月1日");
});

test("dragging_while_loading_keeps_the_new_date", async ({ page }) => {
  await page.goto(`/sky?${EVENING}`, { waitUntil: "networkidle" });
  await page.route("**/*.data*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await route.continue();
  });
  await page.getByRole("button", { name: "後一天" }).click();
  await page.waitForTimeout(600);
  await drag(page, 30);
  await expect(page).toHaveURL("/sky?date=2027-01-02&time=21%3A30", { timeout: 10_000 });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    optionalYear("台北2027年1月2日 21:30 的星空"),
  );
});

test("dragging_stays_inside_the_supported_dates", async ({ page }) => {
  const title = page.getByRole("heading", { level: 1 });
  await page.goto("/sky?date=2100-12-31&time=21%3A00", { waitUntil: "networkidle" });
  await drag(page, 300);
  await expect(title).toHaveText("台北2100年12月31日 23:55 的星空");
  await expect(page).toHaveURL("/sky?date=2100-12-31&time=23%3A55");
  await page.goto("/sky?date=1900-01-01&time=03%3A00", { waitUntil: "networkidle" });
  await drag(page, -300);
  await expect(title).toHaveText("台北1900年1月1日 00:00 的星空");
  await expect(page).toHaveURL("/sky?date=1900-01-01&time=00%3A00");
});

test("city_can_change_while_playing", async ({ page }) => {
  await page.goto(`/sky?${EVENING}`, { waitUntil: "networkidle" });
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.getByRole("button", { name: "播放" }).click();
  await page.waitForTimeout(500);
  await page.getByLabel("觀測城市").selectOption("tokyo");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("東京", { timeout: 3000 });
});

test("sky_page_works_without_script", async ({ browser, baseURL, request }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`/sky?${EVENING}`);
  await expect(page.getByTestId("sky-answer")).toContainText("土星在天上");
  await expect(
    page.getByRole("img", { name: /^台北 (2027年)?1月1日 21:00 的星圖$/ }),
  ).toBeVisible();
  await expect(page.getByRole("slider")).toBeHidden();
  await expect(page.getByRole("region", { name: "朝哪邊看" })).toContainText("天狼星 30°");

  await page.getByLabel("時刻", { exact: true }).fill("23:00");
  await page.getByRole("form", { name: "選擇時刻" }).getByRole("button", { name: "查詢" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    optionalYear("台北2027年1月1日 23:00 的星空"),
  );
  await context.close();

  const english = await (await request.get(`/en/sky?${EVENING}&city=london`)).text();
  expect(english).toContain(`<link rel="canonical" href="${baseURL}/en/sky"/>`);
});

test("sky_page_fits_small_screens", async ({ playwright, baseURL }) => {
  for (const [width, fontSize] of [
    [320, 16],
    [360, 24],
  ]) {
    const browser = await playwright.chromium.launch({
      args: [`--blink-settings=defaultFontSize=${fontSize}`],
    });
    const page = await browser.newPage({ baseURL, viewport: { width, height: 740 } });
    for (const path of [`/sky?${EVENING}`, `/en/sky?${EVENING}&city=los-angeles`]) {
      await page.goto(path);
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, `${path} ${width} ${fontSize}`).toBeLessThanOrEqual(width);
    }
    await browser.close();
  }
});

test("sky_page_is_linked_and_indexed", async ({ page, request, baseURL }) => {
  await page.goto("/?city=tokyo");
  await page.getByRole("link", { name: "換日期與時刻，看星空怎麼轉動" }).click();
  await expect(page).toHaveURL("/sky?city=tokyo");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("東京");
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name: "任何時刻的星空" }),
  ).toHaveAttribute("href", "/sky?city=tokyo");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  const english = await (await request.get("/en/sky")).text();
  for (const path of ["/sky", "/en/sky"]) {
    expect(sitemap).toContain(`<loc>${baseURL}${path}</loc>`);
  }
  expect(english).toContain(`<meta property="og:image" content="${baseURL}/og/sky.en.jpg"/>`);
  expect((await request.get("/og/sky.en.jpg")).status()).toBe(200);
  const markdown = await (await request.get("/sky?date=2027-01-01&time=21%3A00&format=md")).text();
  expect(markdown).toContain("土星在天上，沒有月光。");
  expect(markdown).toContain("**東方**: 參宿四");
});
