import { expect, test, type Page } from "@playwright/test";

import { findCity } from "./fixtures/find-city";

const TOKEN_PAIRS = [
  ["--foreground", "--background"],
  ["--foreground", "--card"],
  ["--muted-foreground", "--background"],
  ["--muted-foreground", "--card"],
  ["--primary-foreground", "--primary"],
];

// 讀取權杖（或直接指定的顏色），經 canvas 轉成 sRGB 後計算 WCAG 對比度
function readContrasts(page: Page, pairs: string[][] = TOKEN_PAIRS) {
  return page.evaluate((pairs) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    const styles = getComputedStyle(document.documentElement);

    const luminance = (token: string) => {
      let color = token;
      if (token.startsWith("--")) color = styles.getPropertyValue(token).trim();
      if (!CSS.supports("color", color)) throw new Error(`${token} 不是有效顏色：${color}`);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = Array.from(context.getImageData(0, 0, 1, 1).data, (channel) => {
        const value = channel / 255;
        if (value <= 0.04045) return value / 12.92;
        return ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };

    return pairs.map(([text, background]) => {
      const [dark, light] = [luminance(text), luminance(background)].sort((a, b) => a - b);
      return { pair: `${text} / ${background}`, ratio: (light + 0.05) / (dark + 0.05) };
    });
  }, pairs);
}

function collectHydrationErrors(page: Page) {
  const errors: string[] = [];
  const collect = (text: string) => {
    if (/hydrat|did not match/i.test(text)) errors.push(text);
  };
  page.on("console", (message) => collect(message.text()));
  page.on("pageerror", (error) => collect(error.message));
  return errors;
}

// hydration 完成前的點擊不會開啟選單，因此重試
async function openThemeMenu(page: Page) {
  await expect(async () => {
    const button = page.getByRole("button", { name: "切換主題", includeHidden: true });
    if ((await button.getAttribute("aria-expanded")) !== "true") {
      await button.click({ timeout: 1000 });
    }
    await expect(page.getByRole("menu")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
}

function setNightMode(page: Page) {
  return page.addInitScript(() => localStorage.setItem("theme", "night"));
}

/** 截圖中每個色版的最大值 */
async function readMaxChannels(page: Page) {
  const screenshot = await page.screenshot();
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    const max = { red: 0, green: 0, blue: 0 };
    for (let i = 0; i < data.length; i += 4) {
      max.red = Math.max(max.red, data[i]);
      max.green = Math.max(max.green, data[i + 1]);
      max.blue = Math.max(max.blue, data[i + 2]);
    }
    return max;
  }, screenshot.toString("base64"));
}

async function expectOnlyRed(page: Page, label: string) {
  const { red, green, blue } = await readMaxChannels(page);
  expect(Math.max(green, blue), label).toBeLessThanOrEqual(2);
  expect(red, label).toBeGreaterThanOrEqual(200);
}

/** 以截圖的實際像素計算畫面內每段文字的對比：區域內最常見的顏色是背景，差距最大的是文字 */
async function readTextContrasts(page: Page) {
  const screenshot = await page.screenshot();
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    context.drawImage(image, 0, 0);

    // 夜視模式只有紅色，亮度只看紅色版
    const luminance = (red: number) => {
      const value = red / 255;
      if (value <= 0.04045) return (0.2126 * value) / 12.92;
      return 0.2126 * ((value + 0.055) / 1.055) ** 2.4;
    };
    const scale = devicePixelRatio;
    const bodyColor = getComputedStyle(document.body).color;
    const results: { text: string; kind: "body" | "muted" | "chart"; ratio: number }[] = [];
    // 打開選單時只量選單，底下的字會被遮住
    const root = document.querySelector("[role=menu]") ?? document.body;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.textContent!.trim();
      const parent = node.parentElement!;
      if (!/[\p{L}\p{N}]/u.test(text) || parent.closest("script, style, option, .sr-only"))
        continue;
      // 星圖標籤依寬度備有兩組；Chromium 對隱藏的那組仍回報文字座標，checkVisibility 也是 true，只有元素寬度為 0
      if (parent.getBoundingClientRect().width === 0) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rect = range.getBoundingClientRect();
      const [x, y] = [Math.floor(rect.x * scale), Math.floor(rect.y * scale)];
      const [width, height] = [Math.ceil(rect.width * scale), Math.ceil(rect.height * scale)];
      if (width < 4 || height < 4 || x < 0 || y < 0) continue;
      if (x + width > image.width || y + height > image.height) continue;

      const { data } = context.getImageData(x, y, width, height);
      const counts = new Map<number, number>();
      for (let i = 0; i < data.length; i += 4) {
        counts.set(data[i], (counts.get(data[i]) ?? 0) + 1);
      }
      const [background] = [...counts].sort((a, b) => b[1] - a[1])[0];
      const ratios = Array.from(counts.keys(), (red) => {
        const [dark, light] = [luminance(red), luminance(background)].sort((a, b) => a - b);
        return (light + 0.05) / (dark + 0.05);
      });
      let kind: "body" | "muted" | "chart" = "muted";
      if (parent.closest("svg")) kind = "chart";
      else if (getComputedStyle(parent).color === bodyColor) kind = "body";
      results.push({ text, kind, ratio: Math.max(...ratios) });
    }
    return results;
  }, screenshot.toString("base64"));
}

