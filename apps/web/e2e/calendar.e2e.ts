import { expect, test } from "@playwright/test";

import { expectSection } from "./fixtures/navigation";

const LAST_YEAR = 2035;

/** 首頁與 /calendar 該指向的年份：城市當地的今年，12 月起為下一年 */
function getCurrentYear(timeZone: string): number {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone, dateStyle: "short" }).format(
    new Date(),
  );
  const [year, month] = date.split("-").map(Number);
  return Math.min(month === 12 ? year + 1 : year, LAST_YEAR);
}

test("year_page_lists_twelve_months", async ({ browser, baseURL }) => {
  test.setTimeout(60_000);
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/calendar/2027");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("2027 年天象");
  // 2027 年的月食都是半影月食
  await expect(page.locator("main")).toContainText(
    "2027 年有 2 次日食、3 次月食，月食都是肉眼幾乎看不出來的半影月食。台北看不到日食，也沒有看得到的月全食或月偏食。",
  );

  const months = page.getByRole("region", { name: "每月天象" });
  await expect(months.getByRole("heading", { level: 3 })).toHaveText(
    Array.from({ length: 12 }, (_, index) => `${index + 1}月`),
  );

  // 看不到的日食說明哪裡看得到
  const eclipse = months.getByRole("link", { name: /日全食/ });
  await expect(eclipse).toContainText("8月2日週一");
  await expect(eclipse).toContainText("台北看不到；新加坡和倫敦看得到日偏食");
  await expect(eclipse).toContainText("埃及");
  await expect(eclipse).toHaveAttribute("href", "/eclipses/total-solar-eclipse-2027-08-02");
  // 跨過午夜的時段寫明是隔天
  await expect(months.getByRole("link", { name: /火星衝/ })).toContainText(
    /2月19日週五.*\d{2}:\d{2} 到隔天 \d{2}:\d{2} 看得到/,
  );
  // 月光太強的流星雨不列為重點，但清單中有註明
  await expect(months.getByRole("link", { name: /雙子座流星雨/ })).toContainText("月光影響嚴重");
  const highlights = page.getByRole("region", { name: "2027 年重點" });
  await expect(highlights.getByRole("listitem")).toHaveCount(6);
  await expect(highlights).toContainText("2027 年最大的滿月");
  await expect(highlights).not.toContainText("雙子座流星雨");

  // 每一種連結都開得到
  const hrefs = await months
    .getByRole("link")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
  expect(hrefs.length).toBeGreaterThan(50);
  for (const href of new Set(hrefs)) {
    expect((await context.request.get(href)).status(), href).toBe(200);
  }

  // 台北 2028 年最後一天晚上的月全食，食甚已是隔年
  await page.goto("/calendar/2028");
  await expect(months.getByRole("link", { name: /月全食/ })).toContainText(
    /12月31日週日.*23:07 到隔天 \d{2}:\d{2} 看得到，隔天 00:5\d/,
  );

  // 南半球註明季節相反
  await page.goto("/calendar/2027?city=sydney");
  await expect(months.getByRole("link", { name: /夏至 \d/ })).toContainText(
    "南半球季節相反，雪梨白天最短，是冬至",
  );
  await context.close();
});

test("year_outside_range_is_not_found", async ({ request }) => {
  for (const path of [
    "/calendar/2025",
    "/calendar/2036",
    "/calendar/abc",
    "/calendar/02027",
    "/en/calendar/2036",
  ]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }

  // 行事曆檔案不受年份網址影響
  const feed = await request.get("/calendar.ics");
  expect(feed.status()).toBe(200);
  expect(feed.headers()["content-type"]).toContain("text/calendar");
});

test("calendar_without_year_redirects_to_current_year", async ({ request }) => {
  for (const [path, timeZone, location] of [
    ["/calendar", "Asia/Taipei", "/calendar/YEAR"],
    ["/calendar?city=new-york", "America/New_York", "/calendar/YEAR?city=new-york"],
    ["/en/calendar?city=sydney", "Australia/Sydney", "/en/calendar/YEAR?city=sydney"],
  ]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(302);
    expect(response.headers().location, path).toBe(
      location.replace("YEAR", String(getCurrentYear(timeZone))),
    );
  }
});

