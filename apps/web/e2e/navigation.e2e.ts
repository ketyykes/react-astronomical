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

  await page.goto("/en/eclipses");
  await expect(
    page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Eclipses" }),
  ).toHaveAttribute("aria-current", "page");
});

test("navigation_fits_small_screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });

  for (const [path, label] of [
    ["/", "主要導覽"],
    ["/en", "Main"],
  ] as const) {
    await page.goto(path);
    const links = page.getByRole("navigation", { name: label }).getByRole("link");
    await expect(links, path).toHaveCount(2);
    for (const link of await links.all()) {
      await expect(link, path).toBeInViewport();
      expect((await link.boundingBox())!.height, path).toBeGreaterThanOrEqual(44);
    }
    await links.last().click();
    await expect(page).toHaveURL(/\/eclipses$/);
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(scrollWidth, path).toBeLessThanOrEqual(innerWidth);
  }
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
