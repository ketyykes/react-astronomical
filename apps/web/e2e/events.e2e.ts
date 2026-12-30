import { expect, test } from "@playwright/test";

test("home_lists_five_upcoming_events", async ({ page }) => {
  await page.goto("/?city=tokyo");
  const items = page.getByRole("region", { name: "接下來的天象" }).getByRole("listitem");

  await expect(items).toHaveCount(5);
  for (const item of await items.all()) {
    await expect(item).toContainText(/今晚|今天|明天|\d+ 天後/);
    await expect(item).toContainText(/\d+月\d+日/);
    // 專頁連結保留所選城市
    await expect(item.getByRole("link")).toHaveAttribute(
      "href",
      /^\/((moon|planets)\?date=\d{4}-\d{2}-\d{2}&|sky\?date=\d{4}-\d{2}-\d{2}&time=\d{2}%3A\d{2}&|(mars|meteor-showers\/[a-z-]+|eclipses\/[a-z0-9-]+)\?)city=tokyo$/,
    );
  }

  // 每項天象的種類隨日期而變，只確認第一項連得到專頁
  const link = items.first().getByRole("link");
  const href = (await link.getAttribute("href")) ?? "";
  await link.click();
  await expect(page.getByRole("region", { name: "接下來的天象" })).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page).toHaveURL(href);
});

test("home_links_to_calendar_subscription", async ({ page, request, baseURL }) => {
  const { host } = new URL(baseURL ?? "");

  await page.goto("/");
  await expect(page.getByRole("link", { name: "訂閱行事曆" })).toHaveAttribute(
    "href",
    `webcal://${host}/calendar.ics?city=taipei&lang=zh-TW`,
  );

  await page.goto("/en?city=tokyo");
  await expect(page.getByRole("link", { name: "Subscribe to calendar" })).toHaveAttribute(
    "href",
    `webcal://${host}/calendar.ics?city=tokyo&lang=en`,
  );
  const download = await page.getByRole("link", { name: "Download .ics" }).getAttribute("href");
  expect(download).toBe("/calendar.ics?city=tokyo&lang=en");

  const response = await request.get(download ?? "");
  expect(response.headers()["content-type"]).toContain("text/calendar");
  expect(await response.text()).toContain("BEGIN:VCALENDAR");
});
