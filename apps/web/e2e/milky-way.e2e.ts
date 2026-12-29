import { expect, test, type Page } from "@playwright/test";

import {
  findNextNight,
  getMilkyWayNight,
  getMilkyWayNights,
  getTonightDate,
} from "../src/lib/astronomy/milky-way";
import { addDays } from "../src/lib/calendar-date";
import { resolveCity } from "../src/lib/cities";
import { formatTime } from "../src/lib/format-time";

const TAIPEI = resolveCity("taipei");
const LONDON_REASON = "倫敦緯度太高，銀河最亮的部分（銀河中心）整年都很低";

const getSlider = (page: Page) => page.getByRole("slider", { name: "選擇日期" });
const getPlot = (page: Page) => page.getByRole("img", { name: /12 months|12 個月/ });
const getDetail = (page: Page) => page.getByTestId("night-detail");
const getField = (page: Page) => page.getByLabel("跳到哪一晚（以開始的日期為準）");

/** hydrate 之前按鍵不會有反應，因此重試到日期改變 */
async function waitForHydration(page: Page) {
  const slider = getSlider(page);
  await expect(async () => {
    await slider.press("End");
    await expect(slider).toHaveAttribute("aria-valuenow", "365", { timeout: 500 });
  }).toPass();
}

test("milky_way_page_answers_tonight", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/milky-way");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("台北什麼時候看得到銀河？");

  const tonight = getMilkyWayNight(getTonightDate(new Date(), TAIPEI), TAIPEI);
  const answer = page.getByTestId("milky-way-answer");
  await expect(answer).toContainText("銀河最亮的部分（銀河中心）");
  await expect(answer).toContainText("市區看不到");
  // 不論今晚看不看得到，都寫出最近一次的時段
  const next = tonight.reason ? findNextNight(tonight.date, TAIPEI)! : tonight;
  await expect(answer).toContainText(tonight.reason ? "今晚在台北看不到" : /今晚.*(看得到|過了)/);
  await expect(answer).toContainText(
    formatTime(new Date(next.windows[0].start), "zh-TW", TAIPEI.timeZone),
  );

  // 整年的圖與逐月清單都在伺服器輸出
  await expect(page.getByRole("img", { name: /^未來 12 個月/ })).toBeVisible();
  await expect(page.getByTestId("month-best")).toHaveCount(13);
  await expect(page.getByRole("link", { name: "看接下來的流星雨" })).toHaveAttribute(
    "href",
    "/meteor-showers",
  );
  // 沒有 JavaScript 時以表單送出日期，不顯示按了沒有反應的控制項
  await expect(getSlider(page)).toBeHidden();
  await expect(page.getByRole("button", { name: "後一天" })).toBeHidden();
  await expect(page.getByText(/方向鍵/)).toBeHidden();
  const date = addDays(tonight.date, 100);
  await getField(page).fill(date);
  await page.getByRole("button", { name: "前往" }).click();
  await expect(getDetail(page).getByRole("time").first()).toHaveAttribute("datetime", date);

  await page.goto("/milky-way?city=london");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("倫敦什麼時候看得到銀河？");
  await expect(answer).toContainText(LONDON_REASON);
  await context.close();
});

test("changing_city_updates_answer", async ({ page }) => {
  await page.goto("/milky-way");
  await waitForHydration(page);
  await page.getByLabel("觀測城市").selectOption("london");
  await expect(page.getByTestId("milky-way-answer")).toContainText(LONDON_REASON);
  await page.getByLabel("觀測城市").selectOption("sydney");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("雪梨什麼時候看得到銀河？");
  await expect(page.getByTestId("milky-way-answer")).not.toContainText(LONDON_REASON);
});

