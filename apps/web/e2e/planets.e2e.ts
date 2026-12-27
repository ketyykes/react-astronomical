import { expect, test, type Locator, type Page } from "@playwright/test";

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
  const warning = section.getByText(/不要用望遠鏡或雙筒望遠鏡對著太陽附近/);
  await expect(warning).toBeVisible();

  // 看不到的項目收合在後面，內容仍在 HTML 裡
  const getEvents = (list: Locator) => list.locator("li").filter({ has: page.locator("h3") });
  const visible = getEvents(section.locator("ol").first());
  const details = section.locator("details");
  const hidden = getEvents(details);
  const hiddenCount = await hidden.count();
  await expect(details).toHaveCount(hiddenCount > 0 ? 1 : 0);

  // 警告在清單之前，不必捲到最後才看到
  const warningBox = (await warning.boundingBox())!;
  const listBox = (await section.locator("ol").first().boundingBox())!;
  expect(warningBox.y + warningBox.height).toBeLessThanOrEqual(listBox.y);

  // 任何一年內至少有兩次外行星衝、六次大距
  const texts = [...(await visible.allTextContents()), ...(await hidden.allTextContents())];
  expect(texts.filter((text) => /星衝/.test(text)).length).toBeGreaterThanOrEqual(2);
  expect(texts.filter((text) => /大距/.test(text)).length).toBeGreaterThanOrEqual(6);

  for (const [events, status] of [
    [visible, /看得到/],
    [hidden, /看不到/],
  ] as const) {
    const dates: string[] = [];
    for (const event of await events.all()) {
      await expect(event).toHaveText(status);
      dates.push((await event.locator("time").first().getAttribute("datetime"))!);
    }
    expect(dates).toEqual([...dates].sort());
  }

  for (const text of texts.filter((text) => text.includes("離太陽太近"))) {
    expect(text).toMatch(/看不到.*不要用望遠鏡或雙筒望遠鏡找/);
  }

  if (hiddenCount > 0) {
    await expect(hidden.first()).toBeHidden();
    await details.getByText(`在台北看不到的 ${hiddenCount} 項`).click();
    await expect(hidden.first()).toBeVisible();
  }
});

test("collapsed_planet_events_stay_in_markdown", async ({ page, request }) => {
  // 倫敦夏季黃昏很長，一年內必有看不到的大事
  await page.goto("/planets?city=london");
  const names = await page.locator("details h3").allTextContents();
  expect(names.length).toBeGreaterThan(0);

  const markdown = await (await request.get("/planets?city=london&format=md")).text();
  expect(markdown).toContain(`在倫敦看不到的 ${names.length} 項`);
  const collapsed = markdown.slice(markdown.indexOf("在倫敦看不到的"));
  for (const name of names) {
    expect(collapsed).toContain(name);
  }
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
