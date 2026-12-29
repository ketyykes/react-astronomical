import { expect, test } from "@playwright/test";

import { getLayoutShift, TRACK_LAYOUT_SHIFT } from "./fixtures/layout-shift";

test.beforeEach(async ({ page }) => {
  // 模擬未登入狀態，不需要啟動後端
  await page.route("**/api/auth/get-session", (route) =>
    route.fulfill({
      json: null,
      headers: {
        "access-control-allow-origin": route.request().headers().origin ?? "*",
        "access-control-allow-credentials": "true",
      },
    }),
  );
});

test("pages_show_header_and_footer", async ({ page }) => {
  await page.goto("/");

  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: /^觀天/ })).toHaveAttribute("href", "/");
  await expect(header.getByRole("button", { name: "切換主題" })).toBeVisible();
  await expect(header.getByRole("link", { name: "English" })).toBeVisible();

  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: /d3-celestial/ })).toHaveAttribute(
    "href",
    "https://github.com/ofrohn/d3-celestial",
  );
  await expect(footer.getByRole("link", { name: /Astronomy Engine/ })).toHaveAttribute(
    "href",
    "https://github.com/cosinekitty/astronomy",
  );
});

test("english_brand_links_to_english_home", async ({ page }) => {
  await page.goto("/en/login");

  await expect(
    page.getByRole("banner").getByRole("link", { name: "Skywell", exact: true }),
  ).toHaveAttribute("href", "/en");
});

test("brand_link_keeps_city", async ({ page }) => {
  const banner = page.getByRole("banner");
  for (const [path, name, home] of [
    ["/planets", /^觀天/, "/"],
    ["/en/planets?city=tokyo", "Skywell", "/en?city=tokyo"],
    ["/planets?city=tokyo", /^觀天/, "/?city=tokyo"],
  ] as const) {
    await page.goto(path);
    await expect(banner.getByRole("link", { name }), path).toHaveAttribute("href", home);
  }

  await banner.getByRole("link", { name: /^觀天/ }).click();
  await expect(page).toHaveURL("/?city=tokyo");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("東京");
});

test("not_found_page_keeps_shell", async ({ page }) => {
  const response = await page.goto("/not/a/page");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "回首頁" })).toHaveAttribute(
    "href",
    "/",
  );
});

test("skip_link_moves_focus_to_main", async ({ page }) => {
  await page.goto("/");

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "跳至主要內容" })).toBeInViewport();
  await page.keyboard.press("Enter");

  await expect(page.getByRole("main")).toBeFocused();
});

test("page_fits_small_screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });

  for (const path of ["/", "/en", "/login", "/not/a/page"]) {
    await page.goto(path);
    await expect(page.getByRole("contentinfo"), path).toBeVisible();
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(scrollWidth, path).toBeLessThanOrEqual(innerWidth);
  }
});

test("late_font_does_not_shift_layout", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(TRACK_LAYOUT_SHIFT);
  // 首次畫面之後才載入字型
  await page.route(/\.woff2/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });

  for (const path of ["/", "/en", "/eclipses", "/en/eclipses", "/planets", "/meteor-showers"]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.fonts.check("16px B612")), path).toBe(true);
    expect(await getLayoutShift(page), path).toBeLessThan(0.1);
  }
});
