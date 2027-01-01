import { expect, test, type Page } from "@playwright/test";

const ORION = "/constellations/ori";
const LIVE_FILE = /depth-canvas/;
const LIVE_TIMEOUT = 30_000;

const getSection = (page: Page, name = "獵戶座") =>
  page.getByRole("region", { name: `${name}從旁邊看是什麼樣子？` });
const getView = (page: Page, name: string) => getSection(page).getByRole("button", { name });

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

test("constellation_turns_to_its_side_without_layout_shift", async ({ page }) => {
  await chooseEffects(page, "on");
  await page.goto(ORION);
  const section = getSection(page);
  const height = (await section.boundingBox())!.height;
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
  // 先停在從地球看的樣子，再自己轉到側面
  await expect(getView(page, "從側面看")).toHaveAttribute("aria-pressed", "true");
  expect((await section.boundingBox())!.height).toBe(height);

  await getView(page, "從地球看").click();
  await expect(getView(page, "從地球看")).toHaveAttribute("aria-pressed", "true");
  // 自己轉過之後，兩個角度都不是
  await section.getByRole("application").press("ArrowRight");
  await expect(getView(page, "從地球看")).toHaveAttribute("aria-pressed", "false");
  await expect(getView(page, "從側面看")).toHaveAttribute("aria-pressed", "false");

  await page.getByRole("link", { name: /^下一個/ }).click();
  await expect(getSection(page)).toBeHidden();
  await expect(page.getByRole("region", { name: /從旁邊看是什麼樣子/ })).toBeVisible();
});

test("constellation_depth_without_effects", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (request) => files.push(request.url()));
  await chooseEffects(page, "off");
  await page.goto(ORION);
  const section = getSection(page);
  await section.scrollIntoViewIfNeeded();
  await expect(section).toContainText("參宿五離我們最近，約 250 光年");
  await expect(section.getByRole("img")).toBeVisible();
  await expect(section.getByRole("button")).toHaveCount(0);
  await page.waitForLoadState("networkidle");
  expect(files.filter((url) => LIVE_FILE.test(url))).toEqual([]);
});

test.describe("without_javascript", () => {
  test.use({ javaScriptEnabled: false });

  test("constellation_depth_is_readable", async ({ page }) => {
    await page.goto(ORION);
    const section = getSection(page);
    await expect(section).toContainText("參宿七最遠，約 860 光年");
    await expect(section.getByText("地球", { exact: true }).first()).toBeAttached();
    await expect(section.getByRole("button")).toHaveCount(0);
  });
});
