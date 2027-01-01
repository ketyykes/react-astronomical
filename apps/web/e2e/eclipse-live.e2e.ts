import { expect, test, type Page } from "@playwright/test";

const SOLAR = "/eclipses/total-solar-eclipse-2027-08-02";
const LUNAR = "/eclipses/total-lunar-eclipse-2028-12-31";
// 只供即時畫面使用的檔案
const LIVE_FILES = /moon\/(limb|surface)|(limb|surface)-[\w-]+\.webp|eclipse-renderer/;
const LIVE_TIMEOUT = 30_000;

const getCanvas = (page: Page) => page.getByTestId("sky").locator("canvas");

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function openLive(page: Page, path: string) {
  test.slow();
  await chooseEffects(page, "on");
  await page.goto(path);
  await page.getByTestId("sky").scrollIntoViewIfNeeded();
  await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
}

/** 畫布上一小塊的平均顏色，0 至 255；x、y 是離中央多遠，單位是天體的半徑（畫面高度的 1/3.8） */
async function getColor(page: Page, x: number, y: number, size = 0.1) {
  const image = (await getCanvas(page).screenshot()).toString("base64");
  return page.evaluate(
    async ({ image, x, y, size }) => {
      const picture = new Image();
      picture.src = `data:image/png;base64,${image}`;
      await picture.decode();
      const unit = Math.min(picture.width, picture.height) / 3.8;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d")!;
      context.drawImage(
        picture,
        picture.width / 2 + (x - size) * unit,
        picture.height / 2 - (y + size) * unit,
        2 * size * unit,
        2 * size * unit,
        0,
        0,
        1,
        1,
      );
      const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
      return { red, green, blue, brightness: (red + green + blue) / 3 };
    },
    { image, x, y, size },
  );
}

test("live_eclipse_replaces_drawing_without_layout_shift", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  test.slow();
  await chooseEffects(page, "on");
  await page.goto(SOLAR);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.getByTestId("sky").scrollIntoViewIfNeeded();
  await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });

  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  await expect(page.getByText(/鑽石環與貝里珠由此算出/)).toBeVisible();
  await expect(page.getByText("全食時日冕的形狀是示意", { exact: false })).toBeHidden();
  // 全食時中央是暗的月面，旁邊是日冕
  await expect.poll(async () => (await getColor(page, 1.2, 0)).brightness).toBeGreaterThan(90);
  expect((await getColor(page, 0, 0)).brightness).toBeLessThan(60);

  // 還沒開始時是白天，太陽很亮、天空是藍的
  await page.getByRole("slider", { name: "時刻", exact: true }).press("Home");
  await expect
    .poll(async () => (await getColor(page, 0, -0.3)).brightness, { timeout: 15_000 })
    .toBeGreaterThan(200);
  const sky = await getColor(page, 1.7, -1.7);
  expect(sky.blue).toBeGreaterThan(sky.red + 40);
  expect(errors).toEqual([]);
});

test("diamond_ring_appears_where_the_sun_disappears", async ({ page }) => {
  await openLive(page, SOLAR);
  const slider = page.getByRole("slider", { name: "時刻", exact: true });
  await page.getByRole("button", { name: /^食既/ }).click();
  const index = Number(await slider.inputValue());
  await slider.fill(String(Math.floor(index)));
  // 食既前不到 3 分鐘，陽光只剩月亮來的方向的對面那一側
  await expect
    .poll(
      async () => {
        const around = [0, 1, 2, 3, 4, 5, 6, 7].map(async (step) => {
          const angle = (step * Math.PI) / 4;
          return (await getColor(page, 1.03 * Math.sin(angle), 1.03 * Math.cos(angle))).brightness;
        });
        const values = await Promise.all(around);
        const brightest = values.indexOf(Math.max(...values));
        return values[brightest] - values[(brightest + 4) % 8];
      },
      { timeout: 15_000 },
    )
    .toBeGreaterThan(80);
});

test("live_eclipse_prints_the_drawing", async ({ page }) => {
  await openLive(page, LUNAR);
  await page.emulateMedia({ media: "print" });
  await expect(getCanvas(page)).toBeHidden();
  await expect(page.getByText("月面的斑紋是示意", { exact: false })).toBeVisible();
  // 印出來的月亮仍是深色天空裡的紅色，不是負片
  await expect(page.getByTestId("sky")).toHaveCSS("background-color", /oklch\(0\.1|rgb\((\d|1\d),/);
});

test("totally_eclipsed_moon_is_red", async ({ page }) => {
  await openLive(page, LUNAR);
  await expect
    .poll(async () => {
      const { red, blue } = await getColor(page, 0.3, 0, 0.3);
      return red - blue;
    })
    .toBeGreaterThan(60);
  await expect(page.getByText(/影子裡的紅色是穿過地球大氣的陽光/)).toBeVisible();

  // 初虧時整個月面還照得到陽光
  await page.getByRole("button", { name: /^初虧/ }).click();
  await expect
    .poll(
      async () => {
        const { red, blue } = await getColor(page, 0, 0, 0.5);
        return red - blue;
      },
      { timeout: 15_000 },
    )
    .toBeLessThan(25);
});

test("turning_effects_off_returns_to_the_drawing", async ({ page }) => {
  await openLive(page, SOLAR);
  await expect(page.getByTestId("corona")).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "切換主題", includeHidden: true }).click();
  await page.getByRole("menuitemcheckbox", { name: "動態特效" }).click();
  await expect(getCanvas(page)).toHaveCount(0);
  await expect(page.getByText(/全食時日冕的形狀是示意/)).toBeVisible();
  await expect(page.getByText(/鑽石環與貝里珠由此算出/)).toBeHidden();
});

test("live_eclipse_files_are_not_loaded_when_effects_are_off", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (request) => {
    if (LIVE_FILES.test(request.url())) files.push(request.url());
  });
  await chooseEffects(page, "off");
  await page.goto(SOLAR, { waitUntil: "networkidle" });
  await page.getByTestId("sky").scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  expect(files).toEqual([]);
  await expect(page.getByTestId("corona")).toBeVisible();
});
