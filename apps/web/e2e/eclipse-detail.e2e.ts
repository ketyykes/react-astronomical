import { expect, test } from "@playwright/test";

const SOLAR = "/eclipses/total-solar-eclipse-2027-08-02";
const LUNAR = "/eclipses/total-lunar-eclipse-2028-12-31";

/** 去除標籤與 React 的註解節點，方便比對含有連結的完整句子 */
function getText(html: string) {
  return html.replace(/<script.*?<\/script>|<!--.*?-->|<[^>]+>/gs, "");
}

test.describe("專頁網址", () => {
  test("eclipse_page_opens_by_slug", async ({ request, baseURL }) => {
    const response = await request.get(`${SOLAR}?city=london`);
    const html = await response.text();

    expect(response.status()).toBe(200);
    expect(html).toMatch(/<h1[^>]*>2027年8月2日(<wbr\/>)?日全食<\/h1>/);
    expect(html).toMatch(/<title>2027年8月2日日全食：[^<]+<\/title>/);
    expect(html).toMatch(/<meta name="description" content="2027年8月2日日全食[^"]*6 分 23 秒/);
    // 正式網址不含城市
    expect(html).toContain(`<link rel="canonical" href="${baseURL}${SOLAR}"/>`);

    const [, jsonLd] = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s) ?? [];
    const breadcrumbs = JSON.parse(jsonLd);
    expect(breadcrumbs["@type"]).toBe("BreadcrumbList");
    expect(breadcrumbs.itemListElement.at(-1)).toMatchObject({
      position: 3,
      name: "2027年8月2日日全食",
      item: `${baseURL}${SOLAR}`,
    });

    const english = await (await request.get(`/en${SOLAR}`)).text();
    expect(english).toMatch(/<h1[^>]*>August 2, 2027 (<wbr\/>)?total solar eclipse<\/h1>/);
  });

  test("unknown_eclipse_slug_returns_404", async ({ request }) => {
    for (const path of [
      "/eclipses/total-solar-eclipse-2027-08-03",
      "/en/eclipses/total-solar-eclipse-2027-08-03",
    ]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });

  test("eclipse_page_links_keep_city", async ({ page }) => {
    await page.goto(`${SOLAR}?city=london`);

    await page.getByRole("link", { name: /^下一次/ }).click();
    await expect(page).toHaveURL("/eclipses/penumbral-lunar-eclipse-2027-08-17?city=london");
    // 網址比畫面先更新，等新頁面顯示後再點，否則會點到舊頁面的「上一次」
    await expect(page.getByRole("heading", { name: "2027年8月17日半影月食" })).toBeVisible();
    await page.getByRole("link", { name: /^上一次/ }).click();
    await expect(page).toHaveURL(`${SOLAR}?city=london`);

    const breadcrumbs = page.getByRole("navigation", { name: "麵包屑" });
    await breadcrumbs.getByRole("link", { name: "日食與月食" }).click();
    await expect(page).toHaveURL("/eclipses?city=london");
  });
});

