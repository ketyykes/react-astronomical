import { expect, type Locator, type Page, test } from "@playwright/test";

const TOTAL = "/eclipses/total-solar-eclipse-2027-08-02";
const PARTIAL = "/eclipses/partial-solar-eclipse-2029-06-12";
const LUNAR = "/eclipses/total-lunar-eclipse-2028-12-31";

function getMap(page: Page, kind = "日全食") {
  return page.getByRole("region", { name: `哪裡看得到${kind}？` });
}

async function getCenter(locator: Locator) {
  const box = (await locator.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** hydrate 完成後按鍵才有作用，反覆按到滑桿跟上 */
async function pressSlider(slider: Locator, key: string, expected: RegExp) {
  await expect(async () => {
    await slider.press(key);
    await expect(slider).toHaveAttribute("aria-valuetext", expected, { timeout: 500 });
  }).toPass();
}

test.describe("沒有 JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("eclipse_page_shows_path_without_script", async ({ page }) => {
    await page.goto(TOTAL);
    const map = getMap(page);
    await expect(map.getByTestId("eclipse-band")).toBeVisible();
    await expect(map.getByTestId("umbra")).toBeVisible();
    await expect(map).toContainText(/全食帶經過[^。]*埃及[^。]*沙烏地阿拉伯[^。]*。/);
    await expect(map).toContainText(
      /最久的地點在埃及路克索附近（北緯 25.5 度、東經 33.2 度），約 6 分 23 秒。/,
    );
    // 台北看不到，也要有起始位置的結果
    await expect(map.getByRole("status")).toContainText("太陽在地平線下");
    // 需要 JavaScript 的控制項不顯示
    await expect(map.getByRole("slider")).toBeHidden();

    await page.goto(PARTIAL);
    const partial = getMap(page, "日偏食");
    await expect(partial).toContainText("地球上任何地方都看不到全食或環食");
    await expect(partial.getByTestId("partial-area").first()).toBeVisible();
    await expect(partial.getByTestId("eclipse-band")).toHaveCount(0);

    await page.goto(LUNAR);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: /哪裡看得到/ })).toHaveCount(0);
  });
});

test("shadow_moves_along_path", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(TOTAL);
  const map = getMap(page);
  const slider = map.getByRole("slider", { name: "月影的時刻" });
  const umbra = map.getByTestId("umbra");
  const play = map.getByRole("button", { name: "播放月影" });

  // 食甚時本影在食甚地點
  await expect(slider).toHaveAttribute("aria-valuetext", "世界時 10:07，台北時間 18:07");
  const longest = await getCenter(map.getByTestId("longest"));
  const atPeak = await getCenter(umbra);
  expect(Math.hypot(atPeak.x - longest.x, atPeak.y - longest.y)).toBeLessThan(6);

  // 沒有按播放就不會動
  const initial = await slider.inputValue();
  await page.waitForTimeout(1000);
  await expect(slider).toHaveValue(initial);

  // 半影剛碰到地球時還沒有本影
  await pressSlider(slider, "Home", /^世界時 07:31/);
  await expect(umbra).toHaveCount(0);
  await expect(slider).toHaveValue(String(await slider.getAttribute("min")));

  // 影子由西往東移動
  await pressSlider(slider, "PageUp", /^世界時 0[89]/);
  for (let step = 0; step < 2; step += 1) await slider.press("PageUp");
  await expect(umbra).toBeVisible();
  const before = await getCenter(umbra);
  await slider.press("PageUp");
  expect((await getCenter(umbra)).x).toBeGreaterThan(before.x + 5);

  // 由結尾附近播放，播完停在終點
  const last = (await slider.getAttribute("max"))!;
  await slider.press("End");
  for (let step = 0; step < 8; step += 1) await slider.press("ArrowLeft");
  await play.click();
  await expect(map.getByRole("button", { name: "暫停月影" })).toBeVisible();
  await expect(play).toBeVisible();
  await expect(slider).toHaveValue(last);
});

