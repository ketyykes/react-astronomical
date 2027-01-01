import { expect, test, type Page } from "@playwright/test";

const LIVE_FILES = /aurora-renderer|sky-assets|stars[\w-]*\.bin|milky-way[\w-]*\.webp/;
const LIVE_TIMEOUT = 30_000;

const getSky = (page: Page) => page.locator("[data-bleed] figure");
const getSlider = (page: Page) => page.getByRole("slider", { name: "Kp" });

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function openLive(page: Page, path: string) {
  test.slow();
  // 手機的畫布小得多，沒有顯示卡的測試環境才畫得夠快
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto(path);
  const before = await getSky(page).boundingBox();
  await getSky(page).scrollIntoViewIfNeeded();
  await expect(getSky(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
  // 即時畫面出現時版面不動
  expect((await getSky(page).boundingBox())!.height).toBe(before!.height);
}

/** 天空有多綠：上半部綠色比紅色多多少（0 至 255） */
async function getGreenness(page: Page) {
  const image = (await getSky(page).locator("canvas").screenshot()).toString("base64");
  return page.evaluate(async (source) => {
    const picture = new Image();
    picture.src = `data:image/png;base64,${source}`;
    await picture.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    const { width, height } = picture;
    context.drawImage(picture, 0, 0, width, height * 0.4, 0, 0, 1, 1);
    const [red, green] = context.getImageData(0, 0, 1, 1).data;
    return green - red;
  }, image);
}

test("kp_slider_moves_the_aurora", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page, "/aurora?place=hobart");

  await getSlider(page).fill("0");
  await expect(getSky(page).getByText(/^Kp 0 時，極光帶的邊緣離荷巴特/)).toBeVisible();
  await expect.poll(() => getGreenness(page), { timeout: LIVE_TIMEOUT }).toBeLessThan(6);

  await getSlider(page).fill("9");
  await expect(getSky(page).getByText("Kp 9", { exact: true })).toBeVisible();
  await expect.poll(() => getGreenness(page), { timeout: LIVE_TIMEOUT }).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});

test("view_starts_toward_the_pole_and_can_turn", async ({ page }) => {
  await openLive(page, "/aurora?place=hobart");
  await expect(getSky(page).getByText("面向南方")).toBeVisible();
  const sky = page.getByRole("application", { name: /^從荷巴特抬頭看的天空/ });
  for (let count = 0; count < 12; count++) await sky.press("ArrowRight");
  await expect(getSky(page).getByText("面向西南方")).toBeVisible();

  // 換地點後重新面向極點，Kp 回到那裡的預報
  await getSlider(page).fill("9");
  await page.getByRole("combobox", { name: "地點" }).selectOption("yellowknife");
  await expect(getSky(page).getByText("面向北方")).toBeVisible();
  await expect(getSlider(page)).not.toHaveValue("9");
});

test("aurora_sky_files_are_not_loaded_when_effects_are_off", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (request) => {
    if (LIVE_FILES.test(request.url())) files.push(request.url());
  });
  await chooseEffects(page, "off");
  await page.goto("/aurora", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await expect(getSky(page).getByText(/^示意圖：/)).toBeVisible();
  await expect(getSlider(page)).toBeHidden();
  expect(files).toEqual([]);
});

test("aurora_sky_without_script_has_picture_and_answer", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/aurora");
  await expect(page.getByTestId("aurora-answer")).toBeVisible();
  await expect(getSky(page).getByText(/^示意圖：/)).toBeVisible();
  await expect(getSlider(page)).toBeHidden();
  await expect(page.getByText(/拖曳可以轉頭/)).toBeHidden();
  const source = await getSky(page).locator("img").getAttribute("src");
  expect((await context.request.get(source!)).ok()).toBe(true);
  await expect(page.getByRole("region", { name: "極光現在在哪裡" })).toBeVisible();
  await context.close();
});