test("year_navigation_keeps_city_and_locale", async ({ page }) => {
  const heading = page.getByRole("heading", { level: 1 });
  await page.goto("/en/calendar/2034?city=tokyo");
  await expect(page.getByLabel("Observing city")).toHaveValue("tokyo");

  const years = page.getByRole("navigation", { name: "Change year" });
  await years.getByRole("link", { name: "2035" }).click();
  await expect(heading).toHaveText("2035 astronomy calendar");
  await expect(page).toHaveURL("/en/calendar/2035?city=tokyo");
  // 最後一年沒有下一年
  await expect(years.getByRole("link")).toHaveCount(1);
  await years.getByRole("link", { name: "2034" }).click();
  await expect(heading).toHaveText("2034 astronomy calendar");
  await expect(page).toHaveURL("/en/calendar/2034?city=tokyo");

  // 換城市時留在同一年，訂閱連結跟著換；尚未 hydrate 時的選擇不會送出，因此重試到網址改變為止
  const select = page.getByLabel("Observing city");
  await expect(async () => {
    await select.selectOption("tokyo");
    await select.selectOption("sydney");
    await expect(page).toHaveURL(/city=sydney$/, { timeout: 1000 });
  }).toPass();
  await expect(page.getByRole("region", { name: "Month by month" })).toContainText("Sydney");
  await expect(page).toHaveURL("/en/calendar/2034?city=sydney");
  await expect(page.getByRole("link", { name: "Subscribe to calendar" })).toHaveAttribute(
    "href",
    /^webcal:.*\/calendar\.ics\?city=sydney&lang=en$/,
  );

  await page.goto("/calendar/2026");
  await expect(page.getByRole("navigation", { name: "切換年份" }).getByRole("link")).toHaveText([
    "2027",
  ]);
});

test("year_page_prints_cleanly", async ({ page }) => {
  // 深色與夜視主題也印成白底黑字
  for (const theme of ["dark", "night"]) {
    await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
    await page.emulateMedia({ media: "screen" });
    await page.goto("/calendar/2027");
    await expect(page.locator("html")).toHaveClass(new RegExp(theme));
    await expect(page.getByRole("banner")).toBeVisible();

    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("banner")).toBeHidden();
    await expect(page.getByRole("contentinfo")).toBeHidden();
    await expect(page.getByRole("navigation")).toHaveCount(0);
    await expect(page.getByLabel("觀測城市")).toBeHidden();
    await expect(page.locator("main").getByRole("button")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "訂閱行事曆" })).toBeHidden();

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // 印出來要看得出是哪個城市
    await expect(page.getByRole("region", { name: "每月天象" })).toContainText("台北");
    await expect(page.getByRole("heading", { name: "12月" })).toBeVisible();
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(page.locator("body")).toHaveCSS("color", "rgb(0, 0, 0)");
  }

  // 兩頁內；Letter 紙較矮，新加坡 2028 年的英文版是最長的一種
  for (const [path, format] of [
    ["/calendar/2027", "A4"],
    ["/en/calendar/2028?city=singapore", "A4"],
    ["/en/calendar/2028?city=singapore", "Letter"],
  ]) {
    await page.goto(path);
    const pdf = (await page.pdf({ format, preferCSSPageSize: true })).toString("latin1");
    expect(pdf.match(/\/Type\s*\/Page\b/g)!.length, `${path} ${format}`).toBeLessThanOrEqual(2);
  }
});

test("dark_themes_print_with_light_colors", async ({ page }) => {
  const tokens = ["sky", "star", "constellation", "planet", "moon", "primary", "secondary", "card"];
  const readTokens = () =>
    page.evaluate((names) => {
      const styles = getComputedStyle(document.documentElement);
      return names.map((name) => styles.getPropertyValue(`--${name}`));
    }, tokens);
  await page.addInitScript(() => localStorage.setItem("theme", sessionStorage.theme ?? "light"));
  await page.emulateMedia({ media: "print" });
  await page.goto("/constellations/ori");
  const light = await readTokens();
  const label = page.locator("main figure svg text").first();
  const labelColor = await label.evaluate((text) => getComputedStyle(text).fill);

  for (const theme of ["dark", "night"]) {
    await page.evaluate((value) => sessionStorage.setItem("theme", value), theme);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(new RegExp(theme));
    expect(await readTokens(), theme).toEqual(light);
    await expect(label, theme).toHaveCSS("fill", labelColor);

    // 螢幕上仍是原本的主題
    await page.emulateMedia({ media: "screen" });
    expect(await readTokens(), theme).not.toEqual(light);
    await page.emulateMedia({ media: "print" });
  }

  // 固定使用深色的食相模擬，印出來也維持深色
  await page.goto("/eclipses/total-solar-eclipse-2027-08-02");
  const stage = page.locator("main .dark").first();
  expect(await stage.evaluate((el) => getComputedStyle(el).getPropertyValue("--sky"))).not.toBe(
    light[0],
  );
});

