import { expect, test, type Page } from "@playwright/test";

import { expectSection } from "./fixtures/navigation";

const PLANETS = ["水星", "金星", "地球", "火星", "木星", "土星", "天王星", "海王星"];
const ANSWER =
  /\d{4}年\d{1,2}月\d{1,2}日，離地球最近的行星是(水星|金星|火星)，約 \d\.\d{2} 億公里；最遠的是海王星，約 \d{2}\.\d{2} 億公里。/;

const getMap = (page: Page) => page.getByRole("img", { name: /^太陽系俯瞰圖/ });

/** 軌道在圖上的平均寬度，單位為圖的座標 */
function getOrbitWidth(page: Page, id: string) {
  return page
    .getByTestId(`orbit-${id}`)
    .evaluate((path: SVGPathElement) => (path.getBBox().width + path.getBBox().height) / 2);
}

/** hydrate 之前的點擊不會有反應，因此重試到開始播放 */
async function play(page: Page) {
  await expect(async () => {
    const pause = page.getByRole("button", { name: "暫停" });
    if (!(await pause.isVisible())) {
      await page.getByRole("button", { name: "播放" }).click({ timeout: 2000 });
    }
    await expect(pause).toBeVisible({ timeout: 1000 });
  }).toPass();
}

test("solar_system_html_has_map_and_answer", async ({ request, browser, baseURL }) => {
  const response = await request.get("/solar-system");
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toMatch(ANSWER);
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/solar-system"/>`);

  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/solar-system");
  const map = getMap(page);
  await expect(map).toBeVisible();
  await expect(map.getByTestId("sun")).toBeVisible();
  for (const name of PLANETS) {
    await expect(map.getByText(name, { exact: true }).filter({ visible: true })).toHaveCount(1);
  }
  await expect(page.getByRole("table")).toBeVisible();
  // 沒有 JavaScript 時不顯示按了沒有反應的控制項
  await expect(page.getByRole("slider")).toBeHidden();
  await expect(page.getByRole("button", { name: "播放" })).toBeHidden();
  await context.close();
});

test("true_scale_places_orbits_proportionally", async ({ page }) => {
  await page.goto("/solar-system");
  const trueScale = page.getByRole("button", { name: "真實距離" });
  // 預設以距離的平方根決定半徑：√30 約 5.5
  const compressed = (await getOrbitWidth(page, "neptune")) / (await getOrbitWidth(page, "earth"));
  expect(compressed).toBeGreaterThan(5);
  expect(compressed).toBeLessThan(6);
  await expect(page.getByText(/圖上的距離不按比例/)).toBeVisible();

  // hydrate 之前的點擊不會有反應，因此重試
  await expect(async () => {
    await trueScale.click();
    await expect(trueScale).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
  }).toPass();
  await expect(page.getByText(/太陽系大多是空的/)).toBeVisible();
  await expect
    .poll(async () => (await getOrbitWidth(page, "neptune")) / (await getOrbitWidth(page, "earth")))
    .toBeGreaterThan(29);
  expect(
    (await getOrbitWidth(page, "neptune")) / (await getOrbitWidth(page, "earth")),
  ).toBeLessThan(31);
});

test("distance_table_lists_seven_planets", async ({ page }) => {
  await page.goto("/solar-system");
  const table = page.getByRole("table", { name: "行星離地球多遠？" });
  await expect(table.getByRole("columnheader")).toHaveCount(4);
  await expect(table.getByRole("rowheader")).toHaveText(PLANETS.filter((name) => name !== "地球"));

  const rows = table.getByRole("row").filter({ has: page.getByRole("cell") });
  await expect(rows).toHaveCount(7);
  for (const row of await rows.all()) {
    // 離地球、光行時間、離太陽
    await expect(row.getByRole("cell")).toHaveText([
      /^\d{1,2}\.\d{2}$/,
      /^(\d 小時 \d{1,2} 分|\d{1,2} 分 \d{1,2} 秒)$/,
      /^\d{1,2}\.\d{2}$/,
    ]);
  }
});

const DAY = 86_400_000;
const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);

