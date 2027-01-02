import { expect, test } from "@playwright/test";

import { resolveCity } from "../src/lib/cities";
import { HISTORY_EVENTS } from "../src/lib/history/history-events.server";
import { getTodaysHistory } from "../src/lib/history/history.server";

/** 伺服器用的是真實時間，預期的內容以相同的資料計算 */
function getExpected(cityId: string) {
  const { events, next } = getTodaysHistory(new Date(), resolveCity(cityId));
  return { isToday: events.length > 0, events: events.length > 0 ? events : next.events };
}

test("history_page_lists_whole_year", async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto("/history");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("太空史上的今天");
  const { isToday, events } = getExpected("taipei");
  const answer = page.getByTestId("history-answer");
  await expect(answer).toContainText(isToday ? "年的今天" : /離今天最近的太空大事在 \d+ 天/);
  await expect(answer.getByRole("link", { name: events[0].text["zh-TW"].title })).toHaveAttribute(
    "href",
    `#${events[0].id}`,
  );

  const year = page.getByRole("region", { name: "整年的大事" });
  await expect(year.getByRole("heading", { level: 3 })).toHaveText(
    Array.from({ length: 12 }, (_, index) => `${index + 1}月`),
  );
  // 只展開有標示的那個月，其他月份收合，內容仍在網頁裡
  await expect(year.locator("li:has(time)")).toHaveCount(HISTORY_EVENTS.length);
  await expect(year.locator("details[open]")).toHaveCount(1);
  await expect(year).toContainText("世界時");
  // 今天或下一則標示出來
  await expect(page.locator(`[id="${events[0].id}"]`)).toContainText(
    isToday ? "今天" : "最近的一則",
  );

  const landing = page.locator("#apollo-11-landing");
  // 七月時這個月份已經展開，再點會收合
  if (!(await landing.isVisible())) {
    await year.getByRole("heading", { level: 3, name: "7月", exact: true }).click();
  }
  await expect(landing.locator("time")).toHaveText("7月20日 1969");
  await expect(landing.getByRole("link", { name: "維基百科" })).toHaveAttribute(
    "href",
    "https://en.wikipedia.org/wiki/Apollo_11",
  );
  await expect(landing.getByRole("link", { name: "月球登陸地點" })).toHaveAttribute(
    "href",
    "/moon-landings?site=apollo-11",
  );

  // 月份連結捲到該月，標題不被黏在上方的月份蓋住
  const months = page.getByRole("navigation", { name: "月份" });
  await months.getByRole("link", { name: "9月" }).click();
  await expect(page).toHaveURL("/history#month-9");
  const getBottom = async () => {
    const box = (await months.boundingBox())!;
    return box.y + box.height;
  };
  const september = year.getByRole("heading", { level: 3, name: "9月" });
  await expect(september).toBeInViewport({ ratio: 1 });
  expect((await september.boundingBox())!.y).toBeGreaterThanOrEqual(await getBottom());
  await context.close();
});

