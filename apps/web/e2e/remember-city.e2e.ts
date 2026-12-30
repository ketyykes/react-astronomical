import { expect, test } from "@playwright/test";

test("chosen_city_is_remembered", async ({ page }) => {
  await page.goto("/moon");
  await page.getByLabel("觀測城市").selectOption("kaohsiung");
  await expect(page).toHaveURL(/city=kaohsiung/);

  // 沒有城市的頁面，連結仍帶著上次選的城市
  await page.goto("/wormhole");
  await expect(page).toHaveURL(/\/wormhole$/);
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name: "行星", exact: true }),
  ).toHaveAttribute("href", "/planets?city=kaohsiung");

  // 直接打開時換成上次選的城市，保留其他參數與錨點
  await page.goto("/sun?date=2027-06-21#content");
  await expect(page).toHaveURL(/\/sun\?date=2027-06-21&city=kaohsiung#content$/);
  await expect(page.getByLabel("觀測城市")).toHaveValue("kaohsiung");

  // 分享的網址有指定城市時以網址為準，也不改變記住的城市
  await page.goto("/moon?city=tokyo");
  await expect(page.getByLabel("觀測城市")).toHaveValue("tokyo");
  await page.goto("/moon");
  await expect(page.getByLabel("觀測城市")).toHaveValue("kaohsiung");

  // 選回台北後，網址不再加上城市
  await page.getByLabel("觀測城市").selectOption("taipei");
  await expect(page).toHaveURL(/city=taipei/);
  await page.goto("/moon");
  await expect(page).toHaveURL(/\/moon$/);
});

test("remembered_city_does_not_change_what_a_link_means", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/moon");
  await page.getByLabel("觀測城市").selectOption("sydney");
  await expect(page).toHaveURL(/city=sydney/);

  // 回到上一頁時顯示台北，站內連結也要是台北
  await page.goBack();
  await expect(page.getByLabel("觀測城市")).toHaveValue("taipei");
  const planets = page.getByRole("contentinfo").getByRole("link", { name: "行星", exact: true });
  await expect(planets).toHaveAttribute("href", "/planets");

  // 沒有寫城市的過境連結指的是台北的那一次
  await page.goto("/iss?pass=2027-01-02T22:00Z");
  await expect(page).not.toHaveURL(/city=/);

  // 替別的網站設定小工具，不改變自己的城市
  await page.goto("/widgets?city=london");
  await page.getByLabel("觀測城市").selectOption("tokyo");
  await expect(page).toHaveURL(/city=tokyo/);

  // 由沒有城市的頁面換頁過去，連結帶著記住的城市，主控台沒有錯誤
  await page.goto("/wormhole");
  await expect(planets).toHaveAttribute("href", "/planets?city=sydney");
  await planets.click();
  await expect(page).toHaveURL(/\/planets\?city=sydney$/);
  await expect(page.getByLabel("觀測城市")).toHaveValue("sydney");
  expect(errors).toEqual([]);
});

test("unknown_city_is_explained", async ({ page }) => {
  await page.goto("/moon?city=nowhere");
  await expect(page.getByLabel("觀測城市")).toHaveValue("taipei");
  await expect(page.getByText("網址裡的城市不在清單上，先顯示台北。")).toBeVisible();
  await page.goto("/moon?city=tokyo");
  await expect(page.getByText("網址裡的城市不在清單上")).toHaveCount(0);
  await expect(page.locator("optgroup")).toHaveCount(2);
});

test("pages_end_with_next_steps", async ({ page }) => {
  await page.goto("/launches?city=tokyo");
  const related = page.getByRole("navigation", { name: "接著看" });
  await expect(related.getByRole("link")).toHaveCount(3);
  await related.getByRole("link", { name: /^太空史上的今天/ }).click();
  await expect(page).toHaveURL(/\/history\?city=tokyo$/);

  // 整年天象會轉到當年的網址，仍要有下一步
  await page.goto("/calendar");
  await expect(related.getByRole("link")).toHaveCount(3);

  await page.getByRole("link", { name: "回到頁首" }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test("missing_page_suggests_where_to_go", async ({ page }) => {
  const response = await page.goto("/constellations/nothing");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("找不到這一頁");
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: "星座" })).toHaveAttribute("href", "/constellations");
  await expect(main.getByRole("link", { name: "所有頁面" })).toHaveAttribute("href", "#all-pages");
});

test("controls_show_clear_focus", async ({ page }) => {
  for (const theme of ["light", "dark", "night"]) {
    await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
    await page.goto("/gravity");
    await page.getByRole("button", { name: "一起跳" }).focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    const button = page.getByRole("button", { name: "一起跳" });
    await expect(button, theme).toBeFocused();
    await expect(button, theme).toHaveCSS("outline-style", "solid");
    await expect(button, theme).toHaveCSS("outline-width", "2px");
    await expect(button, theme).toHaveCSS("outline-offset", "2px");

    // 內文連結的底線和底色的對比
    const contrast = await page.getByRole("main").evaluate((main) => {
      const link = main.querySelector("section a.underline")!;
      const context = new OffscreenCanvas(1, 1).getContext("2d")!;
      const getLuminance = (color: string) => {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const [red, green, blue] = [...context.getImageData(0, 0, 1, 1).data].map((value) => {
          const channel = value / 255;
          return channel > 0.04045 ? ((channel + 0.055) / 1.055) ** 2.4 : channel / 12.92;
        });
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      };
      const colors = [
        getComputedStyle(link).textDecorationColor,
        getComputedStyle(document.body).backgroundColor,
      ].map(getLuminance);
      return (Math.max(...colors) + 0.05) / (Math.min(...colors) + 0.05);
    });
    expect(contrast, theme).toBeGreaterThanOrEqual(3);
  }
});
