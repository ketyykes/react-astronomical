import { expect, test, type Page } from "@playwright/test";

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

  await page.getByRole("button", { name: "播放" }).click();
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
  await page.getByRole("button", { name: "播放" }).click();
  await expect(getTime(page)).toHaveAttribute("datetime", addDays(today, 3));
  await page.getByRole("button", { name: "暫停" }).click();
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect(seen).not.toContain(start);
  expect(seen.length).toBeLessThanOrEqual(4);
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
