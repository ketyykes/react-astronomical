import { expect, test } from "@playwright/test";

test("navigation_marks_current_section", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "主要導覽" });
  const tonight = nav.getByRole("link", { name: "今晚天空" });
  const eclipses = nav.getByRole("link", { name: "日月食" });

  await page.goto("/");
  await expect(tonight).toHaveAttribute("aria-current", "page");
  await expect(eclipses).not.toHaveAttribute("aria-current");

  for (const path of ["/eclipses", "/eclipses/total-solar-eclipse-2027-08-02"]) {
    await page.goto(path);
    await expect(eclipses, path).toHaveAttribute("aria-current", "page");
    await expect(tonight, path).not.toHaveAttribute("aria-current");
  }

  for (const path of ["/constellations", "/constellations/ori"]) {
    await page.goto(path);
    await expect(tonight, path).toHaveAttribute("aria-current", "page");
  }

  await page.goto("/en/eclipses");
  await expect(
    page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Eclipses" }),
  ).toHaveAttribute("aria-current", "page");
});

test("navigation_fits_small_screen", async ({ page }) => {
  for (const [path, label, eclipses, eclipsesUrl] of [
    ["/", "主要導覽", "日月食", "/eclipses"],
    ["/en", "Main", "Eclipses", "/en/eclipses"],
  ] as const) {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(path);
    const nav = page.getByRole("navigation", { name: label });
    for (const link of await nav.getByRole("link").all()) {
      await link.scrollIntoViewIfNeeded();
      await expect(link, path).toBeInViewport({ ratio: 1 });
      expect((await link.boundingBox())!.height, path).toBeGreaterThanOrEqual(44);
    }

    // 自成一列時延伸到螢幕左右邊緣，且頁面本身不可水平捲動
    for (const width of [320, 360, 1023]) {
      await page.setViewportSize({ width, height: 740 });
      const box = (await nav.boundingBox())!;
      expect([box.x, box.width], `${path} ${width}`).toEqual([0, width]);
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, `${path} ${width}`).toBeLessThanOrEqual(width);
    }

    // 連結維持目前語系
    await nav.getByRole("link", { name: eclipses }).click();
    await expect(page).toHaveURL(eclipsesUrl);
  }
});

test("current_section_is_scrolled_into_view", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "主要導覽" });
  const eclipses = nav.getByRole("link", { name: "日月食" });

  // 沒有超出時不淡出
  await page.goto("/eclipses");
  await expect(nav).toHaveCSS("--fade-left", "0px");
  await expect(nav).toHaveCSS("--fade-right", "0px");

  // 縮到很窄，讓現有項目就超出導覽列
  await page.setViewportSize({ width: 120, height: 740 });
  await expect(nav).toHaveCSS("--fade-right", "24px");
  await page.reload();
  await expect(eclipses).toBeInViewport({ ratio: 1 });
  await expect(nav).toHaveCSS("--fade-left", "24px");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("navigation_keeps_city", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "主要導覽" });

  await page.goto("/?city=tokyo");
  await nav.getByRole("link", { name: "日月食" }).click();
  await expect(page).toHaveURL("/eclipses?city=tokyo");

  // 只保留城市，不帶頁面專屬的參數
  await page.goto("/eclipses?city=tokyo&visible=1");
  await nav.getByRole("link", { name: "今晚天空" }).click();
  await expect(page).toHaveURL("/?city=tokyo");
});