test("theme_follows_system_by_default", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");

  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
});

test("theme_choice_survives_reload", async ({ page }) => {
  const hydrationErrors = collectHydrationErrors(page);

  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");

  const light = page.getByRole("menuitemradio", { name: "亮色" });
  await openThemeMenu(page);
  await light.click();
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);

  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\blight\b/);
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);

  // 重新載入後能開啟選單，代表 hydration 已完成
  await openThemeMenu(page);
  await expect(light).toBeChecked();
  expect(hydrationErrors).toEqual([]);
});

test("text_contrast_meets_aa_in_both_themes", async ({ page }) => {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${colorScheme}\\b`));

    for (const { pair, ratio } of await readContrasts(page)) {
      expect(ratio, `${colorScheme} ${pair}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("form_error_text_meets_aa_in_both_themes", async ({ page }) => {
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

  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto("/login");
    await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${colorScheme}\\b`));
    await page.getByRole("button", { name: "註冊", exact: true }).click();

    const error = page.getByText("電子郵件格式不正確");
    await expect(error).toBeVisible();
    const color = await error.evaluate((element) => getComputedStyle(element).color);

    const [{ ratio }] = await readContrasts(page, [[color, "--background"]]);
    expect(ratio, `${colorScheme} ${color}`).toBeGreaterThanOrEqual(4.5);
  }
});

test("night_mode_shows_only_red", async ({ page }) => {
  // 測試環境以 CPU 繪製蟲洞的即時畫面，縮小畫面並放寬時限
  test.slow();
  await page.setViewportSize({ width: 640, height: 640 });
  await setNightMode(page);

  for (const path of ["/", "/wormhole", "/time-dilation", "/iss"]) {
    await page.goto(path);
    if (path === "/wormhole") {
      await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });
    }
    await expectOnlyRed(page, path);

    await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
    await expectOnlyRed(page, `${path} 頁尾`);
  }

  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "跳至主要內容" })).toBeFocused();
  await expectOnlyRed(page, "跳至主要內容");

  await openThemeMenu(page);
  await expectOnlyRed(page, "主題選單");
});

test.describe(() => {
  // 筆畫細的小字會因反鋸齒而量到偏低的對比，因此以兩倍解析度截圖
  test.use({ deviceScaleFactor: 2 });

  test("night_mode_text_is_readable", async ({ page, request }) => {
    // 天色夠暗的首頁才有夜視按鈕
    const home = `/?city=${await findCity(request, "dark")}`;
    await setNightMode(page);

    const expectReadable = async (label: string) => {
      const contrasts = await readTextContrasts(page);
      const kinds = contrasts.map(({ kind }) => kind);
      expect(kinds, label).toEqual(expect.arrayContaining(["body", "muted"]));
      for (const { text, kind, ratio } of contrasts) {
        expect(ratio, `${label} ${text}`).toBeGreaterThanOrEqual(kind === "body" ? 4.5 : 3);
      }
      return kinds;
    };

    for (const path of [home, "/iss"]) {
      await page.goto(path);
      await expectReadable(path);
    }

    // 星圖要捲到畫面內才量得到標籤
    await page.goto("/");
    await page.getByRole("main").locator("figure svg").first().scrollIntoViewIfNeeded();
    expect(await expectReadable("星圖")).toContain("chart");

    await openThemeMenu(page);
    await expect(page.getByRole("menuitemradio", { name: "夜視（紅光）" })).toBeChecked();
    // 等選單的淡入動畫結束
    await page
      .getByRole("menu")
      .evaluate((menu) => Promise.all(menu.getAnimations().map(({ finished }) => finished)));
    await expectReadable("主題選單");
  });
});

for (const colorScheme of ["dark", "light"] as const) {
  test(`night_mode_survives_forced_colors (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active", colorScheme });
    await setNightMode(page);
    await page.goto("/");

    const { red, green, blue } = await readMaxChannels(page);
    expect(Math.max(green, blue)).toBeLessThanOrEqual(2);
    expect(red).toBeGreaterThanOrEqual(200);
  });
}

test.describe(() => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 664 } });

  test("night_mode_layer_extends_past_viewport_without_scroll", async ({ page }) => {
    await page.goto("/");
    const readSize = () =>
      page.evaluate(() => {
        const { scrollWidth, scrollHeight } = document.documentElement;
        return { scrollWidth, scrollHeight, innerWidth, innerHeight };
      });
    await page.evaluate(() => document.fonts.ready);
    const size = await readSize();

    await page.locator("html").evaluate((html) => html.classList.add("night"));
    // 手機網址列收合時畫面會先變高，圖層要預留範圍
    const insets = await page.evaluate(() => {
      const { top, right, bottom, left } = getComputedStyle(document.documentElement, "::after");
      return [top, right, bottom, left];
    });
    expect(insets).toEqual(Array(4).fill("-100px"));
    expect(await readSize()).toEqual(size);
  });
});

