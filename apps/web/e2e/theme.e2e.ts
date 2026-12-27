import { expect, test, type Page } from "@playwright/test";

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

test("theme_follows_system_by_default", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");

  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
});

test("theme_choice_survives_reload", async ({ page }) => {
  const hydrationErrors: string[] = [];
  const collect = (text: string) => {
    if (/hydrat|did not match/i.test(text)) hydrationErrors.push(text);
  };
  page.on("console", (message) => collect(message.text()));
  page.on("pageerror", (error) => collect(error.message));

  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");

  // hydration 完成前的點擊不會開啟選單，因此重試
  const light = page.getByRole("menuitemradio", { name: "亮色" });
  await expect(async () => {
    await page.getByRole("button", { name: "切換主題" }).click({ timeout: 1000 });
    await expect(light).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await light.click();
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);

  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\blight\b/);
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);

  // 重新載入後能開啟選單，代表 hydration 已完成
  await expect(async () => {
    await page.getByRole("button", { name: "切換主題" }).click({ timeout: 1000 });
    await expect(light).toBeChecked({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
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
