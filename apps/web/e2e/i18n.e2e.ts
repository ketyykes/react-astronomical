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
    expect(await response.text(), path).toContain("找不到你要的頁面。");
  }

  const en = await request.get("/en/not/a/page");
  expect(en.status()).toBe(404);
  expect(await en.text()).toContain("The requested page could not be found.");
});

test("error_page_has_one_title", async ({ page }) => {
  await page.goto("/not/a/page");
  await expect(page).toHaveTitle("找不到頁面｜觀天");
  await expect(page.locator("head title")).toHaveCount(1);
  await expect(page.getByRole("link", { name: "重新整理" })).toHaveCount(0);

  await page.goto("/en/not/a/page");
  await expect(page).toHaveTitle("Page not found | Skywell");
});

test("busy_error_page_offers_reload", async ({ page }) => {
  let isBusy = true;
  await page.route("**/*.data*", (route) =>
    isBusy
      ? route.fulfill({ status: 503, contentType: "text/html", body: "Service Unavailable" })
      : route.fallback(),
  );
  const main = page.getByRole("main");

  for (const { path, link, heading, text, title, reload } of [
    {
      path: "/moon?city=tokyo",
      link: "流星雨",
      heading: "流星雨",
      text: "網站暫時忙不過來，請等幾秒再試一次。",
      title: "發生錯誤｜觀天",
      reload: "重新整理",
    },
    {
      path: "/en/moon?city=tokyo",
      link: "Meteor showers",
      heading: "Meteor showers",
      text: "The site is busy right now. Please wait a few seconds and try again.",
      title: "Something went wrong | Skywell",
      reload: "Reload",
    },
  ]) {
    isBusy = true;
    await page.goto(path);
    // hydrate 之前的點選會整頁載入，不會經過 .data
    await expect(async () => {
      if (!page.url().includes("/moon")) await page.goto(path);
      await page.waitForLoadState("networkidle");
      await page.getByRole("banner").getByRole("link", { name: link }).first().click();
      await expect(main).toContainText(text, { timeout: 2000 });
    }).toPass();
    await expect(main).not.toContainText("Service Unavailable");
    await expect(page).toHaveTitle(title);
    await expect(page.locator("head title")).toHaveCount(1);
    await expect(main.getByRole("link").first()).toHaveText(reload);

    isBusy = false;
    await main.getByRole("link", { name: reload }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page).toHaveURL(/\/meteor-showers\?city=tokyo$/);
  }
});

test("language_switch_keeps_anchor", async ({ page }) => {
  await page.goto("/history#apollo-11-landing");
  // hydrate 之前點選只會少了錨點，因此重試
  await expect(async () => {
    if (page.url().includes("/en/")) await page.goto("/history#apollo-11-landing");
    await page.waitForLoadState("networkidle");
    await page.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL("/en/history#apollo-11-landing", { timeout: 2000 });
  }).toPass();
  await expect(page.locator("#apollo-11-landing")).toBeInViewport();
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

test("busy_server_is_retried_when_changing_pages", async ({ page }) => {
  let count = 0;
  await page.route("**/meteor-showers.data*", (route) => {
    count += 1;
    return count === 1 ? route.fulfill({ status: 503, body: "busy" }) : route.continue();
  });
  await page.goto("/", { waitUntil: "networkidle" });

  await page.getByRole("navigation").getByRole("link", { name: "流星雨" }).first().click();
  await expect(page).toHaveURL("/meteor-showers");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("流星雨");
  // 第一次失敗後自動再試，沒有經過錯誤頁
  expect(count).toBe(2);
});