test("lunar_shadow_outlines_are_visible", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.goto("/eclipses/total-lunar-eclipse-2028-12-31");
  const outlines = page.getByTestId("umbra").locator("xpath=../*");
  await expect(outlines).toHaveCount(2);

  for (const theme of ["dark", "night"]) {
    await page.locator("html").evaluate((html, theme) => html.setAttribute("class", theme), theme);
    // 把半透明的線疊在天空色上，換算成不透明的顏色
    const pairs = await outlines.evaluateAll((circles) =>
      circles.map((circle) => {
        const context = document.createElement("canvas").getContext("2d")!;
        const styles = getComputedStyle(circle);
        const readPixel = () => `rgb(${context.getImageData(0, 0, 1, 1).data.slice(0, 3).join()})`;
        context.fillStyle = styles.getPropertyValue("--sky");
        context.fillRect(0, 0, 1, 1);
        const sky = readPixel();
        context.globalAlpha = Number(styles.strokeOpacity);
        context.fillStyle = styles.stroke;
        context.fillRect(0, 0, 1, 1);
        return [readPixel(), sky];
      }),
    );
    for (const { pair, ratio } of await readContrasts(page, pairs)) {
      expect(ratio, `${theme} ${pair}`).toBeGreaterThanOrEqual(3);
    }
  }
});

