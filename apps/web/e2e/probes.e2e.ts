import { expect, test } from "@playwright/test";

const PROBE_NAMES = ["航海家一號", "航海家二號", "先鋒十號", "先鋒十一號", "新視野號"];

test("probe_page_answers_farthest_object", async ({ request, baseURL }) => {
  const response = await request.get("/probes");
  expect(response.status()).toBe(200);
  const html = await response.text();

  // 距離隨時間改變，因此只比對句型
  expect(html).toMatch(
    /離地球最遠的人造物體是航海家一號，此刻距離地球約 \d+\.\d 億公里（\d+\.\d 天文單位），無線電訊號單程要 \d+ 小時 \d+ 分。/,
  );
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/probes"/>`);
});

test("probe_distance_ticks_without_announcements", async ({ page }) => {
  await page.goto("/probes");
  const section = page.getByRole("region", { name: "航海家一號離太陽多遠" });
  const live = section.locator("[aria-hidden=true]").getByText(/^\d{2},\d{3},\d{3},\d{3}$/);
  const spoken = section.getByText(/^約 \d+\.\d 億公里$/);

  async function readDistance() {
    return Number((await live.textContent())!.replaceAll(",", ""));
  }

  const before = await readDistance();
  const spokenBefore = await spoken.textContent();
  await expect.poll(readDistance, { timeout: 3000 }).toBeGreaterThan(before);
  // 給螢幕報讀器的文字維持載入時的內容，也沒有會主動播報的區域
  expect(await spoken.textContent()).toBe(spokenBefore);
  await expect(page.getByRole("main").locator("[aria-live]")).toHaveCount(0);
});

test("probe_map_has_text_equivalent", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/probes");

  await expect(page.getByRole("img", { name: /太陽.*五艘探測器/ })).toBeVisible();
  const table = page.getByRole("table", { name: /方向/ });
  for (const name of PROBE_NAMES) {
    // 名稱、與太陽的距離、方向
    await expect(table.getByRole("row", { name: new RegExp(`^${name} `) })).toHaveText(
      /\d+\.\d.*\d+°/,
    );
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
