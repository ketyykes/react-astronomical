import { chromium, expect, test, type Page } from "@playwright/test";

const PATH = "/constellations";
const LIVE_FILE =
  /live-atlas\.tsx|live-atlas-|atlas-renderer|assets\/(ori|tau|gem)-.*\.webp|assets\/constellations\//;
const LIVE_TIMEOUT = 30_000;

const getSection = (page: Page) =>
  page.getByRole("region", { name: /^(把星座畫出來|The constellations, drawn)$/ });
/** 預留高度的那一份是隱藏的，只找看得到的 */
const getButton = (page: Page, name: string) =>
  getSection(page).getByRole("button", { name, exact: true }).filter({ visible: true });
const getPicker = (page: Page) =>
  getSection(page)
    .getByLabel(/^(選一個星座|Choose a constellation)$/)
    .filter({ visible: true });
const getStill = (page: Page) => getSection(page).getByText(/^獵戶座一帶的星空/);

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function openLive(page: Page, path = PATH) {
  // 沒有顯示卡的測試環境畫得慢
  test.slow();
  await chooseEffects(page, "on");
  await page.goto(path);
  await getSection(page).scrollIntoViewIfNeeded();
  await expect(getSection(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
}

test("constellations_can_be_picked_turned_and_played", async ({ page }) => {
  await openLive(page);
  const section = getSection(page);
  const picker = getPicker(page);
  await expect(picker.locator("option")).toHaveCount(88);

  await picker.selectOption({ label: "天蠍座" });
  await expect(section.getByRole("link", { name: "看天蠍座的星圖與亮星" })).toHaveAttribute(
    "href",
    /^\/constellations\/sco/,
  );
  await expect(section.getByText(/位置最高：/).filter({ visible: true })).toBeVisible();
  // 沒有在播放時停在選的星座
  await expect(getButton(page, "一個接一個看")).toBeVisible();

  const ids = await picker
    .locator("option")
    .evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
  const index = ids.indexOf("sco");
  await getButton(page, "下一個").click();
  await expect(picker).toHaveValue(ids[(index + 1) % ids.length]);
  await getButton(page, "上一個").click();
  await expect(picker).toHaveValue("sco");

  // 播放會自己往下換，再按一次停下
  await getButton(page, "一個接一個看").click();
  await expect(picker).toHaveValue(ids[(index + 1) % ids.length]);
  await expect(picker).toHaveValue(ids[(index + 2) % ids.length], { timeout: 20_000 });
  await getButton(page, "暫停").click();
  await expect(getButton(page, "一個接一個看")).toBeVisible();
});

test("turning_the_sky_changes_the_constellation", async ({ page }) => {
  await openLive(page);
  const section = getSection(page);
  const picker = getPicker(page);
  const sky = section.getByRole("application");
  const expectName = async () => {
    const name = await picker.locator("option:checked").textContent();
    await expect(section.getByRole("link", { name: `看${name}的星圖與亮星` })).toBeVisible();
  };
  await sky.scrollIntoViewIfNeeded();
  // 往右拖曳看到東邊的天空，離開獵戶座
  const box = (await sky.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 300, y, { steps: 4 });
  await page.mouse.up();
  await expect(picker).not.toHaveValue("ori");
  // 拖曳之後不再自動播放，放開也不算點選
  await expect(getButton(page, "一個接一個看")).toBeVisible();
  await expectName();

  const before = await picker.inputValue();
  for (let count = 0; count < 12; count++) await sky.press("ArrowUp");
  await expect(picker).not.toHaveValue(before);
  await expectName();
});

test("opening_stops_by_itself", async ({ page }) => {
  await openLive(page);
  await getSection(page).getByRole("application").scrollIntoViewIfNeeded();
  await expect(getButton(page, "一個接一個看")).toBeVisible({ timeout: 90_000 });
});

test("clicking_the_sky_picks_a_constellation", async ({ page }) => {
  await openLive(page);
  await getPicker(page).selectOption("ori");
  await page.waitForTimeout(5000);
  const sky = getSection(page).getByRole("application");
  await sky.scrollIntoViewIfNeeded();
  const label = (await getSection(page)
    .getByText("金牛座", { exact: true })
    .first()
    .boundingBox())!;
  await page.mouse.click(label.x + label.width / 2, label.y + label.height / 2);
  await expect(getPicker(page)).toHaveValue("tau");
});

test("visitors_in_the_south_see_their_own_list", async ({ page }) => {
  await openLive(page, "/en/constellations?city=sydney");
  const section = getSection(page);
  const picker = getPicker(page);
  await picker.selectOption("umi");
  await expect(
    section.getByText(/out of sight from Sydney|Only partly visible from Sydney/).filter({
      visible: true,
    }),
  ).toBeVisible();
  await expect(section.getByRole("link", { name: /Ursa Minor/ })).toHaveAttribute(
    "href",
    "/en/constellations/umi?city=sydney",
  );
});

test("layout_stays_put_for_every_constellation_and_with_enlarged_text", async ({ baseURL }) => {
  test.slow();
  for (const fontSize of [16, 24]) {
    const browser = await chromium.launch({
      args: [`--blink-settings=defaultFontSize=${fontSize}`],
    });
    const page = await browser.newPage({ baseURL });
    await chooseEffects(page, "on");
    for (const path of [PATH, `/en${PATH}`]) {
      await page.goto(path);
      const section = getSection(page);
      await section.evaluate((node) => node.scrollIntoView());
      await expect(section.locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
      // 只量版面，不必畫；沒有顯示卡的測試環境才跑得完
      await page.addStyleTag({ content: "canvas { display: none; }" });
      const picker = getPicker(page);
      for (const width of [320, 360, 390, 430, 600, 1440]) {
        await page.setViewportSize({ width, height: 700 });
        for (const id of ["ori", "cam", "tra", "umi", "cru", "car", "oct", "cvn"]) {
          await picker.selectOption(id);
          // 預留的一份與正在用的一份
          const [reserved, needed] = await section
            .locator("div:has(> div > span > select)")
            .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
          expect(needed, `${path} ${width} ${fontSize} ${id}`).toBeLessThanOrEqual(reserved);
        }
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollWidth, `${path} ${width} ${fontSize}`).toBeLessThanOrEqual(width);
      }
    }
    await browser.close();
  }
});

test("picture_stays_without_effects", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (request) => files.push(request.url()));
  await chooseEffects(page, "off");
  await page.goto(PATH);
  await getSection(page).scrollIntoViewIfNeeded();
  await expect(getStill(page)).toBeVisible();
  await expect(getSection(page).getByRole("button")).toHaveCount(0);
  await page.waitForLoadState("networkidle");
  expect(files.filter((url) => LIVE_FILE.test(url))).toEqual([]);
});

