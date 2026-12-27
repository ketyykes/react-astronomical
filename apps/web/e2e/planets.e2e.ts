import { expect, test, type Page } from "@playwright/test";

const PLANETS = ["水星", "金星", "火星", "木星", "土星", "天王星", "海王星"];
const NAKED_EYE_PLANETS = PLANETS.slice(0, 5);

function getPlanetItems(page: Page) {
  return page
    .getByRole("region", { name: "七顆行星今晚怎麼找" })
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { level: 3 }) });
}

test("planets_page_answers_tonight", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  const response = await page.goto("/planets?city=taipei");
  expect(response?.status()).toBe(200);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${baseURL}/planets`);

  // 看得到的行星隨日期改變，因此由清單推算開頭那句應有的內容
  const items = getPlanetItems(page);
  await expect(items.getByRole("heading")).toHaveText(PLANETS);
  const visible = { 傍晚: [], 整夜: [], 深夜: [], 清晨: [] } as Record<string, string[]>;
  for (const [index, name] of PLANETS.entries()) {
    const text = (await items.nth(index).textContent())!;
    const period = text.match(/傍晚|整夜|深夜|清晨|今晚看不到/)![0];
    if (period === "今晚看不到") {
      expect(text, name).toMatch(/太陽太近|不會全暗|地平線下|位置太低/);
      continue;
    }
    // 起訖、最佳時刻、方位、仰角、亮度、星座與器材
    expect(text, name).toMatch(/\d+月\d+日 \d{2}:\d{2} 到 (\d+月\d+日 )?\d{2}:\d{2}/);
    expect(text, name).toMatch(/\d{2}:\d{2} 位置最高.*\d{2} 度/);
    expect(text, name).toMatch(/亮度.*\d\.\d.*星座.*座.*器材.*(肉眼|雙筒望遠鏡)/);
    if (NAKED_EYE_PLANETS.includes(name)) {
      visible[period].push(name);
    }
  }

  const answer = page.getByText(/^\d+月\d+日這一晚，在台北用肉眼看/);
  const count = Object.values(visible).flat().length;
  if (count === 0) {
    await expect(answer).toContainText("看不到任何一顆行星");
  } else {
    await expect(answer).toContainText(`看得到 ${count} 顆行星：`);
    for (const [period, names] of Object.entries(visible)) {
      const group = (await answer.textContent())!.match(`${period}有([^，。]+)`)?.[1] ?? "";
      expect(group.match(/[水金火木土]星/g) ?? [], period).toEqual(names);
    }
  }
  await context.close();
});

/** 時間軸只標出時與分；由清單中的時刻往前（日落）或往後（日出）找最近的那一刻 */
function getNearestTime(date: number, label: string, direction: 1 | -1): number {
  const MINUTE = 60_000;
  const DAY = 24 * 60 * MINUTE;
  const [hours, minutes] = label
    .match(/\d{2}:\d{2}/)![0]
    .split(":")
    .map(Number);
  // 台北時間固定為 UTC+8
  const target = ((hours - 8) * 60 + minutes) * MINUTE;
  const distance = (((target - date) * direction) % DAY) + DAY;
  return date + direction * (distance % DAY);
}

test("timeline_bars_match_table", async ({ page }) => {
  await page.goto("/planets?city=taipei");
  const section = page.getByRole("region", { name: "今晚從日落到日出" });
  await expect(section).toHaveText(/\d+月\d+日 \d{2}:\d{2} 日落，.*天色全暗，.*\d{2}:\d{2} 日出/);

  const rows = section.getByTestId("timeline-row");
  const items = getPlanetItems(page);
  let visibleCount = 0;
  for (const [index, name] of PLANETS.entries()) {
    const row = rows.filter({ has: page.getByText(name, { exact: true }) });
    const times = await items
      .nth(index)
      .locator("time")
      .evaluateAll((elements) => elements.map((el) => Date.parse(el.getAttribute("datetime")!)));
    if (times.length === 0) {
      await expect(row, name).toHaveCount(0);
      await expect(section.getByText(/^今晚看不到/)).toContainText(name);
      continue;
    }

    visibleCount += 1;
    const [start, end, best] = times;
    const sunset = getNearestTime(start, (await section.getByText(/^日落/).textContent())!, -1);
    const sunrise = getNearestTime(end, (await section.getByText(/^日出/).textContent())!, 1);
    const getTime = (percent: string | null) => {
      const ratio = Number.parseFloat(percent!) / 100;
      expect(ratio, name).toBeGreaterThanOrEqual(0);
      expect(ratio, name).toBeLessThanOrEqual(1);
      return sunset + ratio * (sunrise - sunset);
    };
    const bar = row.getByTestId("timeline-bar");
    const drawn = [
      getTime(await bar.getAttribute("x1")),
      getTime(await bar.getAttribute("x2")),
      getTime(await row.getByTestId("timeline-best").getAttribute("cx")),
    ];
    // 日落與日出的標示只到分鐘
    for (const [position, time] of [start, end, best].entries()) {
      expect(Math.abs(drawn[position] - time), name).toBeLessThan(90_000);
    }
  }
  await expect(rows).toHaveCount(visibleCount);
});

test("planets_follow_selected_city", async ({ page }) => {
  await page.goto("/planets");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^台北/);
  const items = getPlanetItems(page);
  const taipeiTexts = await items.allTextContents();

  // 尚未 hydrate 時的選擇不會送出，因此重試到網址改變為止
  const select = page.getByRole("combobox", { name: "觀測城市" });
  await expect(async () => {
    await select.selectOption("taipei");
    await select.selectOption("tokyo");
    await expect(page).toHaveURL("/planets?city=tokyo", { timeout: 1000 });
  }).toPass();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^東京/);
  await expect(page.getByText(/^\d+月\d+日這一晚，在東京用肉眼看/)).toBeVisible();
  expect(await items.allTextContents()).not.toEqual(taipeiTexts);

  // 所有時刻都以東京當地時間顯示
  const formatter = new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const times = items.locator("time");
  expect(await times.count()).toBeGreaterThan(0);
  for (const time of await times.all()) {
    const date = new Date((await time.getAttribute("datetime"))!);
    expect(await time.textContent()).toContain(formatter.format(date));
  }
});

test("planet_events_warn_about_sun", async ({ page }) => {
  await page.goto("/planets");
  const section = page.getByRole("region", { name: "未來一年的行星大事" });
  const events = section
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { level: 3 }) });

  // 任何一年內至少有兩次外行星衝、六次大距
  expect(await events.filter({ hasText: /星衝/ }).count()).toBeGreaterThanOrEqual(2);
  expect(await events.filter({ hasText: /大距/ }).count()).toBeGreaterThanOrEqual(6);

  const dates: string[] = [];
  for (const event of await events.all()) {
    await expect(event).toHaveText(/看得到|看不到/);
    dates.push((await event.getByRole("time").first().getAttribute("datetime"))!);
  }
  expect(dates).toEqual([...dates].sort());

  const nearSun = events.filter({ hasText: "離太陽太近" });
  for (const event of await nearSun.all()) {
    await expect(event).toHaveText(/看不到.*不要用望遠鏡/);
  }
  await expect(section.getByText(/不要用望遠鏡或雙筒望遠鏡對著太陽附近/)).toBeVisible();
});

test("planets_page_fits_small_screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  for (const path of ["/planets", "/en/planets?city=london"]) {
    expect((await page.goto(path))?.status(), path).toBe(200);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320);
  }
});

test("planet_faq_has_answers_and_sources", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();

  for (const [path, title] of [
    ["/planets", "常見問題"],
    ["/en/planets", "Common questions"],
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
