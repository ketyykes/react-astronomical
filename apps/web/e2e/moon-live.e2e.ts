import { expect, test, type Page } from "@playwright/test";

// 只供即時月面使用的檔案
const LIVE_FILES = /moon\/(relief|surface)|(relief|surface)-[\w-]+\.webp|moon-renderer/;
const LIVE_TIMEOUT = 30_000;
// 1 月 8 日是新月、1 月 22 日是滿月
const PATH = "/moon?date=2027-01-08";

const getCanvas = (page: Page) => page.locator("figure canvas");
const getPlayer = (page: Page) => page.getByRole("region", { name: "接下來一個月的月亮" });
const getSlider = (page: Page) => getPlayer(page).getByRole("slider", { name: "看哪一晚" });

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

function collectFiles(page: Page) {
  const files: string[] = [];
  page.on("request", (request) => {
    if (LIVE_FILES.test(request.url())) files.push(request.url());
  });
  return files;
}

/** 畫布上一塊的平均亮度，0 至 255；left 是這一塊的左邊在畫布的幾分之幾，預設是中央 */
async function getBrightness(page: Page, left = 0.4) {
  const image = (await getCanvas(page).screenshot()).toString("base64");
  return page.evaluate(
    async ({ data, left }) => {
      const picture = new Image();
      picture.src = `data:image/png;base64,${data}`;
      await picture.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d")!;
      const { width, height } = picture;
      context.drawImage(picture, width * left, height * 0.4, width * 0.2, height * 0.2, 0, 0, 1, 1);
      const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
      return (red + green + blue) / 3;
    },
    { data: image, left },
  );
}

async function openLiveMoon(page: Page, path = PATH) {
  test.slow();
  await chooseEffects(page, "on");
  await page.goto(path);
  await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
}

test("live_moon_replaces_photo_without_layout_shift", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  test.slow();
  await chooseEffects(page, "on");
  await page.goto(PATH);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });

  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  await expect(getPlayer(page).getByText("1月8日晚上 9 點，照亮 0%")).toBeVisible();
  await expect(page.getByText(/暗面的微光調亮了，光暈是示意/)).toBeVisible();
  // 替代文字仍在，只是照片看不見
  await expect(page.getByRole("img", { name: /看到的月面/ })).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("slider_goes_from_new_to_full_moon", async ({ page }) => {
  await openLiveMoon(page);
  await expect.poll(() => getBrightness(page)).toBeLessThan(60);

  await getSlider(page).fill("14");
  await expect(getPlayer(page).getByText("1月22日晚上 9 點，照亮 100%")).toBeVisible();
  await expect.poll(() => getBrightness(page), { timeout: 15_000 }).toBeGreaterThan(110);

  // 上方的文字答案仍是原本那一天，按下後才換
  await expect(page.getByRole("heading", { level: 1 })).toContainText("1月8日");
  await getPlayer(page).getByRole("button", { name: "看這一天的月亮" }).click();
  await expect(page).toHaveURL("/moon?date=2027-01-22");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("1月22日");
  // 按鈕消失了，焦點移到新的答案
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(getSlider(page)).toHaveValue("0");
  await expect(getPlayer(page).getByText("1月22日晚上 9 點，照亮 100%")).toBeVisible();
});

test("playing_runs_through_the_month", async ({ page }) => {
  await openLiveMoon(page);
  await getPlayer(page).getByRole("button", { name: "播放一個月" }).click();
  await expect.poll(() => getSlider(page).inputValue().then(Number)).toBeGreaterThan(2);
  await getPlayer(page).getByRole("button", { name: "暫停" }).click();
  const night = await getSlider(page).inputValue();
  await page.waitForTimeout(800);
  await expect(getSlider(page)).toHaveValue(night);

  // 播放到最後會自己停下來
  await getSlider(page).fill("29");
  await getPlayer(page).getByRole("button", { name: "播放一個月" }).click();
  await expect(getSlider(page)).toHaveValue("30");
  await expect(getPlayer(page).getByRole("button", { name: "播放一個月" })).toBeVisible();
});

test("turning_effects_off_returns_to_the_photo", async ({ page }) => {
  await openLiveMoon(page);
  await getPlayer(page).getByRole("button", { name: "播放一個月" }).click();
  await page.getByRole("button", { name: "切換主題", includeHidden: true }).click();
  await page.getByRole("menuitemcheckbox", { name: "動態特效" }).click();
  await expect(getCanvas(page)).toHaveCount(0);
  await expect(getPlayer(page)).toBeHidden();
  await expect(page.getByRole("img", { name: /看到的月面：新月，照亮 0%/ })).toBeVisible();

  // 再打開時停在那一天，不會自己繼續播放
  await page.getByRole("menuitemcheckbox", { name: "動態特效" }).click();
  await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
  await page.waitForTimeout(1200);
  await expect(getSlider(page)).toHaveValue("0");
});

test("southern_live_moon_is_lit_on_the_other_side", async ({ page }) => {
  // 眉月：北半球亮在右側，南半球亮在左側
  await openLiveMoon(page, "/moon?date=2027-01-12&city=sydney");
  await expect.poll(() => getBrightness(page, 0.18)).toBeGreaterThan(60);
  expect(await getBrightness(page, 0.62)).toBeLessThan(40);
});

test("printed_moon_keeps_its_dark_side_dark", async ({ page }) => {
  await openLiveMoon(page, "/moon?date=2027-01-14");
  await page.emulateMedia({ media: "print" });
  await expect(getCanvas(page)).toBeHidden();
  const disc = page.getByRole("img", { name: /看到的月面/ });
  await expect(disc.locator("g[class]")).toHaveCSS(
    "fill",
    /^(rgba\(0, 0, 0, 0\.8\)|oklab\(0 0 0 \/ 0\.8\)|color\(srgb 0 0 0 \/ 0\.8\))$/,
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("color", "rgb(0, 0, 0)");
});

test("still_moon_needs_no_live_files", async ({ page }) => {
  await chooseEffects(page, "off");
  const files = collectFiles(page);
  await page.goto(PATH);
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("img", { name: /看到的月面/ })).toBeVisible();
  await expect(getPlayer(page)).toBeHidden();
  expect(files).toEqual([]);
});

test("photo_stays_when_live_moon_cannot_load", async ({ page }) => {
  await page.route(/relief[\w-]*\.webp/, (route) => route.abort());
  await chooseEffects(page, "on");
  const failed = page.waitForEvent("requestfailed", (request) => /relief/.test(request.url()));
  await page.goto(PATH);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await failed;
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  await expect(getCanvas(page)).toHaveCount(0);
  await expect(getPlayer(page)).toBeHidden();
});

test("moon_page_without_script_has_photo_and_no_player", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(PATH);
  await expect(page.getByRole("img", { name: /看到的月面/ })).toBeVisible();
  await expect(page.getByText(/光暈是示意/)).toBeHidden();
  await expect(getPlayer(page)).toBeHidden();
  await context.close();
});