const getSlider = (page: Page) => page.getByRole("slider", { name: "日期" });
const getTime = (page: Page) => page.getByRole("region", { name: "選擇日期" }).getByRole("time");

/** 沒有指定日期時顯示的今天，以預設城市台北的日期為準 */
async function getToday(page: Page): Promise<string> {
  await page.goto("/solar-system");
  return (await getTime(page).getAttribute("datetime"))!;
}

test("date_slider_moves_planets_and_updates_url", async ({ page }) => {
  await page.goto("/solar-system?date=2027-02-18&city=tokyo");
  const slider = getSlider(page);
  const mars = page.getByTestId("planet-mars");
  const answer = page.getByText(ANSWER).first();
  const row = page.getByRole("row", { name: /^火星/ });
  const historyLength = await page.evaluate(() => history.length);
  const marsX = (await mars.getAttribute("cx"))!;

  await slider.press("ArrowRight");
  await expect(getTime(page)).toHaveAttribute("datetime", "2027-02-19");
  await expect(slider).toHaveAttribute("aria-valuetext", "2027年2月19日");
  await expect(answer).toHaveText(/^2027年2月19日/);
  // 火星衝：約 1.01 億公里
  await expect(row.getByRole("cell").first()).toHaveText("1.01");
  await expect(mars).not.toHaveAttribute("cx", marsX);
  // 停手後才寫入網址，並保留其他查詢參數，也不增加瀏覽紀錄
  await expect(page).toHaveURL("/solar-system?date=2027-02-19&city=tokyo");
  expect(await page.evaluate(() => history.length)).toBe(historyLength);
  await expect(page.getByRole("status").filter({ hasText: /^2027年2月19日/ })).toHaveCount(1);

  const position = (await mars.getAttribute("cx"))!;
  await page.reload();
  await expect(getTime(page)).toHaveAttribute("datetime", "2027-02-19");
  await expect(mars).toHaveAttribute("cx", position);

  await page.getByRole("button", { name: "後一天" }).press("Enter");
  await expect(getTime(page)).toHaveAttribute("datetime", "2027-02-20");
  await page.getByRole("button", { name: "前一天" }).press("Enter");
  await expect(getTime(page)).toHaveAttribute("datetime", "2027-02-19");

  // 日期欄位可以選到滑桿範圍以外；輸入到一半與超出範圍的日期不會改變畫面
  const field = page.getByLabel(/^跳到日期/);
  await field.fill("0198-02-19");
  await expect(getTime(page)).toHaveAttribute("datetime", "2027-02-19");
  await field.fill("1982-03-10");
  await expect(getTime(page)).toHaveAttribute("datetime", "1982-03-10");
  await expect(page).toHaveURL("/solar-system?date=1982-03-10&city=tokyo");
  await slider.press("ArrowLeft");
  await expect(getTime(page)).toHaveAttribute("datetime", "1982-03-09");

  await page.getByRole("button", { name: "今天" }).click();
  await expect(page).toHaveURL("/solar-system?city=tokyo");
});

test("solar_system_play_advances_and_stops", async ({ page }) => {
  const today = await getToday(page);
  const mercury = page.getByTestId("planet-mercury");
  const start = (await mercury.getAttribute("cx"))!;

  await play(page);
  await expect
    .poll(async () => (await getTime(page).getAttribute("datetime"))! >= addDays(today, 5))
    .toBe(true);
  // 播放中不寫入網址，也不播報
  await expect(page).toHaveURL("/solar-system");
  await expect(page.getByRole("status").filter({ hasText: /離地球最近/ })).toHaveCount(0);
  await page.getByRole("button", { name: "暫停" }).click();
  await expect(page.getByRole("button", { name: "播放" })).toBeVisible();
  const stopped = (await getTime(page).getAttribute("datetime"))!;
  await expect(page).toHaveURL(`/solar-system?date=${stopped}`);
  await expect(getTime(page)).toHaveAttribute("datetime", stopped);
  await expect(mercury).not.toHaveAttribute("cx", start);

  // 到範圍終點時自動停止
  const slider = getSlider(page);
  await slider.press("End");
  await slider.press("ArrowLeft");
  await page.getByRole("button", { name: "播放" }).click();
  await expect(getTime(page)).toHaveAttribute("datetime", addDays(today, 365));
  await expect(page.getByRole("button", { name: "播放" })).toBeVisible();
});