test("dark_theme_applies_before_first_paint", async ({ page }) => {
  // 只送出 head，等同 body 還沒送達時瀏覽器先畫出的畫面
  await page.route("/", async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    await route.fulfill({ response, body: html.slice(0, html.indexOf("<body")) });
  });

  const cases = [
    { theme: null, system: "dark", expected: "dark" },
    { theme: null, system: "light", expected: "light" },
    { theme: "system", system: "dark", expected: "dark" },
    { theme: "dark", system: "light", expected: "dark" },
    { theme: "light", system: "dark", expected: "light" },
  ] as const;
  await page.goto("/");
  for (const { theme, system, expected } of cases) {
    await page.emulateMedia({ colorScheme: system });
    await page.evaluate((theme) => {
      if (theme) localStorage.setItem("theme", theme);
      else localStorage.removeItem("theme");
    }, theme);
    await page.reload();

    const html = page.locator("html");
    await expect(html, `${theme} ${system}`).toHaveClass(expected);
    await expect(html, `${theme} ${system}`).toHaveCSS("color-scheme", expected);
  }
});

test("night_mode_survives_reload_without_flash", async ({ page }) => {
  const hydrationErrors = collectHydrationErrors(page);
  // 記錄每一次繪製前的狀態；沒有夜視樣式的畫面只要出現一次就算閃現
  await page.addInitScript(() => {
    const frames: string[] = [];
    Object.assign(window, { paintedFrames: frames });
    const record = () => {
      const { colorScheme } = getComputedStyle(document.documentElement);
      const { mixBlendMode } = getComputedStyle(document.documentElement, "::after");
      frames.push(`${document.documentElement.className} ${colorScheme} ${mixBlendMode}`);
      requestAnimationFrame(record);
    };
    requestAnimationFrame(record);
  });
  const expectNoFlash = async () => {
    const frames = await page.evaluate(
      () => (window as unknown as { paintedFrames: string[] }).paintedFrames,
    );
    expect([...new Set(frames)]).toEqual(["night dark multiply"]);
  };

  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await openThemeMenu(page);
  const night = page.getByRole("menuitemradio", { name: "夜視（紅光）" });
  await expect(night).toHaveAccessibleDescription("紅光較不影響眼睛適應黑暗，記得也調低螢幕亮度");
  await night.click();
  await expect(page.locator("html")).toHaveClass("night");

  await page.reload();
  // 能開啟選單代表 hydration 已完成
  await openThemeMenu(page);
  await expect(night).toBeChecked();
  await page.keyboard.press("Escape");
  await expectNoFlash();

  // 站內換頁與直接開啟另一頁
  await page.getByRole("contentinfo").getByRole("link", { name: "給開發者與 AI" }).click();
  await expect(page).toHaveURL("/developers");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoFlash();
  await page.goto("/moon");
  await openThemeMenu(page);
  await expectNoFlash();

  expect(hydrationErrors).toEqual([]);
});

test("home_offers_night_mode_after_dark", async ({ page, request }) => {
  const darkCity = await findCity(request, "dark");
  const brightCity = await findCity(request, "bright");
  const main = page.getByRole("main");
  await page.setViewportSize({ width: 390, height: 844 });

  for (const [path, enterName, leaveName] of [
    ["/", "切到夜視（紅光）", "關閉夜視"],
    ["/en", "Switch to night vision (red)", "Turn off night vision"],
  ] as const) {
    const enter = main.getByRole("button", { name: enterName });
    const leave = main.getByRole("button", { name: leaveName });

    await page.goto(`${path}?city=${brightCity}`);
    await expect(main.getByRole("img", { name: /星圖|Star chart/ })).toBeAttached();
    await expect(enter).toHaveCount(0);

    await page.goto(`${path}?city=${darkCity}`, { waitUntil: "networkidle" });
    await expect(enter, path).toBeInViewport({ ratio: 1 });
    expect((await enter.boundingBox())!.height, path).toBeGreaterThanOrEqual(44);
    await expect(leave).toHaveCount(0);

    await enter.click();
    await expect(leave, path).toBeInViewport({ ratio: 1 });
    await expect(enter).toHaveCount(0);
    await expectOnlyRed(page, path);
    await leave.click();
    await expect(enter).toBeVisible();
  }
});

