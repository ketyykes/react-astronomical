import { expect, test } from "@playwright/test";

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

test("伺服器依網址渲染對應語系", async ({ request }) => {
  const zhTW = await (await request.get("/")).text();
  expect(zhTW).toContain('<html lang="zh-TW"');
  expect(zhTW).toContain("今晚看得到的行星");

  const en = await (await request.get("/en")).text();
  expect(en).toContain('<html lang="en"');
  expect(en).toContain("Planets visible tonight");
});

test("切換語言時保留目前頁面，且沒有 hydration 錯誤", async ({ page }) => {
  // 只收集 hydration 錯誤；整頁重新載入會中斷進行中的請求，那些錯誤與此測試無關
  const hydrationErrors: string[] = [];
  const collect = (text: string) => {
    if (/hydrat|did not match/i.test(text)) hydrationErrors.push(text);
  };
  page.on("console", (message) => collect(message.text()));
  page.on("pageerror", (error) => collect(error.message));

  await page.goto("/login?from=test");
  await expect(page.getByRole("heading", { name: "建立帳號" })).toBeVisible();

  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL("/en/login?from=test");
  await expect(page.getByRole("heading", { name: "Create Account" })).toBeVisible();

  await page.getByRole("link", { name: "中文" }).click();
  await expect(page).toHaveURL("/login?from=test");
  await expect(page.getByRole("heading", { name: "建立帳號" })).toBeVisible();

  expect(hydrationErrors).toEqual([]);
});

test("英文頁面的導向維持英文", async ({ page }) => {
  await page.goto("/en/dashboard");

  // 未登入會被導向登入頁
  await expect(page).toHaveURL("/en/login");
  await expect(page.getByRole("heading", { name: "Create Account" })).toBeVisible();
});

test("不支援的語系與不存在的頁面回傳 404", async ({ request }) => {
  for (const path of ["/fr", "/fr/login", "/zh-TW/login", "/not/a/page"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
    expect(await response.text(), path).toContain("找不到您要的頁面。");
  }

  const en = await request.get("/en/not/a/page");
  expect(en.status()).toBe(404);
  expect(await en.text()).toContain("The requested page could not be found.");
});

test("pages_show_no_raw_translation_markup", async ({ request }) => {
  test.setTimeout(60_000);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, url]) => new URL(url).pathname,
  );
  // 專頁數量多且版型相同，每種只取前幾頁
  const counts = new Map<string, number>();
  const samples = paths.filter((path) => {
    const parent = path.slice(0, path.lastIndexOf("/"));
    counts.set(parent, (counts.get(parent) ?? 0) + 1);
    return ["", "/en"].includes(parent) || counts.get(parent)! <= 3;
  });
  expect(samples.length).toBeGreaterThan(30);

  for (const path of samples) {
    const html = await (await request.get(path)).text();
    // 小工具頁的程式碼範例本來就有 iframe 標籤
    const text = html.replace(/<script\b.*?<\/script>/gs, "").replaceAll("&lt;/iframe&gt;", "");
    // 語系檔的標籤沒有對應的元件時，會原樣顯示成 <標籤>；漏掉的鍵則顯示鍵名
    expect(text.match(/&lt;\/?[A-Za-z]+&gt;|faq\.\w+\.\w+/g), path).toBeNull();
  }
});
