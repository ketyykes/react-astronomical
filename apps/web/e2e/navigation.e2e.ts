import { expect, type Locator, type Page, test } from "@playwright/test";

import { expectSection } from "./fixtures/navigation";

const PAGES = [
  "/",
  "/sky",
  "/stargazing",
  "/stargazing/taiwan",
  "/planets",
  "/moon",
  "/sun",
  "/sun/taiwan",
  "/sun/street-sunsets",
  "/constellations",
  "/constellations/zodiac",
  "/iss",
  "/iss/tiangong",
  "/milky-way",
  "/eclipses",
  "/meteor-showers",
  "/aurora",
  "/calendar",
  "/solar-system",
  "/mars",
  "/asteroids",
  "/exoplanets",
  "/launches",
  "/probes",
  "/moon-landings",
  "/mars-landings",
  "/history",
  "/lab",
  "/black-hole",
  "/wormhole",
  "/time-dilation",
  "/gravity",
  "/scale",
  "/birthday",
  "/widgets",
  "/developers",
];

/** 選單關閉後，稍晚一點才解除捲動鎖定，因此捲到有反應為止 */
async function expectScrollable(page: Page) {
  await expect(async () => {
    await page.mouse.wheel(0, 500);
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 500 })
      .toBeGreaterThan(100);
  }).toPass();
}

function getMenu(page: Page, name = "主要導覽") {
  return page.getByRole("navigation", { name });
}

/** 尚未 hydrate 時按了沒有反應，因此重試到開啟為止 */
async function openMobileMenu(page: Page, button = "選單") {
  const dialog = page.getByRole("dialog", { name: button });
  await expect(async () => {
    await page.getByRole("button", { name: button }).click({ timeout: 1000 });
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass();
  return dialog;
}

async function expectNoOverflow(page: Page, message: string) {
  const overflow = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });
  expect(overflow, message).toBeLessThanOrEqual(0);
}

test("category_opens_with_mouse_and_keyboard", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const events = getMenu(page).getByRole("button", { name: "天象" });
  const eclipses = page.getByRole("link", { name: /^日月食 / });
  const names = [/^日月食 /, /^流星雨 /, /^極光 /, /^整年天象 /];
  await expect(eclipses).toHaveCount(0);

  // 滑過展開，移到面板上不會關閉
  await events.hover();
  for (const name of names) {
    await expect(page.getByRole("link", { name })).toBeVisible();
  }
  await page.getByRole("link", { name: names[2] }).hover();
  await expect(eclipses).toBeVisible();
  await page.mouse.move(5, 700, { steps: 5 });
  await expect(eclipses).toHaveCount(0);

  // 鍵盤展開、逐項移動、Escape 關閉並回到分類
  await events.focus();
  await page.keyboard.press("Enter");
  await expect(events).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(eclipses).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: names[1] })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(eclipses).toHaveCount(0);
  await expect(events).toBeFocused();

  // 點選後前往並關閉
  await events.click();
  await eclipses.click();
  await expect(page).toHaveURL("/eclipses");
  await expect(page.getByRole("link", { name: names[1] })).toHaveCount(0);
});

test.describe(() => {
  test.use({ hasTouch: true });

  test("click_after_hover_keeps_menu_open", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const events = getMenu(page).getByRole("button", { name: "天象" });
    const worlds = getMenu(page).getByRole("button", { name: "太陽系內外" });
    const expectOpen = (category: Locator, isOpen: boolean, message: string) =>
      expect(category, message).toHaveAttribute("aria-expanded", `${isOpen}`);
    // 展開時元件會暫時攔截指標事件，用 hover() 移到另一類會逾時，因此直接移動滑鼠
    const moveTo = async (category: Locator) => {
      const { x, y, width, height } = (await category.boundingBox())!;
      await page.mouse.move(x + width / 2, y + height / 2, { steps: 12 });
      await expectOpen(category, true, "滑過");
    };
    const click = async () => {
      await page.mouse.down();
      await page.mouse.up();
    };

    // 元件在滑過展開 0.5 秒之後，才會把點擊當成要關閉
    for (const delay of [100, 800]) {
      for (const path of [[events], [events, worlds]]) {
        for (const category of path) {
          await moveTo(category);
          await page.waitForTimeout(delay);
        }
        const category = path.at(-1)!;
        const message = `停 ${delay} 毫秒，經過 ${path.length} 類`;
        await click();
        await expectOpen(category, true, `${message}，點第一次`);
        await click();
        await expectOpen(category, false, `${message}，點第二次`);
        await page.mouse.move(5, 700, { steps: 5 });
      }
    }

    // 鍵盤與觸控每次都切換，滑鼠停在分類上時也一樣
    for (const category of [events, worlds]) {
      await moveTo(events);
      await page.waitForTimeout(800);
      await category.press("Enter");
      await expectOpen(category, category === worlds, "滑鼠停在「天象」時按鍵盤");
      await page.keyboard.press("Escape");
      await page.mouse.move(5, 700, { steps: 5 });
    }
    for (const isOpen of [true, false, true, false]) {
      await events.press("Enter");
      await expectOpen(events, isOpen, "鍵盤");
    }
    for (const isOpen of [true, false, true, false]) {
      await events.tap();
      await expectOpen(events, isOpen, "觸控");
    }
  });
});

