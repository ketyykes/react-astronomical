import { expect, test } from "@playwright/test";

test("lab_lists_experiments", async ({ page }) => {
  for (const [path, experiments] of [
    [
      "/lab",
      [
        ["黑洞", "/black-hole", "連光都逃不出來"],
        ["蟲洞", "/wormhole", "站在蟲洞前"],
        ["時間膨脹", "/time-dilation", "時間就過得愈慢"],
        ["星球重力", "/gravity", "誰最晚落地"],
        ["宇宙的大小", "/scale", "往外縮放"],
        ["生日星空", "/birthday", "你出生那晚"],
      ],
    ],
    [
      "/en/lab",
      [
        ["Black hole", "/en/black-hole", "not even light can escape"],
        ["Wormhole", "/en/wormhole", "in front of a wormhole"],
        ["Time dilation", "/en/time-dilation", "the slower your time runs"],
        ["Planet gravity", "/en/gravity", "who lands last"],
        ["Size of the universe", "/en/scale", "zoom out"],
        ["Birthday sky", "/en/birthday", "the night you were born"],
      ],
    ],
  ] as const) {
    await page.goto(path);
    const items = page.getByRole("main").getByRole("listitem");
    await expect(items, path).toHaveCount(experiments.length);
    for (const [index, [name, href, description]] of experiments.entries()) {
      const item = items.nth(index);
      await expect(item.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
      await expect(item.getByText(description)).toBeVisible();
    }
  }
});

test("lab_navigation_covers_experiments", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "主要導覽" });
  const lab = nav.getByRole("link", { name: "宇宙實驗室" });

  for (const path of [
    "/lab",
    "/black-hole",
    "/wormhole",
    "/time-dilation",
    "/gravity",
    "/scale",
    "/birthday",
  ]) {
    await page.goto(path);
    await expect(lab, path).toHaveAttribute("aria-current", "page");
    await expect(nav.locator("[aria-current]"), path).toHaveCount(1);
  }

  // 實驗頁的麵包屑回到索引
  await page.getByRole("navigation", { name: "麵包屑" }).getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("宇宙實驗室");
  await expect(page).toHaveURL("/lab");
});
