import { expect, test } from "@playwright/test";

test("mars_page_answers_distance_and_delay", async ({ request, baseURL }) => {
  const response = await request.get("/mars");
  expect(response.status()).toBe(200);
  const html = await response.text();

  // 數值隨時間改變，因此只比對句型
  expect(html).toMatch(/此刻火星距離地球約 \d\.\d{2} 億公里，無線電訊號單程要 \d+ 分 \d+ 秒。/);
  expect(html).toMatch(/下一次火星衝是 \d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/mars"/>`);
});

test("launch_window_is_marked_as_estimate", async ({ page }) => {
  await page.goto("/mars");
  const section = page.getByRole("region", { name: "下一次適合出發去火星是什麼時候？" });

  await expect(
    section.getByText(/^下一次適合從地球出發去火星，大約在 \d{4}年\d{1,2}月/),
  ).toBeVisible();
  await expect(
    section.getByText(/霍曼轉移.*理想估計.*差幾週.*兩三個月.*兩顆行星軌道面的傾斜/),
  ).toBeVisible();
  // 只到年月，不寫出假精確的日期
  const rows = section
    .getByRole("table")
    .getByRole("row")
    .filter({ has: page.getByRole("cell") });
  await expect(rows).toHaveCount(4);
  for (const row of await rows.all()) {
    await expect(row).toHaveText(/^\d{4}年\d{1,2}月\d{4}年\d{1,2}月2\d{2} 天$/);
  }
});

test("mars_lists_next_five_oppositions", async ({ page }) => {
  await page.goto("/mars");
  const rows = page
    .getByRole("table", { name: "接下來五次火星衝" })
    .getByRole("row")
    .filter({ has: page.getByRole("cell") });
  await expect(rows).toHaveCount(5);

  const dates: string[] = [];
  for (const row of await rows.all()) {
    await expect(row.getByRole("rowheader")).toHaveText(/^\d{4}年\d{1,2}月\d{1,2}日$/);
    // 距離、亮度、視直徑
    await expect(row.getByRole("cell")).toHaveText([
      /^\d\.\d{2}$/,
      /^\u2212\d\.\d$/,
      /^\d{2}\.\d$/,
    ]);
    dates.push((await row.getByRole("time").getAttribute("datetime"))!);
  }
  // YYYY-MM-DD 可直接比較先後，也不可重複
  expect(dates).toEqual([...new Set(dates)].sort());
});

test("mars_faq_has_answers_and_sources", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();

  for (const [path, title] of [
    ["/mars", "常見問題"],
    ["/en/mars", "Common questions"],
  ]) {
    await page.goto(path);
    const questions = page.getByRole("region", { name: title }).getByRole("heading", { level: 3 });
    expect(await questions.count(), path).toBeGreaterThanOrEqual(4);
    for (const question of await questions.all()) {
      await expect(question).toHaveText(/[？?]$/);
      const answer = question.locator("xpath=following-sibling::p");
      await expect(answer).toHaveText(/.{40,}/);
      await expect(answer.locator('a[href^="https://"]').first()).toBeVisible();
    }
  }
  await context.close();
});

test("orbit_slider_updates_date_and_distance", async ({ page }) => {
  await page.goto("/mars");
  const section = page.getByRole("region", { name: "看地球怎麼追上火星" });
  const slider = section.getByRole("slider", { name: "日期" });
  const mars = section.getByRole("img").getByTestId("mars");
  const time = section.getByRole("time");

  await expect(slider).toHaveAttribute(
    "aria-valuetext",
    /^\d{4}年\d{1,2}月\d{1,2}日，距離 \d\.\d{2} 億公里$/,
  );
  const today = (await time.getAttribute("datetime"))!;
  const todayText = (await slider.getAttribute("aria-valuetext"))!;
  const marsX = (await mars.getAttribute("cx"))!;

  await slider.press("ArrowRight");
  const tomorrow = new Date(Date.parse(today) + 86_400_000).toISOString().slice(0, 10);
  await expect(time).toHaveAttribute("datetime", tomorrow);

  await slider.press("End");
  await expect(mars).not.toHaveAttribute("cx", marsX);
  const lastText = (await slider.getAttribute("aria-valuetext"))!;
  const [lastDate, lastDistance] = lastText.split("，距離 ");
  expect(lastDistance).not.toBe(todayText.split("，距離 ")[1]);
  await expect(time).toHaveText(lastDate);
  await expect(section.getByRole("definition").first()).toHaveText(lastDistance);
});

