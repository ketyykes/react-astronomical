import { expect, test, type Page, type Request } from "@playwright/test";

// 只供立體火星使用的檔案
const LIVE_FILES = /assets\/(mars\/)?(relief|olympus)[\w-]*\.webp|globe\/mars\.webp|mars-renderer/;
const DETAIL_FILES = /olympus[\w-]*\.webp/;
const LIVE_TIMEOUT = 30_000;

const getCanvas = (page: Page) => page.locator("figure canvas");
const getPlace = (page: Page, name: string) => page.getByRole("button", { name });

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

/** 影像由程式下載（fetch）；開發模式下圖檔的網址本身也是一個模組，不算 */
const isDetail = (request: Request) =>
  request.resourceType() === "fetch" && DETAIL_FILES.test(request.url());

function trackRequests(page: Page, isMatch: (request: Request) => boolean) {
  const files: string[] = [];
  page.on("request", (request) => {
    if (isMatch(request)) files.push(request.url());
  });
  return files;
}

async function openLive(page: Page) {
  test.slow();
  // 手機的畫布小得多，沒有顯示卡的測試環境才畫得夠快
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto("/mars");
  await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
}

/** 畫布右上角（整顆火星時是太空）的亮度，0 至 255 */
async function getCornerBrightness(page: Page) {
  const image = (await getCanvas(page).screenshot()).toString("base64");
  return page.evaluate(async (source) => {
    const picture = new Image();
    picture.src = `data:image/png;base64,${source}`;
    await picture.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d")!;
    const { width, height } = picture;
    context.drawImage(picture, width * 0.94, height * 0.6, width * 0.05, height * 0.1, 0, 0, 1, 1);
    const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
    return (red + green + blue) / 3;
  }, image);
}

test("live_mars_replaces_photo_without_layout_shift", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  test.slow();
  await chooseEffects(page, "on");
  await page.goto("/mars");
  const list = page.getByRole("list", { name: "火星上的五個地方" });
  const before = await list.boundingBox();
  await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });

  expect(await list.boundingBox()).toEqual(before);
  await expect(page.getByText(/^一開始是此刻轉向地球的那一面/)).toBeVisible();
  await expect(page.getByText(/這是水手號峽谷那一面/)).toBeHidden();
  await expect(list.getByRole("button")).toHaveCount(5);
  expect(errors).toEqual([]);
});

test("visiting_olympus_loads_detail_and_returns", async ({ page }) => {
  const details = trackRequests(page, isDetail);
  await openLive(page);
  expect(details).toEqual([]);
  expect(await getCornerBrightness(page)).toBeLessThan(25);

  const olympus = getPlace(page, "奧林帕斯山");
  await olympus.click();
  await expect(olympus).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/高度放大 3 倍，陽光改成斜照/)).toBeVisible();
  // 地面填滿畫面，右側不再是太空
  await expect.poll(() => getCornerBrightness(page), { timeout: 40_000 }).toBeGreaterThan(40);
  expect(details.length).toBe(2);

  await page.getByRole("button", { name: "回到整顆火星" }).click();
  await expect(olympus).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("application", { name: /^立體火星/ })).toBeFocused();
  await expect.poll(() => getCornerBrightness(page), { timeout: 40_000 }).toBeLessThan(25);
});

test("turning_during_flight_still_arrives", async ({ page }) => {
  await openLive(page);
  await getPlace(page, "奧林帕斯山").click();
  await page.getByRole("application", { name: /^立體火星/ }).press("ArrowRight");
  await expect.poll(() => getCornerBrightness(page), { timeout: 40_000 }).toBeGreaterThan(40);
});

test("narrow_place_list_keeps_its_height_when_live", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 640, height: 900 });
  await chooseEffects(page, "on");
  await page.goto("/mars");
  const list = page.getByRole("list", { name: "火星上的五個地方" });
  const before = await list.boundingBox();
  await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
  expect((await list.boundingBox())!.height).toBe(before!.height);
});

test("arrow_keys_turn_mars_and_can_be_undone", async ({ page }) => {
  await openLive(page);
  const back = page.getByRole("button", { name: "回到整顆火星" });
  await expect(back).toHaveCount(0);
  await page.getByRole("application", { name: /^立體火星/ }).press("ArrowRight");
  await expect(back).toBeVisible();
  await back.click();
  await expect(back).toHaveCount(0);
});

test("place_is_still_visited_when_detail_fails", async ({ page }) => {
  await page.route(DETAIL_FILES, (route) =>
    isDetail(route.request()) ? route.abort() : route.continue(),
  );
  await openLive(page);
  await getPlace(page, "奧林帕斯山").click();
  await expect.poll(() => getCornerBrightness(page), { timeout: 40_000 }).toBeGreaterThan(40);
});

test("turning_effects_off_returns_to_the_photo", async ({ page }) => {
  await openLive(page);
  await getPlace(page, "奧林帕斯山").click();
  await page.getByRole("button", { name: "切換主題", includeHidden: true }).click();
  await page.getByRole("menuitemcheckbox", { name: "動態特效" }).click();
  await expect(getCanvas(page)).toHaveCount(0);
  await expect(page.getByRole("img", { name: /^整顆火星/ })).toHaveCSS("opacity", "1");
  await expect(getPlace(page, "奧林帕斯山")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "回到整顆火星" })).toHaveCount(0);
});

test("live_mars_files_are_not_loaded_when_effects_are_off", async ({ page }) => {
  const files = trackRequests(page, (request) => LIVE_FILES.test(request.url()));
  await chooseEffects(page, "off");
  await page.goto("/mars", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  expect(files).toEqual([]);
});

test("mars_without_script_has_photo_and_places", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/mars");
  await expect(page.getByRole("img", { name: /^整顆火星/ })).toBeVisible();
  await expect(
    page.getByText(/^此刻轉向地球的是.+附近，從地球看過去有 \d+% 照得到陽光。$/),
  ).toBeVisible();
  // 標題與答案寫在圖的前面，朗讀與 Markdown 才會先讀到
  const isTitleFirst = await page.getByRole("heading", { level: 1 }).evaluate((title) => {
    const figure = document.querySelector("main figure")!;
    return Boolean(title.compareDocumentPosition(figure) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(isTitleFirst).toBe(true);
  const list = page.getByRole("list", { name: "火星上的五個地方" });
  await expect(list.getByRole("listitem")).toHaveCount(5);
  await expect(list.getByText(/太陽系最高的火山/)).toBeVisible();
  await expect(list.getByRole("button")).toHaveCount(0);
  await expect(page.getByText(/拖曳可以轉動/)).toBeHidden();
  await context.close();
});
