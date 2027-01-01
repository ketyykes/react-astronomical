import { expect, test, type Page } from "@playwright/test";

const TOTAL = "/eclipses/total-solar-eclipse-2027-08-02";
// 只供地圖底下的地球使用的檔案
const EARTH_FILES = /assets\/(earth\/)?(day|night)[\w-]*\.webp|map-renderer/;
const DAY_FILE = /day[\w-]*\.webp/;
const LIVE_TIMEOUT = 30_000;

const getMap = (page: Page) => page.getByRole("region", { name: "哪裡看得到日全食？" });
const getCanvas = (page: Page) => getMap(page).locator("canvas");

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function openMap(page: Page) {
  await page.goto(TOTAL);
  await getMap(page)
    .getByTestId("globe")
    .evaluate((globe) => globe.scrollIntoView({ block: "center", behavior: "instant" }));
}

/** 地球上某個位置（以地圖寬高的比例表示）一小塊的平均亮度，0 至 255 */
async function getBrightness(page: Page, x: number, y: number) {
  const box = (await getMap(page).getByTestId("globe").boundingBox())!;
  const clip = { x: box.x + box.width * x, y: box.y + box.height * y, width: 6, height: 6 };
  const image = (await page.screenshot({ clip })).toString("base64");
  return page.evaluate(async (source) => {
    const picture = new Image();
    picture.src = `data:image/png;base64,${source}`;
    await picture.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d")!;
    context.drawImage(picture, 0, 0, 1, 1);
    const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
    return (red + green + blue) / 3;
  }, image);
}

test("live_earth_replaces_map_without_layout_shift", async ({ page }) => {
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await chooseEffects(page, "on");
  await openMap(page);
  const map = getMap(page);
  const getLayout = async () => [
    (await map.boundingBox())!.height,
    await map.getByTestId("globe").boundingBox(),
  ];
  const before = await getLayout();
  await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });

  expect(await getLayout()).toEqual(before);
  await expect(map.getByText(/^地球是從太空看到的樣子/)).toBeVisible();
  await expect(map.getByTestId("land")).toHaveCSS("opacity", "0");
  await expect(map.getByTestId("eclipse-band")).toBeVisible();
  expect(errors).toEqual([]);
});

test("ground_darkens_while_the_shadow_passes", async ({ page }) => {
  test.slow();
  await chooseEffects(page, "on");
  await openMap(page);
  await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
  const slider = getMap(page).getByRole("slider");

  // 埃及的沙漠，在全食帶旁邊；影子已經離開時最亮
  const [x, y] = [0.455, 0.465];
  await slider.fill("110");
  await expect.poll(() => getBrightness(page, x, y)).toBeGreaterThan(180);
  await slider.fill("0");
  await expect.poll(() => getBrightness(page, x, y)).toBeLessThan(110);
});

test("map_keeps_still_image_when_effects_are_off", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (request) => {
    if (EARTH_FILES.test(request.url())) files.push(request.url());
  });
  await chooseEffects(page, "off");
  await openMap(page);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(800);
  expect(files).toEqual([]);
  await expect(getMap(page).getByTestId("land")).toHaveCSS("opacity", "1");
  await expect(getMap(page).getByText(/^地球是從太空看到的樣子/)).toBeHidden();
});

test("map_keeps_still_image_when_earth_cannot_load", async ({ page }) => {
  test.slow();
  const requested = page.waitForRequest(DAY_FILE);
  await page.route(DAY_FILE, (route) => route.abort());
  await chooseEffects(page, "on");
  await openMap(page);
  await requested;
  await expect(getCanvas(page)).toHaveCount(0);
  await expect(getMap(page).getByTestId("land")).toHaveCSS("opacity", "1");
});
