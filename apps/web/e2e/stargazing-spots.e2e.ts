import { expect, test } from "@playwright/test";

test("spots_page_is_linked_and_indexed", async ({ page, request }) => {
  await page.goto("/meteor-showers");
  const link = page.getByRole("main").getByRole("link", { name: "今晚台灣哪個觀星地點的雲最少" });
  await link.click();
  await expect(page).toHaveURL(/\/stargazing\/taiwan$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("台灣觀星地點，今晚哪裡雲少？");
  await expect(page.getByTestId("spots-answer")).toContainText(/雲最少的是|雲都太多|沒有雲量預報/);
  await expect(page.getByTestId("spots").getByRole("listitem")).toHaveCount(16);
  await expect(page.getByTestId("spots").getByRole("link", { name: /官方公告$/ })).toHaveCount(16);

  // 認證名單與燈光規定只留官方連結
  const faq = page.getByRole("region", { name: "常見問題" });
  await expect(faq.getByRole("link", { name: "協會的官方網站" })).toHaveAttribute(
    "href",
    /^https:\/\/darksky\.org\//,
  );
  await expect(
    faq.getByRole("link", { name: "南投縣的合歡山暗空公園管理自治條例" }),
  ).toHaveAttribute("href", /^https:\/\/glrs\.nantou\.gov\.tw\//);

  // 其他頁面只有選台灣的城市時才連過來
  for (const path of ["/stargazing", "/milky-way", "/meteor-showers"]) {
    await page.goto(path);
    await expect(link).toHaveCount(1);
    await page.goto(`${path}?city=tokyo`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(link).toHaveCount(0);
  }

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/stargazing/taiwan</loc>");
  expect(sitemap).toContain("/en/stargazing/taiwan</loc>");
});

test("spots_page_fits_small_screens", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ["/stargazing/taiwan", "/en/stargazing/taiwan"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320);
  }
});
