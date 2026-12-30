import { expect, test } from "@playwright/test";

import { expectSection } from "./fixtures/navigation";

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
  for (const [path, name] of [
    ["/lab", "實驗室總覽"],
    ["/black-hole", "黑洞"],
    ["/wormhole", "蟲洞"],
    ["/time-dilation", "時間膨脹"],
    ["/gravity", "星球重力"],
    ["/scale", "宇宙的大小"],
    ["/birthday", "生日星空"],
  ]) {
    await page.goto(path);
    await expectSection(page, "宇宙實驗室", name);
  }

  // 實驗頁的麵包屑回到索引
  await page.getByRole("navigation", { name: "麵包屑" }).getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("宇宙實驗室");
  await expect(page).toHaveURL("/lab");
});

test("experiments_link_to_next", async ({ page }) => {
  // 頭尾相接：一直按下一個，會走完六個實驗並回到第一個
  await page.goto("/black-hole");
  for (const path of ["wormhole", "time-dilation", "gravity", "scale", "birthday", "black-hole"]) {
    const next = page
      .getByRole("navigation", { name: "其他實驗" })
      .getByRole("link", { name: /^下一個實驗/ });
    // 網址先換、畫面後換，等連結換好才點
    await expect(next).toHaveAttribute("href", `/${path}`);
    await next.click();
    await expect(page).toHaveURL(new RegExp(`/${path}$`));
  }
  await page.goto("/en/wormhole");
  await expect(page.getByRole("link", { name: "Previous experiment Black hole" })).toHaveAttribute(
    "href",
    "/en/black-hole",
  );
});

test("main_action_is_in_first_view", async ({ page }) => {
  for (const [width, height] of [
    // 扣掉瀏覽器工具列後的常見手機高度
    [390, 664],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    for (const [path, name] of [
      ["/wormhole", "穿越蟲洞"],
      ["/en/wormhole", "Travel through"],
      ["/black-hole", "暫停旋轉"],
      ["/en/black-hole", "Pause"],
    ]) {
      await page.goto(path);
      const button = page.getByRole("button", { name });
      await expect(button, path).toBeInViewport({ ratio: 1 });
    }
  }
});
