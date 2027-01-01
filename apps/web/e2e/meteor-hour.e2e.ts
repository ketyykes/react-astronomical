import { expect, type Page, test } from "@playwright/test";

const SECTION = "section[aria-labelledby=meteor-hour-title]";
// 即時畫面才會用到的檔案
const LIVE_FILES = /stars.*\.bin|milky-way|meteor-renderer/;

const setEffects = (page: Page, value: "on" | "off") =>
  page.addInitScript((effects) => localStorage.setItem("effects", effects), value);

test("meteors_play_without_layout_shift", async ({ page }) => {
  await setEffects(page, "on");
  await page.goto("/meteor-showers/perseids");
  const section = page.locator(SECTION);
  await section.scrollIntoViewIfNeeded();
  const before = await section.boundingBox();
  await expect(section.locator("canvas")).toBeVisible({ timeout: 30_000 });
  await expect(section.getByText(/30 秒播完/)).toBeVisible();
  await expect(section.getByText(/疊在一張圖上/)).toBeHidden();
  expect((await section.boundingBox())!.height).toBe(before!.height);

  // 流星會動：相隔一段時間的畫面不同
  const view = section.locator("canvas");
  const first = await view.screenshot();
  await page.waitForTimeout(1500);
  expect(first.equals(await view.screenshot())).toBe(false);
});

test("meteors_are_stacked_when_effects_are_off", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await setEffects(page, "off");
  await page.goto("/meteor-showers/perseids?city=tokyo");
  const section = page.locator(SECTION);
  await section.scrollIntoViewIfNeeded();
  await expect(section.getByText(/疊在一張圖上/)).toBeVisible();
  await expect(section.getByText(/30 秒播完/)).toBeHidden();
  const count = Number(
    (await section.getByText(/疊在一張圖上/).textContent())!.match(/估計的 (\d+)/)![1],
  );
  const shapes = await section.locator("svg path[opacity]").evaluateAll(
    (paths) =>
      paths
        .map((path) => path.getAttribute("d"))
        .join("")
        .split("M").length,
  );
  expect(shapes - 1).toBe(count);
  await expect(section.locator("canvas")).toHaveCount(0);
  expect(requests.filter((url) => LIVE_FILES.test(url))).toEqual([]);
});

test.describe("without_javascript", () => {
  test.use({ javaScriptEnabled: false });

  test("meteors_are_readable_without_javascript", async ({ page }) => {
    await page.goto("/en/meteor-showers/geminids");
    const section = page.locator(SECTION);
    await expect(section.getByText(/stacked in one picture/)).toBeVisible();
    await expect(section.getByText(/played here in 30 seconds/)).toBeHidden();
    await expect(section.locator("svg")).toBeVisible();
  });
});