test.describe("所選城市的可見情形", () => {
  test("eclipse_page_shows_local_times_for_visible_city", async ({ page, request }) => {
    const text = getText(await (await request.get(`${SOLAR}?city=london`)).text());
    expect(text).toMatch(/倫敦看得到這次日食[^。]*日偏食。/);
    expect(text).toMatch(/2027年8月2日 09:04[^。]*10:00[^。]*42%[^。]*10:59[^。]*。/);

    await page.goto(`${SOLAR}?city=london`);
    const rows = page.getByRole("table", { name: "各階段時刻" }).getByRole("row");
    await expect(rows).toHaveText([/階段/, /^初虧.*09:04/, /^食甚.*10:00.*40°/, /^復圓.*10:59/]);
  });

  test("hidden_taiwan_cities_share_one_row", async ({ page }) => {
    await page.goto(SOLAR);
    const table = page.getByRole("table", { name: "各城市看得到嗎" });
    await expect(table.getByRole("row", { name: "台灣各地" })).toContainText("看不到");
    await expect(table.getByRole("link", { name: "高雄" })).toHaveCount(0);
    await expect(table.getByRole("link", { name: "倫敦" })).toBeVisible();
  });

  test("eclipse_page_explains_when_not_visible", async ({ page, request }) => {
    const html = await (await request.get(SOLAR)).text();
    expect(getText(html)).toContain("台北看不到這次日全食。");

    await page.goto(SOLAR);
    const answer = page.getByRole("paragraph").filter({ hasText: "台北看不到這次日全食。" });
    await answer.getByRole("link", { name: "倫敦" }).click();
    await expect(page).toHaveURL(`${SOLAR}?city=london`);
    await expect(page.getByText(/倫敦看得到這次日食/)).toBeVisible();
  });

  test("lunar_answer_uses_visible_obscuration", async ({ request }) => {
    const getAnswer = async (path: string) => getText(await (await request.get(path)).text());

    // 食得最深時月亮在地平線下，寫出看得到時的比例而不是全球的 93%
    const partial = "/eclipses/partial-lunar-eclipse-2039-06-06?city=london";
    expect(await getAnswer(partial)).toContain(
      "但食得最深時月亮在地平線下，看得到時月面最多約 11% 進入地球本影，",
    );
    expect(await getAnswer(`/en${partial}`)).toMatch(
      /below the horizon at the deepest point, so you see at most about 11% of it inside Earth[^ ]*s umbra/,
    );

    const total = "/eclipses/total-lunar-eclipse-2050-05-06?city=taipei";
    expect(await getAnswer(total)).toMatch(/只看得到偏食，月面最多約 (29|30|31)% 進入地球本影，/);
    expect(await getAnswer(`/en${total}`)).toMatch(
      /you only see the partial phase, with at most about (29|30|31)% of the Moon/,
    );

    // 半影月食沒有進入本影，不寫比例
    const penumbral = await getAnswer("/eclipses/penumbral-lunar-eclipse-2027-02-20");
    expect(penumbral).toMatch(/但食得最深時月亮在地平線下，[^。%]*。/);
  });

  test("penumbral_answer_lists_cities_when_not_visible", async ({ request }) => {
    const path = "/eclipses/penumbral-lunar-eclipse-2027-08-17";
    expect(getText(await (await request.get(path)).text())).toMatch(
      /台北看不到這次半影月食。看得到的城市有[^。]*雪梨[^。]*。不過半影月食[^。]*很難察覺。/,
    );
    expect(getText(await (await request.get(`/en${path}`)).text())).toMatch(
      /not visible from Taipei\. You can see it from [^.]*Sydney[^.]*\. Even where the Moon is up/,
    );
  });

  test("lunar_eclipse_lists_all_contacts", async ({ page }) => {
    await page.goto(LUNAR);
    const table = page.getByRole("table", { name: "各階段時刻" });

    await expect(table.getByRole("rowheader")).toHaveText([
      "半影食始",
      "初虧",
      "食既",
      "食甚",
      "生光",
      "復圓",
      "半影食終",
    ]);
    const rows = table.getByRole("row");
    for (const [contact, time] of [
      ["初虧", "23:07"],
      ["食既", "00:16"],
      ["食甚", "00:52"],
      ["生光", "01:28"],
      ["復圓", "02:37"],
    ]) {
      await expect(rows.filter({ hasText: contact })).toContainText(time);
    }
    // 食甚在台北已是隔天，內文要說明與標題不同
    await expect(page.getByText(/在台北已經是 ?2029年1月1日/)).toBeVisible();
  });
});