test("leaving_night_mode_restores_theme", async ({ page, request }) => {
  // 要重新載入很多次
  test.slow();
  const hydrationErrors = collectHydrationErrors(page);
  const html = page.locator("html");
  const enter = page.getByRole("main").getByRole("button", { name: "切到夜視（紅光）" });
  const leave = page.getByRole("main").getByRole("button", { name: "關閉夜視" });
  const selectTheme = async (name: string) => {
    await openThemeMenu(page);
    await page.getByRole("menuitemradio", { name }).click();
    // 選了之後選單不會自動關閉
    await page.keyboard.press("Escape");
  };
  const expectTheme = async (name: string, applied: string) => {
    await expect(html).toHaveClass(applied);
    await openThemeMenu(page);
    await expect(page.getByRole("menuitemradio", { name })).toBeChecked();
    await page.keyboard.press("Escape");
  };

  // 作業系統是暗色，亮色與跟隨系統才分得出來
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(`/?city=${await findCity(request, "dark")}`);
  for (const [name, applied, isFromMenu] of [
    ["亮色", "light", false],
    ["暗色", "dark", false],
    ["跟隨系統", "dark", false],
    ["亮色", "light", true],
  ] as const) {
    await selectTheme(name);
    if (isFromMenu) await selectTheme("夜視（紅光）");
    else await enter.click();
    await expect(html).toHaveClass("night");
    await page.reload({ waitUntil: "networkidle" });
    await leave.click();
    await expectTheme(name, applied);
    // 原本的選項只在夜視期間記著
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(["theme"]);
  }

  // 沒有記錄可用
  await page.evaluate(() => localStorage.setItem("theme", "night"));
  await page.reload({ waitUntil: "networkidle" });
  await leave.click();
  await expectTheme("跟隨系統", "dark");

  // 瀏覽器不允許使用儲存空間
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("denied", "SecurityError");
      },
    });
  });
  await page.reload({ waitUntil: "networkidle" });
  await enter.click();
  await expect(html).toHaveClass("night");
  await leave.click();
  await expectTheme("跟隨系統", "dark");

  expect(hydrationErrors).toEqual([]);
});

test("night_button_hidden_without_script", async ({ browser, baseURL, request }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`/?city=${await findCity(request, "dark")}`);

  // 伺服器輸出了按鈕，但是不顯示
  const button = page.getByRole("main").locator("button", { hasText: "切到夜視（紅光）" });
  await expect(button).toHaveCount(1);
  await expect(button).toBeHidden();
  await context.close();
});

test("mobile_menu_toggles_night_mode", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [path, name, enterName, leaveName] of [
    ["/mars", "選單", "切到夜視（紅光）", "關閉夜視"],
    ["/en/lab", "Menu", "Switch to night vision (red)", "Turn off night vision"],
  ] as const) {
    await page.goto(path, { waitUntil: "networkidle" });
    const html = page.locator("html");
    const trigger = page.getByRole("button", { name });
    const menu = page.getByRole("dialog", { name });
    // 緊接在標題列的關閉按鈕之後，也就是第一個項目
    const toggle = menu.locator("a, button").nth(1);

    await trigger.click();
    await expect(toggle).toHaveAccessibleName(enterName);
    expect((await toggle.boundingBox())!.height, path).toBeGreaterThanOrEqual(44);
    await toggle.click();
    await expect(html).toHaveClass("night");
    await expect(menu).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expectOnlyRed(page, path);

    await trigger.click();
    await expect(toggle).toHaveAccessibleName(leaveName);
    await expectOnlyRed(page, `${path} 選單`);
    await toggle.click();
    await expect(html).not.toHaveClass("night");
    await expect(menu).toHaveCount(0);
    await expect(trigger).toBeFocused();
  }
});