test("navigation_marks_current_section", async ({ page }) => {
  for (const [path, category, current] of [
    ["/", "今晚觀星", "今晚的星空"],
    ["/eclipses", "天象", "日月食"],
    ["/eclipses/total-solar-eclipse-2027-08-02", "天象", "日月食"],
    ["/moon-landings", "太空任務", "月球登陸地點"],
    ["/planets/jupiter", "今晚觀星", "行星"],
    ["/en/constellations/ori", "Tonight", "Constellations"],
  ] as const) {
    await page.goto(path);
    await expectSection(page, category, current);
  }
  // 展開後標示目前頁面
  await page.goto("/eclipses", { waitUntil: "networkidle" });
  await getMenu(page).getByRole("button", { name: "天象" }).click();
  const popup = page.getByRole("navigation", { name: "天象" });
  await expect(popup.locator("[aria-current=page]")).toHaveText(/^日月食 /);

  // 不屬於任何分類
  await page.goto("/developers");
  await expectSection(page, null, null);
});

test("navigation_fits_every_width", async ({ page }) => {
  for (const [path, label, menu] of [
    ["/", "主要導覽", "選單"],
    ["/en", "Main", "Menu"],
  ] as const) {
    await page.goto(path);
    for (const width of [320, 360, 768, 1023, 1024, 1280, 1536]) {
      await page.setViewportSize({ width, height: 740 });
      const isWide = width >= 1024;
      await expect(getMenu(page, label), `${width}`).toBeVisible({ visible: isWide });
      await expect(page.getByRole("button", { name: menu }), `${width}`).toBeVisible({
        visible: !isWide,
      });
      // 頁首只有一列
      const { height } = (await page.getByRole("banner").boundingBox())!;
      expect(height, `${path} ${width}`).toBeLessThan(80);
      await expectNoOverflow(page, `${path} ${width}`);
    }
  }
});

test("navigation_keeps_city", async ({ page }) => {
  await page.goto("/eclipses?city=tokyo&visible=1", { waitUntil: "networkidle" });
  // 只保留城市，不帶頁面專屬的參數
  await getMenu(page).getByRole("button", { name: "太陽系內外" }).click();
  await page.getByRole("link", { name: /^火星 / }).click();
  await expect(page).toHaveURL("/mars?city=tokyo");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en?city=tokyo");
  const menu = await openMobileMenu(page, "Menu");
  await menu.getByRole("link", { name: "Eclipses" }).click();
  await expect(page).toHaveURL("/en/eclipses?city=tokyo");
});

test("mobile_menu_traps_and_restores_focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = page.getByRole("button", { name: "選單" });

  const menu = await openMobileMenu(page);
  for (let index = 0; index < 32; index++) {
    await page.keyboard.press("Tab");
    expect(await menu.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(button).toBeFocused();

  await button.click();
  await menu.getByRole("button", { name: "關閉", exact: true }).click();
  await expect(menu).toHaveCount(0);
  await expect(button).toBeFocused();

  // 點選單外的背景
  await button.click();
  await expect(menu).toBeVisible();
  await page.mouse.click(10, 400);
  await expect(menu).toHaveCount(0);
});

test("mobile_menu_navigates_and_closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.evaluate(() => window.scrollTo(0, 0));
  const menu = await openMobileMenu(page);
  await menu.getByRole("link", { name: "火星", exact: true }).click();
  await expect(page).toHaveURL("/mars");
  await expect(menu).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  await expectScrollable(page);

  // 開啟時轉成寬螢幕，選單關閉且頁面可以捲動
  await page.goto("/mars");
  await openMobileMenu(page);
  await page.setViewportSize({ width: 1100, height: 844 });
  await expect(menu).toHaveCount(0);
  await expect(getMenu(page)).toBeVisible();
  await expectScrollable(page);
});