for (const [name, viewport] of Object.entries({
  desktop: { width: 1280, height: 900 },
  phone: { width: 320, height: 800 },
})) {
  test(`selecting_night_shows_details ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const first = getTonightDate(new Date(), TAIPEI);
    const nights = getMilkyWayNights(first, 366, TAIPEI);
    await page.goto("/milky-way?city=taipei&date=invalid");
    const slider = getSlider(page);
    const time = getDetail(page).getByRole("time").first();
    // 無效的日期視為今晚
    await expect(time).toHaveAttribute("datetime", first);
    await waitForHydration(page);
    await expect(time).toHaveAttribute("datetime", nights[365].date);
    await expect(page).toHaveURL(`/milky-way?city=taipei&date=${nights[365].date}`);

    await slider.press("Home");
    await expect(time).toHaveAttribute("datetime", first);
    // 今晚不必寫在網址
    await expect(page).toHaveURL("/milky-way?city=taipei");
    await slider.press("ArrowRight");
    await expect(time).toHaveAttribute("datetime", nights[1].date);
    await slider.press("PageUp");
    const month = Number((await slider.getAttribute("aria-valuenow"))!);
    expect(month).toBeGreaterThanOrEqual(29);
    expect(month).toBeLessThanOrEqual(32);
    await slider.press("ArrowUp");
    expect(Number(await slider.getAttribute("aria-valuenow"))).toBeGreaterThan(56);

    // 內容長短不同，下方的版面都不移動
    const list = page.getByTestId("month-best").first();
    const getTop = () => list.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    const top = await getTop();
    for (const reason of [null, "sun", "moon"]) {
      const night = nights.find((item) => item.reason === reason)!;
      await getField(page).fill(night.date);
      await expect(time).toHaveAttribute("datetime", night.date);
      await expect(getDetail(page)).toContainText(
        reason ? /看不到/ : formatTime(new Date(night.windows[0].start), "zh-TW", TAIPEI.timeZone),
      );
      expect(await getTop()).toBe(top);
    }

    // 點選圖的中間，大約是半年後
    await slider.click();
    await expect
      .poll(async () => Math.abs(Number(await slider.getAttribute("aria-valuenow")) - 183))
      .toBeLessThan(4);
    const selected = (await time.getAttribute("datetime"))!;
    await expect(page).toHaveURL(`/milky-way?city=taipei&date=${selected}`);
    await page.reload();
    await expect(time).toHaveAttribute("datetime", selected);

    // 選取線旁標出日期，在頭尾也不超出圖
    const tag = page.getByTestId("selected-date");
    await waitForHydration(page);
    for (const [key, date] of [
      ["End", nights[365].date],
      ["Home", first],
    ]) {
      await slider.press(key);
      const [, month, day] = date.split("-").map(Number);
      await expect(tag).toHaveText(`${month}月${day}日`);
      const plot = (await slider.boundingBox())!;
      const box = (await tag.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(plot.x - 1);
      expect(box.y).toBeGreaterThanOrEqual(plot.y - 1);
      expect(box.x + box.width).toBeLessThanOrEqual(plot.x + plot.width + 1);
      expect(box.y + box.height).toBeLessThanOrEqual(plot.y + plot.height + 1);
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}

test("chart_labels_do_not_overlap", async ({ page }) => {
  for (const width of [320, 640, 820]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/milky-way");
    const plot = (await getPlot(page).boundingBox())!;
    const labels = page.getByTestId("chart-label");
    await expect(labels.filter({ hasText: "Visible" })).toBeVisible();
    const boxes = await labels.evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().toJSON() as DOMRect),
    );
    for (const [index, a] of boxes.entries()) {
      expect(a.left, `${width}`).toBeGreaterThanOrEqual(plot.x);
      expect(a.right, `${width}`).toBeLessThanOrEqual(plot.x + plot.width);
      for (const b of boxes.slice(index + 1)) {
        const isApart =
          a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
        expect(isApart, `${width}`).toBe(true);
      }
    }
  }
});

test("chart_instructions_are_not_printed", async ({ page }) => {
  await page.goto("/milky-way");
  await expect(page.getByText(/方向鍵/)).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByText(/方向鍵/)).toBeHidden();
  await expect(page.getByText(/每一條是一晚/)).toBeVisible();
});

test("milky_way_page_is_indexed", async ({ request, baseURL }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain(`<loc>${baseURL}/milky-way</loc>`);
  expect(sitemap).toContain(`<loc>${baseURL}/en/milky-way</loc>`);
  expect(await (await request.get("/llms.txt")).text()).toContain("/milky-way");

  for (const [path, title, question] of [
    ["/milky-way", /銀河幾月看得到.*今晚看得到銀河嗎/, "台灣幾月看得到銀河？"],
    [
      "/en/milky-way",
      /When can you see the Milky Way/,
      "Why can’t I see it in the northern winter?",
    ],
  ] as const) {
    const html = await (await request.get(path)).text();
    expect(/<title>([^<]+)<\/title>/.exec(html)![1]).toMatch(title);
    expect(html).toMatch(/<meta name="description" content="[^"]{40,}"/);
    expect(html).toContain(`<link rel="canonical" href="${baseURL}${path}"/>`);
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).toContain(question);
    const [, image] = /property="og:image" content="([^"]+)"/.exec(html)!;
    expect(image).toContain("/og/milky-way.");
    expect((await request.get(image)).headers()["content-type"]).toBe("image/jpeg");
  }

  const markdown = await (await request.get("/milky-way?format=md")).text();
  expect(markdown).toContain("每個月最好的幾晚");
  expect(markdown).toContain("每一條是一晚");
  expect(markdown).not.toContain("方向鍵");
  for (let month = 1; month <= 12; month++) {
    expect(markdown).toMatch(new RegExp(`\\d{4}年${month}月`));
  }
  // 主要的入口
  expect(await (await request.get("/constellations")).text()).toContain('href="/milky-way"');
  expect(await (await request.get("/")).text()).toContain('href="/milky-way"');
});