test("eclipse_facts_mark_durations_as_approximate", async ({ page }) => {
  await page.goto(SOLAR);
  await expect(page.getByRole("definition").filter({ hasText: "6 分 23 秒" })).toHaveText(
    "約 6 分 23 秒",
  );

  await page.goto(LUNAR);
  const facts = page.getByRole("region", { name: "這次月全食的數字" });
  await expect(facts.getByRole("definition")).toHaveText([
    /^約 \d+ 分鐘$/,
    /^約 3 小時/,
    /^約 5 小時/,
  ]);

  await page.goto(`/en${SOLAR}`);
  await expect(page.getByRole("definition").filter({ hasText: "23 s" })).toHaveText(
    "about 6 min 23 s",
  );
});

test.describe("觀測安全提醒", () => {
  test("solar_eclipse_page_warns_about_eye_safety", async ({ request }) => {
    // 日偏食、日環食與看不到的城市也要有
    for (const path of [
      SOLAR,
      `${SOLAR}?city=london`,
      "/eclipses/annular-solar-eclipse-2030-06-01",
      "/eclipses/partial-solar-eclipse-2029-06-12",
    ]) {
      const html = await (await request.get(path)).text();
      const text = getText(html);
      expect(text, path).toContain("ISO 12312-2");
      expect(text, path).toContain("投影法");
      expect(text, path).toMatch(/只有[^。]*完全被遮住[^。]*可以直接看/);
      expect(html, path).toContain('href="https://science.nasa.gov/eclipses/safety/"');
    }
  });

  test("lunar_eclipse_page_says_naked_eye_is_safe", async ({ request }) => {
    const text = getText(await (await request.get(LUNAR)).text());

    expect(text).toMatch(/月食可以直接用肉眼觀看/);
    expect(text).not.toContain("ISO 12312-2");
  });
});