test("clicking_map_shows_local_view", async ({ page }) => {
  await page.goto(TOTAL);
  const map = getMap(page);
  const globe = map.getByTestId("globe");
  const result = map.getByRole("status");
  const marker = map.getByRole("application");
  await expect(result).toContainText("台北");

  // 點選食甚地點，hydrate 之前的點選沒有作用
  await expect(async () => {
    await map.getByTestId("longest").click({ force: true });
    await expect(result).toContainText(/看得到日全食，全食約 6 分 2\d 秒/, { timeout: 500 });
  }).toPass();
  await expect(result).toHaveAttribute("aria-live", "polite");
  await expect(result).toContainText(/北緯 25\.\d 度、東經 33\.\d 度/);
  // 點到的位置差一個像素，時刻會差幾秒
  await expect(map.getByRole("row", { name: /^遮最多/ })).toContainText(/10:0[67]/);

  // 方向鍵每次 1 度，按住 Shift 為 5 度
  await marker.focus();
  await page.keyboard.press("Shift+ArrowUp");
  await expect(result).toContainText(/北緯 30\.\d 度/);
  await expect(result).toContainText(/看得到日偏食，太陽最多約 \d+% 被遮住/);
  await page.keyboard.press("ArrowUp");
  await expect(result).toContainText(/北緯 31\.\d 度/);

  // 放大後地圖以標記為中心，仍可點選
  const zoomBox = (await map.getByRole("button", { name: "放大" }).boundingBox())!;
  const legendBox = (await map.getByRole("list", { name: "圖例" }).boundingBox())!;
  expect(zoomBox.x).toBeCloseTo(legendBox.x, 0);
  expect(zoomBox.y - legendBox.y - legendBox.height).toBeLessThan(40);
  const small = (await map.getByTestId("eclipse-band").boundingBox())!;
  await map.getByRole("button", { name: "放大" }).click();
  const large = (await map.getByTestId("eclipse-band").boundingBox())!;
  expect(large.width).toBeGreaterThan(small.width * 3);
  await map.getByTestId("longest").click({ force: true });
  await expect(result).toContainText(/北緯 25\.[45] 度、東經 33\.[12] 度/);
  await expect(result).toContainText(/看得到日全食，全食約 6 分 2\d 秒/);
  await map.getByRole("button", { name: "縮小" }).click();

  // 南方太陽在天上，但月影沒有經過
  const box = (await globe.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.45, box.y + box.height * 0.96);
  await expect(result).toContainText("看不到");

  await map.getByRole("button", { name: "回到台北" }).click();
  await expect(result).toContainText("台北");

  // 換城市時標記回到新的城市，時刻與頁面上方的回答一致
  await page.getByRole("link", { name: "倫敦" }).first().click();
  await expect(result).toContainText(/倫敦.*看得到日偏食，太陽最多約 42% 被遮住/);
  await expect(map.getByRole("row", { name: /^遮最多/ })).toContainText("10:00");
});

test("map_result_is_visible_after_tapping_on_phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(TOTAL);
  const map = getMap(page);
  // 手機上一個像素約 0.3 度，點到的位置會差一點，秒數不固定
  const result = map.getByText(/看得到日全食，全食約 6 分 \d+ 秒/);
  await map
    .getByTestId("globe")
    .evaluate((globe) => globe.scrollIntoView({ block: "center", behavior: "instant" }));

  const { x, y } = await getCenter(map.getByTestId("longest"));
  await expect(async () => {
    await page.mouse.click(x, y);
    await expect(result).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(result).toBeInViewport({ ratio: 1 });
});

test("map_starts_at_the_city_maximum", async ({ page }) => {
  // 倫敦在世界時 09:00 遮得最多，比全球食甚早一個多小時
  await page.goto(`${TOTAL}?city=london`);
  const map = getMap(page);
  await expect(map.getByRole("status")).toContainText("倫敦");
  const best = await map
    .getByRole("row", { name: /^遮最多/ })
    .getByRole("cell")
    .first()
    .innerText();
  await expect(map.locator("dl dd").filter({ hasText: best }).first()).toBeVisible();

  // 按播放仍從頭開始
  await expect(async () => {
    await map.getByRole("button", { name: "播放" }).click();
    await expect(map.getByRole("button", { name: "暫停" })).toBeVisible({ timeout: 500 });
  }).toPass();
});

test("hidden_place_has_no_times", async ({ page }) => {
  await page.goto(TOTAL);
  const map = getMap(page);
  await expect(map.getByRole("status")).toContainText("看不到");
  await expect(map.getByRole("table")).toHaveCount(0);
  await expect(map).not.toContainText("–");
});
