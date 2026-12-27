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

test("message_round_trip_is_twice_one_way", async ({ page }) => {
  await page.goto("/probes");
  const steps = page
    .getByRole("region", { name: "現在說聲嗨，什麼時候會收到回覆？" })
    .getByRole("listitem");
  await expect(steps).toHaveCount(3);

  async function readMinutes(index: number) {
    const [, hours, minutes] = (await steps.nth(index).textContent())!.match(
      /^(\d+) 小時 (\d+) 分後/,
    )!;
    return Number(hours) * 60 + Number(minutes);
  }

  const arrive = await readMinutes(1);
  const reply = await readMinutes(2);
  expect(arrive).toBeGreaterThan(0);
  // 顯示到分鐘，容許進位造成的 1 分鐘差
  expect(Math.abs(reply - arrive * 2)).toBeLessThanOrEqual(1);
});

test("probe_faq_has_answers_and_sources", async ({ request }) => {
  const response = await request.get("/probes");
  const html = await response.text();

  for (const [question, answer] of [
    ["航海家一號離開太陽系了嗎？", /^航海家一號還沒有離開太陽系，[^。]*星際空間。/],
    ["為什麼還能跟這麼遠的探測器通訊？", /^還能跟這麼遠的探測器通訊，靠的是[^。]*深空網路[^。]*。/],
    ["航海家一號會飛到哪裡？", /^航海家一號正往蛇夫座的方向飛，[^。]*。/],
  ] as const) {
    // 答案是緊接在問題後的段落
    const paragraph = html.match(
      new RegExp(`<h3[^>]*>${question}</h3><p[^>]*>(.*?)</p>`, "s"),
    )?.[1];
    expect(paragraph, question).toBeDefined();
    expect(paragraph!.replace(/<!--.*?-->|<[^>]+>/gs, ""), question).toMatch(answer);
    expect(paragraph, question).toMatch(/<a href="https:\/\/(www|science)\.nasa\.gov\//);
  }
});