test("hidden_events_stay_readable_in_night_mode", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("theme", "night"));
  await page.goto("/calendar/2027");
  const hidden = page.getByRole("link", { name: /台北看不到/ }).last();
  await expect(hidden).toHaveCSS("color", "rgb(255, 0, 0)");
});

test("year_page_markdown_has_full_dates", async ({ request }) => {
  const zh = await (await request.get("/calendar/2027?format=md")).text();
  expect(zh).toMatch(/^\d+\. \[8月2日週一 日全食 台北看不到/m);
  const en = await (await request.get("/en/calendar/2027?format=md")).text();
  expect(en).toMatch(/^\d+\. \[Mon, Aug 2 total solar eclipse /m);
});

test("year_page_fits_small_screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  for (const path of ["/calendar/2027", "/en/calendar/2030?city=los-angeles"]) {
    await page.goto(path);
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth, path).toBeLessThanOrEqual(320);
  }
});

test("year_pages_are_indexed_and_linked", async ({ page, request, baseURL }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (let year = 2026; year <= LAST_YEAR; year++) {
    expect(sitemap).toContain(`<loc>${baseURL}/calendar/${year}</loc>`);
    expect(sitemap).toContain(`<loc>${baseURL}/en/calendar/${year}</loc>`);
  }
  // 沒有年份的網址只負責轉址，不收錄
  expect(sitemap).not.toContain("/calendar</loc>");

  const html = await (await request.get("/calendar/2027?city=tokyo")).text();
  expect(html).toContain("<title>2027 年天象：日食、月食、流星雨日期</title>");
  expect(html).toMatch(/<meta name="description" content="2027 年有 2 次日食、3 次月食[^"]+"/);
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/calendar/2027"/>`);
  expect(html).toContain('"@type":"BreadcrumbList"');
  expect(html).toContain("/og/calendar.zh-TW.jpg");
  const en = await (await request.get("/en/calendar/2027")).text();
  expect(en).toContain(
    "<title>2027 astronomy calendar: eclipses, meteor showers and full moons</title>",
  );

  await page.goto("/?city=new-york");
  const year = getCurrentYear("America/New_York");
  const link = page.getByRole("link", { name: `${year} 年整年天象` });
  await expect(link).toHaveAttribute("href", `/calendar/${year}?city=new-york`);
  await link.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${year} 年天象`);
  await expectSection(page, "天象", "整年天象");
});

test("current_solar_term_is_shown", async ({ page }) => {
  // 12 月要查的是今年的冬至，因此連到今年，不是整年天象預設的下一年
  const year = new Date().toLocaleDateString("sv", { timeZone: "Asia/Taipei" }).slice(0, 4);
  await page.goto("/sun?city=taipei");
  await page.getByRole("link", { name: "二十四節氣" }).click();
  await expect(page).toHaveURL(`/calendar/${year}?city=taipei#solar-terms`);
  const section = page.getByRole("region", { name: `${year} 年二十四節氣` });
  await expect(section.getByRole("heading", { level: 2 })).toBeInViewport();
  await expect(section).toContainText(/(今天是|現在的節氣是)[\u4e00-\u9fff]{2}，/);
  await expect(section).toContainText(/下一個是[\u4e00-\u9fff]{2}，.*(就是明天|還有 \d+ 天)/);
  await expect(section.getByRole("listitem")).toHaveCount(24);

  // 其他年份沒有「現在」
  await page.goto("/calendar/2031");
  await expect(page.getByRole("region", { name: "2031 年二十四節氣" })).not.toContainText(
    /現在|今天/,
  );
});