test("theme_controls_are_easy_to_tap", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const banner = page.getByRole("banner");

  for (const [path, language, label] of [
    ["/", "English", "切換主題"],
    ["/en", "中文", "Change theme"],
  ] as const) {
    await page.goto(path, { waitUntil: "networkidle" });
    const toggle = banner.getByRole("button", { name: label });
    const menu = page.getByRole("menu");
    const openMenu = async () => {
      await toggle.click();
      // 等展開的縮放動畫結束
      await menu.evaluate((element) =>
        Promise.all(element.getAnimations().map(({ finished }) => finished)),
      );
    };
    for (const control of [banner.getByRole("link", { name: language }), toggle]) {
      expect((await control.boundingBox())!.height, path).toBeGreaterThanOrEqual(44);
    }
    // 頁首仍是一列
    expect((await banner.boundingBox())!.height, path).toBeLessThan(80);

    await openMenu();
    const options = menu.getByRole("menuitemradio");
    await expect(options).toHaveCount(4);
    for (const option of await options.all()) {
      const text = await option.innerText();
      expect((await option.boundingBox())!.height, text).toBeGreaterThanOrEqual(44);
      await expect(option, text).toHaveCSS("font-size", "16px");
    }
    const overflow = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      return scrollWidth - clientWidth;
    });
    expect(overflow, path).toBeLessThanOrEqual(0);

    // 等同把瀏覽器的預設字級從 16px 調成 24px，選單仍在畫面內
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await page.addStyleTag({ content: "html { font-size: 24px }" });
    await openMenu();
    await expect(menu, path).toBeInViewport({ ratio: 1 });
  }

  // 亮色、暗色與夜視各有自己的圖示
  const icons = new Set<string>();
  for (const theme of ["light", "dark", "night"]) {
    await page.locator("html").evaluate((html, theme) => html.setAttribute("class", theme), theme);
    const icon = banner.locator("button[aria-haspopup=menu] svg:visible");
    await expect(icon, theme).toHaveCount(1);
    icons.add(await icon.innerHTML());
  }
  expect(icons.size).toBe(3);
});

test("night_mode_colors_browser_chrome", async ({ page }) => {
  const hydrationErrors = collectHydrationErrors(page);
  // 記錄每一次繪製前宣告的顏色
  await page.addInitScript(() => {
    const colors: (string | undefined)[] = [];
    Object.assign(window, { paintedColors: colors });
    const record = () => {
      colors.push(document.querySelector<HTMLMetaElement>("meta[name=theme-color]")?.content);
      requestAnimationFrame(record);
    };
    requestAnimationFrame(record);
  });
  const themeColor = page.locator("meta[name=theme-color]");

  await page.goto("/");
  await openThemeMenu(page);
  await expect(themeColor).toHaveCount(0);
  await page.getByRole("menuitemradio", { name: "夜視（紅光）" }).click();
  await expect(themeColor).toHaveCount(1);
  const { declared, painted, background } = await themeColor.evaluate((meta) => {
    const declared = meta.getAttribute("content")!;
    const sample = document.body.appendChild(document.createElement("span"));
    sample.style.color = declared;
    const painted = getComputedStyle(sample).color;
    sample.remove();
    return { declared, painted, background: getComputedStyle(document.body).backgroundColor };
  });
  expect(painted).toBe(background);

  await page.reload();
  // 能開啟選單代表 hydration 已完成
  await openThemeMenu(page);
  const colors = await page.evaluate(
    () => (window as unknown as { paintedColors: string[] }).paintedColors,
  );
  expect([...new Set(colors)]).toEqual([declared]);
  await expect(themeColor).toHaveCount(1);

  await page.getByRole("menuitemradio", { name: "亮色" }).click();
  await expect(themeColor).toHaveCount(0);
  expect(hydrationErrors).toEqual([]);
});
