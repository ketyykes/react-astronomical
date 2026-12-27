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
    expect(html).toMatch(/<meta name="description" content="2027年8月2日日全食[^"]*6 分 27 秒/);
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
    expect(text).toMatch(/2027年8月2日 09:03[^。]*10:00[^。]*42%[^。]*10:59[^。]*。/);

    await page.goto(`${SOLAR}?city=london`);
    const rows = page.getByRole("table", { name: "各階段時刻" }).getByRole("row");
    await expect(rows).toHaveText([/階段/, /^初虧.*09:03/, /^食甚.*10:00.*40°/, /^復圓.*10:59/]);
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
      ["食既", "00:15"],
      ["食甚", "00:51"],
      ["生光", "01:28"],
      ["復圓", "02:36"],
    ]) {
      await expect(rows.filter({ hasText: contact })).toContainText(time);
    }
    // 食甚在台北已是隔天，內文要說明與標題不同
    await expect(page.getByText(/在台北已經是 ?2029年1月1日/)).toBeVisible();
  });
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
