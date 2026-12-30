import { expect, test, type Locator, type Page } from "@playwright/test";

import { findCity } from "./fixtures/find-city";
import { optionalYear } from "./fixtures/optional-year";
import { getOutlook } from "./fixtures/outlook";

const PLANETS = ["水星", "金星", "火星", "木星", "土星", "天王星", "海王星"];
const NAKED_EYE_PLANETS = PLANETS.slice(0, 5);

function getPlanetItems(page: Page) {
  return page
    .getByRole("region", { name: "七顆行星怎麼找" })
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
    const period = text.match(/傍晚|整夜|深夜|清晨|這一晚看不到/)![0];
    if (period === "這一晚看不到") {
      expect(text, name).toMatch(/太陽太近|不會全暗|地平線下|位置太低|不到 5 分鐘/);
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

  // 開頭先說結論，再說明有哪些行星
  const outlook = getOutlook((await response!.text()).toString());
  expect(outlook[0]).toMatch(/^(今晚|現在|天快亮了).+/);
  const answer = page.getByText(/^\d+月\d+日這一晚，(台北的天空有|在台北用肉眼看不到)/);
  const names = Object.values(visible).flat();
  if ((await answer.count()) === 0) {
    // 夜裡由預告逐一說明現在與接下來的行星，不再重複
    for (const name of names) expect(outlook.join(""), name).toContain(name);
    await context.close();
    return;
  }
  // 需要雙筒望遠鏡的只列在清單
  await expect(answer).not.toContainText(/天王星|海王星/);
  const count = names.length;
  if (count === 0) {
    await expect(answer).toContainText("看不到任何一顆行星");
  } else {
    await expect(answer).toContainText(`有 ${count} 顆肉眼可見的行星：`);
    for (const [period, names] of Object.entries(visible)) {
      // 半夜前就升起的寫成「半夜前到清晨」，也算在清晨
      const groups = [
        ...(await answer.textContent())!.matchAll(RegExp(`${period}有([^，。]+)`, "g")),
      ]
        .map(([, group]) => group)
        .join();
      expect((groups.match(/[水金火木土]星/g) ?? []).sort(), period).toEqual(names.sort());
    }
  }
  await context.close();
});

interface Hour {
  time: string;
  cloudPercent: number | null;
}

test("planet_list_shows_cloud_and_state", async ({ page, request }) => {
  for (const sky of ["bright", "dark"] as const) {
    const city = await findCity(request, sky);
    const { data } = await (await request.get(`/api/v1/stargazing?city=${city}`)).json();
    const hours: Hour[] = data.nights[0].hours;

    // 首頁表格的行星與狀態
    await page.goto(`/?city=${city}`);
    const table = page.getByRole("region", { name: "今晚在天上的行星" });
    const homeRows = await table.getByRole("rowheader").allTextContents();

    await page.goto(`/planets?city=${city}`);
    const now = Date.now();
    for (const [index, name] of PLANETS.entries()) {
      const item = getPlanetItems(page).nth(index);
      const label = `${city} ${name}`;
      if ((await item.locator("time").count()) === 0) continue;

      const [start, end] = await item
        .locator("time")
        .evaluateAll((elements) => elements.map((el) => Date.parse(el.getAttribute("datetime")!)));
      const text = (await item.textContent())!;
      const range = /雲量 (\d+)(?:–(\d+))?%/.exec(text);
      if (end < now) {
        expect(range, label).toBeNull();
      } else {
        expect(range, label).not.toBeNull();
      }
      // 逐時資料由日落後的整點起，第一小時可能不在裡面，因此只檢查範圍包含得住
      const known = hours.flatMap(({ time, cloudPercent }) => {
        const at = Date.parse(time);
        return at + 3_600_000 > Math.max(start, now) && at < end && cloudPercent !== null
          ? [cloudPercent]
          : [];
      });
      if (range && known.length > 0) {
        expect(Number(range[1]), label).toBeLessThanOrEqual(Math.min(...known));
        expect(Number(range[2] ?? range[1]), label).toBeGreaterThanOrEqual(Math.max(...known));
      }
      const state = item.getByTestId("planet-state");
      if (sky === "bright") {
        await expect(state, label).toHaveCount(0);
        continue;
      }
      await expect(state, label).toHaveText(
        /^現在(在.+方|幾乎在頭頂)|^(已經太低|已經落下|天色已經太亮|\d{2}:\d{2} 起)$/,
      );
      const homeRow = homeRows.find((row) => row.startsWith(name));
      if (homeRow?.includes("現在在天上")) {
        await expect(state, label).toContainText(/^現在/);
      } else if (homeRow) {
        expect(homeRow, label).toContain(await state.textContent());
      }
    }
  }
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
  const section = page.getByRole("region", { name: "從日落到日出" });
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
      await expect(section.getByText(/^這一晚看不到/)).toContainText(name);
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
  await expect(page.getByText("時刻是東京當地時間。").first()).toBeVisible();
  // 假來源讓東京整晚陰天，結論也跟著換
  await expect(page.getByTestId("outlook")).toContainText(/多半看不到|天快亮了/);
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
    await expect(questions, path).toHaveCount(3);
    for (const question of await questions.all()) {
      await expect(question).toHaveText(/[？?]$/);
      const answer = question.locator("xpath=following-sibling::p");
      await expect(answer).toHaveText(/.{40,}/);
      await expect(answer.locator('a[href^="https://"]').first()).toBeVisible();
    }
  }
  await context.close();
});