test("solar_system_play_steps_when_motion_is_reduced", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const today = await getToday(page);
  const mercury = page.getByTestId("planet-mercury");
  const start = (await mercury.getAttribute("cx"))!;
  // 不自動播放
  await expect(page.getByRole("button", { name: "播放" })).toBeVisible();

  // 記錄水星走過的每個位置，逐格更新時每天只有一個
  await mercury.evaluate((circle) => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    new MutationObserver(() => seen.push(circle.getAttribute("cx")!)).observe(circle, {
      attributeFilter: ["cx"],
    });
  });
  await play(page);
  await expect
    .poll(async () => (await getTime(page).getAttribute("datetime"))! >= addDays(today, 3))
    .toBe(true);
  await page.getByRole("button", { name: "暫停" }).click();
  await expect(page.getByRole("button", { name: "播放" })).toBeVisible();
  const stopped = (await getTime(page).getAttribute("datetime"))!;
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect(seen).not.toContain(start);
  expect(seen.length).toBeLessThanOrEqual((Date.parse(stopped) - Date.parse(today)) / DAY);
});

test("invalid_solar_system_date_falls_back", async ({ page, request }) => {
  const today = await getToday(page);

  for (const date of ["abc", "2027-02-30", "2027-13-01", "1899-12-31", "2101-01-01", ""]) {
    const response = await request.get(`/solar-system?date=${date}`);
    expect(response.status(), date).toBe(200);
    expect(await response.text(), date).toContain(`dateTime="${today}"`);
  }
  for (const date of ["1900-01-01", "2100-12-31"]) {
    const html = await (await request.get(`/solar-system?date=${date}`)).text();
    expect(html, date).toContain(`dateTime="${date}"`);
  }
});

test("solar_system_date_works_without_javascript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/solar-system");
  await page.getByLabel(/^跳到日期/).fill("2027-02-19");
  await page.getByRole("button", { name: "前往" }).click();
  await expect(page.getByText(ANSWER).first()).toHaveText(/^2027年2月19日/);
  await context.close();
});