test("picture_stays_without_a_gap_when_the_live_atlas_cannot_load", async ({ page }) => {
  await chooseEffects(page, "on");
  await page.route(/live-atlas-|live-atlas\.tsx/, (route) => route.abort());
  await page.goto(PATH);
  await getSection(page).scrollIntoViewIfNeeded();
  await expect(getStill(page)).toBeVisible();
  // 預留的那一份本來就看不見，要看外層收起來了沒有
  await expect(getSection(page).locator("div:has(> [inert])")).toBeHidden();
});

test("live_atlas_waits_until_the_page_has_loaded", async ({ page }) => {
  const early: string[] = [];
  let hasLoaded = false;
  page.on("load", () => (hasLoaded = true));
  page.on("request", (request) => {
    if (!hasLoaded && LIVE_FILE.test(request.url())) early.push(request.url());
  });
  await chooseEffects(page, "on");
  await page.goto(PATH);
  expect(early).toEqual([]);
});

test.describe("without_javascript", () => {
  test.use({ javaScriptEnabled: false });

  test("picture_and_text_are_readable", async ({ page }) => {
    await page.goto(PATH);
    await expect(getStill(page)).toBeVisible();
    await expect(getSection(page)).toContainText("Johan Meuris");
    await expect(getSection(page).getByRole("button")).toHaveCount(0);
  });
});