test.describe("食相模擬", () => {
  test("slider_updates_time_and_coverage", async ({ page }) => {
    await page.goto(`${SOLAR}?city=london`);
    const simulation = page.getByRole("region", { name: "看月亮怎麼遮住太陽" });
    const slider = simulation.getByRole("slider", { name: "時刻" });
    const moon = simulation.getByTestId("moon");
    await expect(slider).toHaveAttribute("aria-valuetext", "10:00，遮住 42%，仰角 40 度");
    await expect(simulation.getByRole("time")).toHaveText(/^10:00/);
    const peak = Number(await slider.inputValue());
    const peakX = await moon.getAttribute("cx");

    // hydrate 之前按下時，畫面稍後才會更新
    await expect(async () => {
      await slider.press("Home");
      await expect(slider).toHaveAttribute("aria-valuetext", /^08:59，遮住 0%/, { timeout: 500 });
    }).toPass();
    await expect(simulation.getByRole("time")).toHaveText(/^08:59/);
    await expect(simulation.getByText("0%", { exact: true })).toBeVisible();
    await expect(simulation.getByText("尚未開始")).toBeVisible();
    expect(await moon.getAttribute("cx")).not.toBe(peakX);

    // 方向鍵一次一格
    await slider.press("ArrowRight");
    await expect(slider).toHaveValue("1");

    await simulation.getByRole("button", { name: /^食甚/ }).click();
    await expect(slider).toHaveValue(String(peak));
    await expect(slider).toHaveAttribute("aria-valuetext", /^10:00，遮住 42%/);
  });

  test("slider_moved_before_hydration_keeps_value", async ({ page }) => {
    // 延後載入程式，讓滑桿在 hydrate 之前就先被移動
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route(/entry\.client/, async (route) => {
      await released;
      await route.continue();
    });
    await page.goto(`${SOLAR}?city=london`, { waitUntil: "commit" });
    const slider = page.getByRole("slider", { name: "時刻", exact: true });
    await slider.press("Home");
    await expect(slider).toHaveValue("0");
    release();

    await expect(slider).toHaveAttribute("aria-valuetext", /^08:59，遮住 0%/);
    await expect(slider).toHaveValue("0");
  });

  test("play_button_advances_and_stops", async ({ page }) => {
    await page.goto(`${SOLAR}?city=london`);
    const slider = page.getByRole("slider", { name: "時刻", exact: true });
    const play = page.getByRole("button", { name: "播放", exact: true });
    const pause = page.getByRole("button", { name: "暫停", exact: true });
    const last = Number(await slider.getAttribute("max"));

    // 從結尾附近開始，不必等完整的 12 秒
    await expect(async () => {
      await slider.press("End");
      await slider.press("ArrowLeft");
      await expect(slider).toHaveValue(String(last - 1), { timeout: 500 });
    }).toPass();
    for (let step = 0; step < 9; step++) {
      await slider.press("ArrowLeft");
    }
    await expect(slider).toHaveValue(String(last - 10));

    await play.click();
    await expect(pause).toBeVisible();
    await expect(play).toHaveCount(0);
    await expect(play).toBeVisible();
    await expect(slider).toHaveValue(String(last));

    // 在結尾按播放會從頭開始，並可中途暫停
    await play.click();
    await expect.poll(async () => Number(await slider.inputValue())).toBeLessThan(last / 2);
    await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(1);
    await pause.click();
    await expect(play).toBeVisible();
    const paused = await slider.inputValue();
    await page.waitForTimeout(300);
    await expect(slider).toHaveValue(paused);
  });

  test("simulation_starts_at_maximum_without_autoplay", async ({ page, request }) => {
    // 伺服器輸出的就是食甚畫面，沒有 JavaScript 也看得到
    const html = await (await request.get(SOLAR)).text();
    expect(html).toContain('aria-valuetext="18:07，遮住 100%，仰角 82 度"');
    expect(html).toContain('data-testid="corona"');
    expect(getText(html)).toContain(
      "台北看不到這次日食，這裡是食甚地點（北緯 25.5 度、東經 33.2 度）看到的樣子",
    );

    await page.goto(SOLAR);
    const slider = page.getByRole("slider", { name: "時刻", exact: true });
    const peak = await slider.inputValue();
    await page.waitForTimeout(1000);
    await expect(slider).toHaveValue(peak);
    await expect(slider).toHaveAttribute("aria-valuetext", /^18:07，遮住 100%/);
    await expect(page.getByRole("button", { name: "播放", exact: true })).toBeVisible();
  });

  test("corona_appears_only_during_totality", async ({ page }) => {
    await page.goto(SOLAR);
    const slider = page.getByRole("slider", { name: "時刻", exact: true });
    const corona = page.getByTestId("corona");
    await expect(corona).toBeVisible();
    const sky = page.locator("div:has(> svg[role=img])");
    const getSkyColor = () => sky.evaluate((node) => getComputedStyle(node).backgroundColor);
    const totalityColor = await getSkyColor();
    await expect(async () => {
      await slider.press("Home");
      await expect(corona).toHaveCount(0, { timeout: 500 });
    }).toPass();
    // 全食時天空變暗
    expect(await getSkyColor()).not.toBe(totalityColor);

    // 食既到生光之間才有，前後一格都沒有
    await page.getByRole("button", { name: /^食既/ }).click();
    await expect(corona).toBeVisible();
    await slider.press("ArrowLeft");
    await expect(corona).toHaveCount(0);

    // 環食與當地只看得到偏食時都沒有日冕
    for (const path of ["/eclipses/annular-solar-eclipse-2028-01-26", `${SOLAR}?city=london`]) {
      await page.goto(path);
      await expect(slider).toBeVisible();
      await expect(corona).toHaveCount(0);
    }
  });

  test("simulation_notes_mark_illustrative_details", async ({ request }) => {
    const getSimulationText = async (path: string) =>
      getText(await (await request.get(path)).text());

    // 日冕只在會出現全食的模擬中說明
    expect(await getSimulationText(SOLAR)).toMatch(/日冕的形狀是示意/);
    expect(await getSimulationText(`${SOLAR}?city=london`)).not.toContain("日冕");
    expect(await getSimulationText(LUNAR)).toMatch(/月面的斑紋是示意/);
  });
});