test("mobile_menu_scrolls_on_short_screens", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  for (const [path, name, last] of [
    ["/", "選單", "生日星空"],
    ["/en", "Menu", "Birthday sky"],
  ] as const) {
    await page.goto(path);
    const menu = await openMobileMenu(page, name);
    const links = menu.getByRole("link");
    await expect(links).toHaveCount(PAGES.length - 2);
    for (const link of await links.all()) {
      const { height } = (await link.boundingBox())!;
      expect(height, await link.innerText()).toBeGreaterThanOrEqual(44);
      // 文字沒有被切斷
      expect(await link.evaluate((item) => item.scrollWidth <= item.clientWidth)).toBe(true);
    }
    // 用滾輪捲動，scrollIntoView 連不能捲動的容器也會捲
    await menu.hover();
    await page.mouse.wheel(0, 5000);
    await expect(menu.getByRole("link", { name: last })).toBeInViewport({ ratio: 1 });
    await expectNoOverflow(page, path);
  }
});

test("history_navigation_closes_menus", async ({ page }) => {
  await page.goto("/mars", { waitUntil: "networkidle" });
  await page
    .getByRole("navigation", { name: "所有頁面" })
    .getByRole("link", { name: "日月食" })
    .click();
  await expect(page).toHaveURL("/eclipses");
  await getMenu(page).getByRole("button", { name: "天象" }).click();
  const meteors = page.getByRole("link", { name: /^流星雨 / });
  await expect(meteors).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL("/mars");
  await expect(meteors).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goForward();
  await expect(page).toHaveURL("/eclipses");
  const menu = await openMobileMenu(page);
  await page.goBack();
  await expect(page).toHaveURL("/mars");
  await expect(menu).toHaveCount(0);
});

test("navigation_shows_keyboard_focus", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const expectOutline = () =>
    expect
      .poll(() =>
        page.evaluate(() => {
          const { outlineStyle, outlineWidth } = getComputedStyle(document.activeElement!);
          return `${outlineStyle} ${outlineWidth}`;
        }),
      )
      .toBe("solid 2px");
  const events = getMenu(page).getByRole("button", { name: "天象" });
  await events.focus();
  await page.keyboard.press("Enter");
  await expect(events).toHaveAttribute("aria-expanded", "true");
  await expectOutline();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: /^日月食 / })).toBeFocused();
  await expectOutline();
});

test("navigation_fits_enlarged_text", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const [path, name] of [
    ["/", "選單"],
    ["/en", "Menu"],
    ["/en/lab", "Menu"],
    // 地名很長的標題與欄位多的比較表
    ["/aurora?place=kangerlussuaq", "選單"],
    ["/en/aurora?place=stewart-island", "Menu"],
  ] as const) {
    await page.goto(path);
    // 等同把瀏覽器的預設字級從 16px 調成 24px
    await page.addStyleTag({ content: "html { font-size: 24px }" });
    await expectNoOverflow(page, path);
    const menu = await openMobileMenu(page, name);
    for (const item of await menu.locator("a, button").all()) {
      const overflow = await item.evaluate((element) => element.scrollWidth - element.clientWidth);
      expect(overflow, await item.innerText()).toBeLessThanOrEqual(0);
    }
  }
});

test("page_index_works_without_script", async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/?city=tokyo");
    // 沒有 JavaScript 時按了不會有反應的按鈕都不顯示
    await expect(page.getByRole("button", { name: "選單" })).toBeHidden();
    await expect(getMenu(page)).toBeHidden();
    await page.getByRole("banner").getByRole("link", { name: "所有頁面" }).click();
    const index = page.getByRole("navigation", { name: "所有頁面" });
    await expect(index).toBeInViewport();
    await index.getByRole("link", { name: "火星", exact: true }).click();
    await expect(page).toHaveURL("/mars?city=tokyo");
  }
  await context.close();
});

test("html_links_to_every_public_page", async ({ request }) => {
  for (const path of ["/", "/en/lab", "/eclipses/total-solar-eclipse-2027-08-02"]) {
    const html = await (await request.get(path)).text();
    const prefix = path.startsWith("/en") ? "/en" : "";
    for (const item of PAGES) {
      const href = item === "/" ? prefix || "/" : `${prefix}${item}`;
      expect(html, `${path} → ${href}`).toContain(`href="${href}"`);
    }
  }
});