test("planet_date_is_shareable", async ({ page }) => {
  await page.goto("/planets?city=tokyo");
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toContainText("東京今晚");
  const field = page.getByLabel("哪一天晚上");
  await expect(async () => {
    await field.fill("2027-02-19");
    await expect(page).toHaveURL("/planets?city=tokyo&date=2027-02-19", { timeout: 1000 });
  }).toPass();
  await expect(title).toHaveText(optionalYear("東京2027年2月19日看得到哪些行星？"));
  const mars = getPlanetItems(page).nth(PLANETS.indexOf("火星"));
  await expect(mars).toContainText("整夜");
  await expect(mars).not.toContainText("雲量");
  await expect(page.getByTestId("outlook")).toHaveCount(0);

  await page.getByRole("form", { name: "選擇日期" }).getByRole("button", { name: "今晚" }).click();
  await expect(page).toHaveURL("/planets?city=tokyo");
  await expect(page.getByTestId("outlook")).toBeVisible();
});

test("planet_parades_link_to_the_night", async ({ page }) => {
  await page.goto("/planets");
  const section = page.getByRole("region", { name: "接下來什麼時候有行星連珠？" });
  await expect(section).toContainText("台北下一次同時看得到四顆以上的肉眼行星");
  const first = section.getByRole("link", { name: /^最久的是/ }).first();
  const text = (await first.textContent())!;
  const [, from, to] = /(\d\d:\d\d) 到 (\d\d:\d\d)/.exec(text)!;
  await first.click();
  await expect(page).toHaveURL(/\/planets\?date=\d{4}-\d\d-\d\d/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/\d+月\d+日/);
  // 那一晚各行星的時段，最晚升起與最早落下的就是連結上的時刻
  await expect(getPlanetItems(page).first()).toBeVisible();
  const times = (await getPlanetItems(page).allTextContents()).join(" ");
  expect(times).toContain(from);
  expect(times).toContain(to);

  // 倫敦這十年都沒有，直接說明，不列空的清單
  await page.goto("/planets?city=london");
  await expect(section).toContainText("在倫敦沒有四顆以上肉眼行星同時升到 10 度以上的時候");
  await expect(section.getByRole("listitem")).toHaveCount(0);

  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/en/planets");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("planet_seasons_link_to_the_first_night", async ({ page }) => {
  await page.goto("/planets?city=taipei");
  const section = page.getByRole("region", { name: "每顆行星什麼時候看得到？" });
  await expect(section.getByRole("heading", { level: 3 })).toHaveText(NAKED_EYE_PLANETS);
  await expect(section.getByTestId("season-row")).toHaveCount(5);

  // 水星一年有好幾段，一定有還沒開始的；開始那一晚看得到水星，前一晚看不到
  const link = section.getByRole("listitem").filter({ hasText: "水星" }).getByRole("link").first();
  const start = new URLSearchParams((await link.getAttribute("href"))!.split("?")[1]).get("date")!;
  await link.click();
  await expect(page).toHaveURL(/date=\d{4}-\d{2}-\d{2}/);
  await expect(page.getByLabel("哪一天晚上")).toHaveValue(start);
  const mercury = getPlanetItems(page).first();
  await expect(mercury).toContainText("位置最高");
  // hydrate 之前的點擊不會有反應，因此重試到日期改變為止
  const date = page.getByLabel("哪一天晚上");
  const first = await date.inputValue();
  await expect(async () => {
    if ((await date.inputValue()) === first) {
      await page.getByRole("button", { name: "前一天" }).click();
    }
    await expect(date).not.toHaveValue(first, { timeout: 1000 });
  }).toPass();
  await expect(mercury).toContainText("這一晚看不到");
  // 看不到時寫出下一次，連回剛才那一晚
  await expect(mercury).toContainText(/下一次從 .+起，在午夜[前後]看得到/);
});

test("planet_seasons_fit_small_screens", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/en/planets?city=sydney");
  await page.getByRole("region", { name: "When can you see each planet" }).scrollIntoViewIfNeeded();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBe(320);
});