test("orbit_shortcuts_jump_to_key_dates", async ({ page }) => {
  await page.goto("/mars");
  const section = page.getByRole("region", { name: "看地球怎麼追上火星" });
  const time = section.getByRole("time");
  const today = (await time.textContent())!;
  const answer = await page.getByText(/^下一次火星衝是/).textContent();
  const opposition = answer!.match(/\d{4}年\d{1,2}月\d{1,2}日/)![0];
  const windows = await page.getByText(/^下一次適合從地球出發去火星/).textContent();
  const departure = windows!.match(/\d{4}年\d{1,2}月/)![0];

  // hydrate 之前的點擊不會有反應，因此重試到日期改變為止
  await expect(async () => {
    await section.getByRole("button", { name: "下一次火星衝" }).click();
    await expect(time).toHaveText(opposition, { timeout: 500 });
  }).toPass();
  // 衝的日期可能落在前往火星的飛行期間（例如 2029 年 3 月），因此不檢查轉移軌道
  await expect(section.getByText("就是這天")).toBeVisible();

  await section.getByRole("button", { name: "下一個發射窗口" }).click();
  await expect(time).toHaveText(new RegExp(`^${departure}\\d{1,2}日$`));
  await expect(section.getByTestId("transfer-orbit")).toHaveCount(1);
  await expect(section.getByRole("status")).toHaveText(/霍曼轉移.*約 2\d{2} 天後/);

  await section.getByRole("button", { name: "今天" }).click();
  await expect(time).toHaveText(today);
  await expect(section.getByRole("status")).toBeEmpty();
});

test("orbit_starts_with_same_numbers_as_answer", async ({ request }) => {
  for (const [path, pattern] of [
    ["/mars", /此刻火星距離地球約 (.+?)，無線電訊號單程要 (.+?)。/],
    ["/en/mars", /Mars is about (.+?) \(.+? a radio signal takes (.+?) to get there/],
  ] as const) {
    const html = await (await request.get(path)).text();
    const [, distance, lightTime] = html.match(pattern)!;

    expect(html, path).toContain(`>${distance}</dd>`);
    expect(html, path).toContain(`>${lightTime}</dd>`);
  }
});

test("orbit_shortcuts_fit_narrow_screens", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });

  for (const [path, name] of [
    ["/mars", "看地球怎麼追上火星"],
    ["/en/mars", "Watch Earth catch up with Mars"],
  ]) {
    await page.goto(path);
    const buttons = page.getByRole("region", { name }).getByRole("listitem").getByRole("button");
    await expect(buttons).toHaveCount(3);
    for (const button of await buttons.all()) {
      const overflow = await button.evaluate((node) => node.scrollWidth - node.clientWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  }
});

test("orbit_map_is_static_without_javascript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/mars");
  const section = page.getByRole("region", { name: "看地球怎麼追上火星" });

  await expect(section.getByRole("img")).toHaveAccessibleName(/相距 \d\.\d{2} 億公里/);
  await expect(section.getByRole("time")).toBeVisible();
  await expect(section.getByRole("slider")).toBeHidden();
  await expect(section.getByRole("button")).toHaveCount(0);
  await context.close();
});

test("mars_calculator_shows_results", async ({ page }) => {
  // 火星年齡取決於今天，固定瀏覽器的日期
  await page.clock.setFixedTime(new Date("2026-12-28T04:00:00Z"));
  await page.goto("/mars");
  const url = page.url();
  const section = page.getByRole("region", { name: "你在火星上" });

  // 中文輸入法打出的全形數字也能用
  await section.getByLabel("地球上的體重（公斤）").fill("６０");
  await expect(section.getByText("22.7 公斤", { exact: true })).toBeVisible();

  await section.getByLabel("生日").fill("1990-01-01");
  await expect(section.getByText("19.7 個火星年", { exact: true })).toBeVisible();
  await expect(section.getByText("下一個火星生日：2027年8月14日")).toBeVisible();
  await expect(
    section.getByText("在地球跳 50 公分，在火星約能跳 132 公分，約是地球的 2.6 倍。"),
  ).toBeVisible();
  await expect(section.getByRole("status")).toHaveText(/22\.7 公斤.*19\.7 個火星年/);
  expect(page.url()).toBe(url);
});