test("history_link_scrolls_to_event", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  for (const viewport of [
    { width: 320, height: 640 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("about:blank");
    await page.goto("/en/history#apollo-11-landing", { waitUntil: "networkidle" });

    const landing = page.locator("#apollo-11-landing");
    await expect(landing.getByText("Apollo 11 lands")).toBeInViewport({ ratio: 1 });
    const { y } = (await landing.boundingBox())!;
    expect(y).toBeLessThan(viewport.height / 3);
    // 最上層的元素就是這一則，沒有被月份蓋住
    const isUncovered = await landing.evaluate((item) => {
      const { left, top } = item.getBoundingClientRect();
      return item.contains(document.elementFromPoint(left + 10, top + 14));
    });
    expect(isUncovered).toBe(true);
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(viewport.width);
  }
  expect(errors).toEqual([]);
});

test("history_restores_open_months_and_prints_them_all", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/history?date=2026-01-01", { waitUntil: "networkidle" });
  const july = page.getByRole("heading", { level: 3, name: "7月", exact: true });
  const landing = page.locator("#apollo-11-landing");
  const related = landing.getByRole("link", { name: "月球登陸地點" });
  await july.click();
  await related.scrollIntoViewIfNeeded();

  // 站內連結、重新整理與整頁換掉之後返回，都回到原來的位置
  await related.click();
  await expect(page).toHaveURL(/moon-landings/);
  await page.goBack();
  await expect(related).toBeInViewport();
  await page.reload({ waitUntil: "networkidle" });
  await expect(related).toBeInViewport();
  await page.goto("/robots.txt");
  await page.goBack({ waitUntil: "networkidle" });
  await expect(related).toBeInViewport();

  // 換城市是新的一筆瀏覽紀錄，也要記得展開的月份
  const city = page.getByRole("combobox", { name: "今天以哪個城市為準" });
  await city.selectOption("los-angeles");
  // 網址先變，內容隨後才換；等內容換好再點，才是訪客看到的情況
  await expect(related).toHaveAttribute("href", /city=los-angeles/);
  await related.scrollIntoViewIfNeeded();
  await related.click();
  await expect(page).toHaveURL(/moon-landings/);
  await page.goBack();
  await expect(related).toBeInViewport();

  // 網址帶月份時重新整理，停在原來的位置
  await page
    .getByRole("navigation", { name: "月份" })
    .getByRole("link", { name: "7月", exact: true })
    .click();
  await expect(page).toHaveURL(/#month-7$/);
  await related.scrollIntoViewIfNeeded();
  await page.reload({ waitUntil: "networkidle" });
  await expect(related).toBeInViewport();

  // 換日期時只展開標示的那個月
  await page.getByLabel("查哪一天").fill("2026-07-20");
  await expect(page.locator("details[data-month][open]")).toHaveCount(1);
  await expect(landing).toBeVisible();

  // 收合的月份也印得出來
  const hidden = page.locator('[data-month="3"] time').first();
  expect(await hidden.evaluate((time) => time.checkVisibility())).toBe(false);
  await page.emulateMedia({ media: "print" });
  expect(await hidden.evaluate((time) => time.checkVisibility())).toBe(true);
});

test("history_uses_city_date", async ({ page }) => {
  await page.goto("/history");
  // 尚未 hydrate 時的選擇不會送出，因此重試到網址改變為止
  const select = page.getByRole("combobox", { name: "今天以哪個城市為準" });
  await expect(async () => {
    await select.selectOption("tokyo");
    await select.selectOption("los-angeles");
    await expect(page).toHaveURL("/history?city=los-angeles", { timeout: 1_000 });
  }).toPass();

  const [event] = getExpected("los-angeles").events;
  await expect(
    page.getByTestId("history-answer").getByRole("link", { name: event.text["zh-TW"].title }),
  ).toBeVisible();

  // 執行 JavaScript 時月份連結一樣可用，並保留城市
  await page.getByRole("navigation", { name: "月份" }).getByRole("link", { name: "10月" }).click();
  await expect(page).toHaveURL("/history?city=los-angeles#month-10");
  await expect(page.getByRole("heading", { level: 3, name: "10月" })).toBeInViewport({ ratio: 1 });
});

test("history_page_is_indexed", async ({ request, baseURL }) => {
  const html = await (await request.get("/history")).text();
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  expect(title).toContain("太空史上的今天");
  expect(title).toContain("歷史上的今天");
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/history"`);
  expect(html).toMatch(/<meta property="og:image" content="[^"]+\/og\/history\.zh-TW\.jpg"/);
  const jsonLd = JSON.parse(
    html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1],
  );
  expect(jsonLd.itemListElement.map(({ item }: { item: string }) => item)).toEqual([
    `${baseURL}/`,
    `${baseURL}/history`,
  ]);
  expect(await (await request.get("/en/history")).text()).toMatch(
    /<title>[^<]*This day in space history[^<]*<\/title>/,
  );

  const sitemap = await (await request.get("/sitemap.xml")).text();
  const llms = await (await request.get("/llms.txt")).text();
  for (const path of ["/history", "/en/history"]) {
    expect(sitemap).toContain(`<loc>${baseURL}${path}</loc>`);
    expect(llms).toContain(`](${baseURL}${path}): `);
  }

  const markdown = await (await request.get("/history?format=md")).text();
  for (const { text } of HISTORY_EVENTS) expect(markdown).toContain(text["zh-TW"].title);
  expect(markdown).toMatch(/7月20日\s+1969/);
  // 導覽與探測器頁都連得到
  expect(await (await request.get("/probes")).text()).toContain('href="/history"');
});

test("history_page_changes_date", async ({ page }) => {
  await page.goto("/history?date=1995-07-20");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("太空史上的 7月20日");
  const answer = page.getByTestId("history-answer");
  await expect(answer).toContainText("阿波羅 11 號降落月球");

  // hydrate 之前按了沒有反應，因此重試到網址改變
  await expect(async () => {
    await page.getByRole("button", { name: "今天", exact: true }).click();
    await expect(page).toHaveURL(/\/history$/, { timeout: 1000 });
  }).toPass();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("太空史上的今天");
});