for (const { path, width } of [
  { path: "/solar-system", width: 360 },
  { path: "/en/solar-system", width: 360 },
  { path: "/solar-system", width: 320 },
  { path: "/en/solar-system", width: 320 },
  { path: "/solar-system", width: 340 },
  { path: "/en/solar-system", width: 340 },
  { path: "/en/solar-system", width: 390 },
  { path: "/solar-system", width: 1100 },
  { path: "/en/solar-system", width: 1100 },
  { path: "/en/solar-system", width: 1280 },
]) {
  test(`solar_system_layout_stays_still ${path} ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    const slider = page.getByRole("slider");
    const table = page.getByRole("table");
    const min = Number(await slider.getAttribute("min"));
    const tops = new Set<string>();
    for (let day = min; day <= min + 730; day += 25) {
      await slider.fill(String(day));
      await expect(slider).toHaveValue(String(day));
      const elements = [slider, table];
      const positions = elements.map((item) =>
        item.evaluate((element) => element.getBoundingClientRect().top + scrollY),
      );
      tops.add((await Promise.all(positions)).join());
    }
    expect([...tops]).toHaveLength(1);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    // 日期欄位要容得下完整的日期與月曆圖示
    const field = page.locator("input[type=date]");
    expect((await field.boundingBox())!.width).toBeGreaterThanOrEqual(150);
  });
}

test("solar_system_resource_matches_page", async ({ page, request, baseURL }) => {
  for (const [path, search] of [
    ["/solar-system?date=2027-02-19", "?date=2027-02-19"],
    ["/solar-system", ""],
  ]) {
    const response = await request.get(`/api/v1/solar-system${search}`);
    expect(response.status()).toBe(200);
    const { data, meta } = await response.json();
    expect(meta.url).toBe(`${baseURL}${path}`);
    expect(data.planets.map(({ name }: { name: string }) => name)).toEqual(PLANETS);

    await page.goto(path);
    await expect(getTime(page)).toHaveAttribute("datetime", data.date);
    const table = page.getByRole("table");
    for (const planet of data.planets) {
      if (planet.id === "earth") {
        // 地球到自己沒有距離，不可讓代理誤以為是 0
        expect(planet).not.toHaveProperty("distanceFromEarthKm");
        continue;
      }
      const cells = table
        .getByRole("row", { name: new RegExp(`^${planet.name}`) })
        .getByRole("cell");
      const [earthDistance, , sunDistance] = await cells.allTextContents();
      expect((planet.distanceFromEarthKm / 1e8).toFixed(2), planet.id).toBe(earthDistance);
      expect((planet.distanceFromSunKm / 1e8).toFixed(2), planet.id).toBe(sunDistance);
      expect(planet.lightTimeSeconds).toBeCloseTo(planet.distanceFromEarthKm / 299_792.458, 0);
    }
  }

  // 日期寫錯時回報錯誤，不可默默回傳今天的資料
  for (const date of ["2027-02-30", "1899-12-31", "2101-01-01"]) {
    const response = await request.get(`/api/v1/solar-system?date=${date}`);
    expect(response.status(), date).toBe(400);
  }
});

test("solar_system_faq_has_answers_and_sources", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();

  for (const [path, title] of [
    ["/solar-system", "常見問題"],
    ["/en/solar-system", "Common questions"],
  ]) {
    await page.goto(path);
    const questions = page.getByRole("region", { name: title }).getByRole("heading", { level: 3 });
    await expect(questions).toHaveCount(3);
    for (const question of await questions.all()) {
      await expect(question).toHaveText(/[？?]$/);
      const answer = question.locator("xpath=following-sibling::p");
      await expect(answer).toHaveText(/.{40,}/);
      await expect(answer.locator('a[href^="https://"]').first()).toBeVisible();
    }
  }
  await context.close();
});

test("solar_system_faq_date_link_updates_map", async ({ page }) => {
  await page.goto("/solar-system?city=tokyo");
  await page.getByRole("link", { name: "1982 年 3 月 10 日" }).click();
  await expect(getTime(page)).toHaveAttribute("datetime", "1982-03-10");
  await expect(page).toHaveURL("/solar-system?date=1982-03-10&city=tokyo");
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  await page.goBack();
  await expect(getTime(page)).not.toHaveAttribute("datetime", "1982-03-10");
});

test("solar_system_is_linked_from_planets_and_home", async ({ page }) => {
  for (const path of ["/planets?city=tokyo", "/?city=tokyo"]) {
    await page.goto(path);
    await page
      .getByRole("main")
      .getByRole("link", { name: /在太陽系的/ })
      .click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("從上方看太陽系");
    await expect(page).toHaveURL("/solar-system?city=tokyo");
    await expectSection(page, "太陽系內外", "太陽系");
  }
});

test("date_entered_before_hydration_is_kept", async ({ page }) => {
  for (const [label, value, date] of [
    ["日期", String(Date.parse("2026-08-01") / DAY), "2026-08-01"],
    [/^跳到日期/, "2027-02-19", "2027-02-19"],
  ] as const) {
    // 延遲前端的進入點，讓輸入發生在 hydrate 之前
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route(/entry\.client/, async (route) => {
      await released;
      await route.continue();
    });
    await page.goto("/solar-system?date=2026-12-01", { waitUntil: "commit" });
    await page.getByLabel(label, { exact: true }).fill(value);
    release();
    await expect(getTime(page)).toHaveAttribute("datetime", date);
    await expect(page.getByLabel(/^跳到日期/)).toHaveValue(date);
    await expect(page).toHaveURL(`/solar-system?date=${date}`);
    await page.unroute(/entry\.client/);
  }
});

test("arrow_key_moves_one_day_while_playing", async ({ page }) => {
  await page.goto("/solar-system");
  await play(page);
  const slider = getSlider(page);
  // 播放中滑桿也只能停在整天，按鍵才會一次一天
  await expect(slider).toHaveAttribute("step", "1");
  await slider.focus();
  // 在頁面內讀取與按鍵之間不讓畫面更新，才能比較前後
  const [before, after] = await slider.evaluate((input: HTMLInputElement) => {
    const start = input.valueAsNumber;
    input.stepUp();
    return [start, input.valueAsNumber];
  });
  expect(after - before).toBe(1);
  await slider.press("ArrowRight");
  await expect(page.getByRole("button", { name: "播放" })).toBeVisible();
});

test("typing_a_date_stops_playing", async ({ page }) => {
  await page.goto("/solar-system");
  await play(page);
  // 輸入年份的過程會經過無效的日期，不可被播放蓋掉
  await page.getByLabel(/^跳到日期/).fill("");
  await expect(page.getByRole("button", { name: "播放" })).toBeVisible();
});

test("labels_are_placed_again_after_jumping", async ({ page }) => {
  // 檢查的是平面地圖；立體畫面會疊上另一份名稱
  await page.addInitScript(() => localStorage.setItem("effects", "off"));
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/en/solar-system?date=1982-03-10");
  const trueScale = page.getByRole("button", { name: "True distance" });
  await expect(async () => {
    await trueScale.click();
    await expect(trueScale).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
  }).toPass();
  // 等切換比例的動畫結束
  await expect
    .poll(async () => (await getOrbitWidth(page, "neptune")) / (await getOrbitWidth(page, "earth")))
    .toBeGreaterThan(29);

  await page.getByLabel(/^Go to a date/).fill("2026-12-28");
  await expect(page.locator('time[datetime="2026-12-28"]').first()).toBeVisible();
  // 木星旁邊有空位，名稱要緊鄰，不留在舊位置再拉一條引線
  const planet = (await page.getByTestId("planet-jupiter").boundingBox())!;
  const label = (await page.locator("svg text:visible", { hasText: "Jupiter" }).boundingBox())!;
  const gapX = Math.max(label.x - planet.x - planet.width, planet.x - label.x - label.width, 0);
  const gapY = Math.max(label.y - planet.y - planet.height, planet.y - label.y - label.height, 0);
  expect(Math.hypot(gapX, gapY)).toBeLessThan(12);
});

test("going_back_replaces_date_being_typed", async ({ page }) => {
  await page.goto("/solar-system?date=2027-02-19");
  const field = page.getByLabel(/^跳到日期/);
  await page.getByRole("link", { name: "1982 年 3 月 10 日" }).click();
  await expect(getTime(page)).toHaveAttribute("datetime", "1982-03-10");
  // 焦點留在欄位時按上一頁
  await field.fill("1982-03-15");
  await expect(getTime(page)).toHaveAttribute("datetime", "1982-03-15");
  await expect(field).toBeFocused();
  await page.goBack();
  await expect(getTime(page)).toHaveAttribute("datetime", "2027-02-19");
  await expect(field).toHaveValue("2027-02-19");
});

test("map_directions_are_described_in_text", async ({ page, request }) => {
  await page.goto("/solar-system?date=2027-02-19");
  // 火星衝：從太陽看出去，地球與火星同方向
  const description =
    /^從太陽看出去的方向：水星在獅子座、金星在天秤座、地球在獅子座、火星在獅子座、.+[、和]海王星在雙魚座。$/;
  await expect(getMap(page)).toHaveAccessibleDescription(description);
  // 播放時文字會一直改變，不可放在會自動報讀的區域
  const live = page
    .getByText(description)
    .locator("xpath=ancestor-or-self::*[@aria-live or @role='status']");
  await expect(live).toHaveCount(0);

  const markdown = await (await request.get("/solar-system?date=2027-02-19&format=md")).text();
  expect(markdown).toContain("從太陽看出去的方向：水星在獅子座");
  // 切換按鈕已移除，不可留下它的標籤
  expect(markdown).not.toMatch(/^距離比例$/m);
});