test.describe(() => {
  test.use({ timezoneId: "Asia/Taipei" });

  test("mars_calculator_rejects_invalid_input", async ({ page }) => {
    // 台灣清晨：UTC 仍是前一天
    await page.clock.setFixedTime(new Date("2026-12-27T23:00:00Z"));
    await page.goto("/mars");
    const section = page.getByRole("region", { name: "你在火星上" });
    const weight = section.getByLabel("地球上的體重（公斤）");
    const birthday = section.getByLabel("生日");

    for (const value of ["-5", "0", "501", "abc"]) {
      await weight.fill(value);
      await weight.blur();
      await expect(weight).toHaveAttribute("aria-invalid", "true");
      await expect(weight).toHaveAccessibleDescription("請輸入大於 0、不超過 500 的公斤數");
      await expect(section.getByText(/^-?[\d.]+ 公斤$/)).toHaveCount(0);
    }

    for (const value of ["1899-12-31", "2026-12-29"]) {
      await birthday.fill(value);
      await birthday.blur();
      await expect(birthday).toHaveAttribute("aria-invalid", "true");
      await expect(birthday).toHaveAccessibleDescription("請輸入 1900 年以後、不晚於今天的日期");
      await expect(section.getByText(/個火星年$/)).toHaveCount(0);
    }

    // 當地的今天不算未來
    await birthday.fill("2026-12-28");
    await expect(birthday).toHaveAttribute("aria-invalid", "false");
    await expect(section.getByText("0.0 個火星年", { exact: true })).toBeVisible();
    // 今天出生，下一個火星生日約在 687 天後
    await expect(section.getByText("下一個火星生日：2028年11月13日")).toBeVisible();
  });
});

test("mars_calculator_waits_until_typing_finishes", async ({ page }) => {
  await page.goto("/mars");
  const section = page.getByRole("region", { name: "你在火星上" });
  const birthday = section.getByLabel("生日");

  // 逐位輸入年份 1990 的途中
  await birthday.fill("0199-01-15");
  await expect(birthday).toHaveValue("0199-01-15");
  await expect(section.getByText(/個火星年$/)).toHaveCount(0);
  await expect(birthday).toHaveAttribute("aria-invalid", "false");

  await birthday.fill("1990-01-15");
  await expect(section.getByText(/個火星年$/)).toBeVisible();

  await birthday.fill("0199-01-15");
  await birthday.blur();
  await expect(birthday).toHaveAttribute("aria-invalid", "true");
});

test("mars_calculator_announces_without_doubled_punctuation", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-28T04:00:00Z"));

  for (const [path, title, weight, birthday, announcement] of [
    [
      "/mars",
      "你在火星上",
      "地球上的體重（公斤）",
      "生日",
      "請輸入大於 0、不超過 500 的公斤數；19.7 個火星年；下一個火星生日：2027年8月14日",
    ],
    [
      "/en/mars",
      "You on Mars",
      "Your weight on Earth (kg)",
      "Birthday",
      "Enter a weight above 0 and no more than 500 kg. 19.7 Martian years. Next Martian birthday: August 14, 2027",
    ],
  ]) {
    await page.goto(path);
    const section = page.getByRole("region", { name: title });
    await section.getByLabel(weight).fill("0");
    await section.getByLabel(birthday).fill("1990-01-01");
    await expect(section.getByRole("status")).toHaveText(announcement);
  }
});

test("mars_clock_ticks_silently", async ({ page }) => {
  await page.goto("/mars");
  const section = page.getByRole("region", { name: "火星時間" });
  const clock = section.getByTestId("mars-clock");

  await expect(clock).toHaveAttribute("aria-hidden", "true");
  await expect(clock).toHaveText(/^\d{2}:\d{2}:\d{2}$/);
  const spoken = section.getByText(/^載入頁面時，協調火星時是 \d{2}:\d{2}。$/);
  const spokenText = (await spoken.textContent())!;

  // hydrate 完成後欄位才會啟用
  await expect(page.getByLabel("生日")).toBeEnabled();
  const first = (await clock.textContent())!;
  await expect(clock).not.toHaveText(first, { timeout: 2000 });
  await expect(spoken).toHaveText(spokenText);
});

test("mars_page_answers_when_to_look", async ({ page }) => {
  await page.goto("/mars");
  const viewing = page.getByRole("region", { name: "什麼時候看火星？" });
  await expect(viewing).toContainText(/台北今晚.*(看得到火星，\d{2}:\d{2} 最高|看不到火星)/);
  // 尚未 hydrate 時的選擇不會送出，因此重試到網址改變為止
  const select = page.getByLabel("觀測城市");
  await expect(async () => {
    await select.selectOption("taipei");
    await select.selectOption("tokyo");
    await expect(page).toHaveURL("/mars?city=tokyo", { timeout: 1_000 });
  }).toPass();
  await expect(viewing).toContainText("東京今晚");
  await expect(viewing.getByRole("link", { name: "行星" })).toHaveAttribute(
    "href",
    "/planets?city=tokyo",
  );

  const missions = page.getByRole("region", { name: "現在誰在火星？" });
  for (const group of ["正在飛去的", "在地面工作的", "在軌道上的", "2026 年結束的"]) {
    await expect(missions.getByText(group, { exact: true })).toBeVisible();
  }
  for (const link of await missions.getByRole("link").all()) {
    await expect(link).toHaveAttribute("href", /^https:/);
  }
  await expect(page.getByRole("img", { name: /^整顆火星/ })).toBeVisible();
});
