import { expect, type Page, test } from "@playwright/test";

import texts from "../src/locales/zh-TW";

function getKeys(value: object, prefix = ""): string[] {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === "string" ? [prefix + key] : getKeys(child, `${prefix}${key}.`),
  );
}

/** 從網頁開始載入就持續檢查畫面，記下短暫出現過的鍵名，例如 `title.live` */
async function watchRawKeys(page: Page) {
  const seen = new Set<string>();
  await page.exposeFunction("reportRawKey", (key: string) => seen.add(key));
  await page.addInitScript(
    (keys) => {
      const known = new Set(keys);
      new MutationObserver(() => {
        const words = document.body?.innerText.split(/[\s：，。（）]+/) ?? [];
        for (const word of words) {
          if (known.has(word.replace(/^[a-z-]+:/, ""))) {
            (window as unknown as { reportRawKey: (key: string) => void }).reportRawKey(word);
          }
        }
      }).observe(document, { childList: true, subtree: true, characterData: true });
    },
    Object.values(texts).flatMap((item) => getKeys(item).filter((key) => key.includes("."))),
  );
  return seen;
}

test("pages_download_only_their_texts", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  // 開發伺服器不打包，請求的網址就是語系檔
  const downloaded = new Set<string>();
  page.on("request", (request) => {
    const [, name] = /\/src\/locales\/(?:zh-TW|en)\/([\w-]+)\.ts/.exec(request.url()) ?? [];
    if (name) downloaded.add(name);
  });
  const others = ["index", "aurora", "black-hole", "developers", "iss", "mars", "moon"];
  const getOthers = () => others.filter((name) => downloaded.has(name));
  const rawKeys = await watchRawKeys(page);

  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1 })).toContainText("台北");
  expect([...downloaded]).toEqual(expect.arrayContaining(["common", "home"]));
  expect(downloaded).not.toContain("planets");
  expect(getOthers()).toEqual([]);

  // 新頁面的文字還沒下載完時，留在原本的頁面
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/src/locales/zh-TW/planets.ts*", async (route) => {
    await held;
    await route.continue();
  });
  const request = page.waitForRequest("**/src/locales/zh-TW/planets.ts*");
  const nav = page.getByRole("navigation", { name: texts.common.nav.allPages });
  await nav.getByRole("link", { name: texts.common.nav.pages.planets.name, exact: true }).click();
  await request;
  await expect(page.getByRole("heading", { name: texts.home.planets.title })).toBeVisible();
  release();

  await expect(page).toHaveTitle(texts.planets.meta.title);
  await expect(page.getByRole("heading", { name: texts.planets.faq.title })).toBeVisible();
  expect(getOthers()).toEqual([]);

  // 回到先前的頁面，文字仍在
  await nav.getByRole("link", { name: texts.common.nav.pages.home.name }).click();
  await expect(page.getByRole("heading", { name: texts.home.planets.title })).toBeVisible();

  expect([...rawKeys]).toEqual([]);
  expect(errors).toEqual([]);
});
