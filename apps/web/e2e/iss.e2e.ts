import { expect, test, type APIRequestContext } from "@playwright/test";

import { CITIES } from "../src/lib/cities";
import { NO_LAUNCHES_WEB_URL } from "./fixtures/servers";

// 軌道根數來自 fixtures/launch-server.ts，時間是今天；過境次數隨日期改變，可能一次都沒有

/** 不執行 JavaScript，直接取得伺服器輸出的 HTML */
async function getHtml(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  expect(response.status(), path).toBe(200);
  return response.text();
}

/** 去除標籤與 React 的註解節點，方便比對含有連結的完整句子 */
function getText(html: string) {
  return html.replace(/<script.*?<\/script>|<!--.*?-->|<[^>]+>/gs, "");
}

/** 以公開 API 取得同一座城市的過境，與頁面內容比對 */
async function getPasses(request: APIRequestContext, city: string) {
  const response = await request.get(`/api/v1/iss?city=${city}`);
  expect(response.status(), city).toBe(200);
  const { data } = (await response.json()) as {
    data: { passes: Record<"start" | "peak" | "end", { time: string }>[] };
  };
  return data.passes;
}

/**
 * 找一座 7 天內至少有兩次過境的城市。以假根數試算全年每一天，隨時都至少有兩座城市符合；
 * 第一次過境快結束的不選，避免測試途中「下一次」換成別次
 */
async function findCityWithPasses(request: APIRequestContext) {
  for (const city of CITIES) {
    const passes = await getPasses(request, city.id);
    if (passes.length > 1 && Date.parse(passes[0].end.time) - Date.now() > 5 * 60_000) {
      return { city, passes };
    }
  }
  throw new Error("沒有任何城市有兩次以上的過境");
}

test("iss_page_answers_next_pass", async ({ request, baseURL }) => {
  const html = await getHtml(request, "/iss?city=taipei");
  // 即將發生、正在進行、7 天內沒有。句型隨過境方式改變，由單元測試檢查，這裡只確認日期、時刻與接在後面的方向
  expect(getText(html)).toMatch(
    /下一次在台北看得到國際太空站，是[^。]*\d{1,2}月\d{1,2}日[^。]*\d{2}:\d{2}[^。]*。[^。]*[東西南北]方|國際太空站正在飛過台北的天空[^。]*。[^。]*\d{2}:\d{2}[^。]*[東西南北]方|未來 7 天在台北看不到國際太空站。/,
  );
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/iss"/>`);
  expect(html).toContain('"@type":"BreadcrumbList"');
  expect(html).toMatch(
    /<a href="https:\/\/wheretheiss\.at\/w\/developer"[^>]*>Where the ISS at\?<\/a>/,
  );

  const english = getText(await getHtml(request, "/en/iss?city=new-york"));
  expect(english).toMatch(
    /The next time you can see the International Space Station from New York is [^.]*[A-Z][a-z]+ \d{1,2}[^.]*\d{2}:\d{2}[^.]*\.[^.]*(?:north|south|east|west)|The International Space Station is crossing the sky over New York right now[^.]*\.[^.]*\d{2}:\d{2}[^.]*(?:north|south|east|west)|The International Space Station cannot be seen from New York in the next 7 days\./,
  );
});

test("iss_passes_follow_selected_city", async ({ page, request }) => {
  const rows = page.getByRole("table", { name: "未來 7 天的過境" }).locator("tbody tr");
  const heading = page.getByRole("heading", { level: 1 });

  async function expectPasses(city: string, timeZone: string) {
    const passes = await getPasses(request, city);
    await expect(rows).toHaveCount(passes.length);
    for (const [index, { start }] of passes.entries()) {
      const time = new Date(start.time).toLocaleTimeString("zh-TW", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      });
      await expect(rows.nth(index).getByRole("cell").first()).toContainText(time);
    }
    await expect(page.getByRole("img", { name: /星圖/ })).toHaveCount(passes.length > 0 ? 1 : 0);
  }

  await page.goto("/iss?city=taipei");
  await expect(heading).toContainText("台北");
  await expectPasses("taipei", "Asia/Taipei");

  // 時區與緯度都不同，過境也不同
  // 尚未 hydrate 時的選擇不會送出，因此重試到網址改變為止
  const select = page.getByRole("combobox", { name: "觀測城市" });
  await expect(async () => {
    await select.selectOption("taipei");
    await select.selectOption("tokyo");
    await expect(page).toHaveURL("/iss?city=tokyo", { timeout: 1000 });
  }).toPass();
  await expect(heading).toContainText("東京");
  await expectPasses("tokyo", "Asia/Tokyo");

  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("selecting_pass_updates_chart_and_url", async ({ page, request, baseURL }) => {
  const { city, passes } = await findCityWithPasses(request);
  const second = passes[1];
  const param = `${second.peak.time.slice(0, 16)}Z`;
  const peakTime = new Date(second.peak.time).toLocaleTimeString("zh-TW", {
    timeZone: city.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const chart = page.getByRole("img", { name: /星圖/ });
  const currentLink = page.locator("tbody a[aria-current=true]");
  const links = page.getByRole("table", { name: "未來 7 天的過境" }).getByRole("link");
  const nextAnswer = page.getByText(/^下一次在.*看得到國際太空站|^國際太空站正在飛過/);
  const selectedAnswer = page.getByText(/^這是你選的過境，不是下一次：/);

  // 手機上星圖在清單上方，選取後要看得到變化
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`/iss?city=${city.id}`);
  const answer = await nextAnswer.textContent();
  const chartName = (await chart.getAttribute("aria-label"))!;
  await expect(currentLink).toHaveCount(1);
  await expect(links.first()).toHaveAttribute("aria-current", "true");
  await expect(selectedAnswer).toHaveCount(0);

  await links.nth(1).click();
  await expect(selectedAnswer).toBeVisible();
  const url = new URL(page.url());
  expect(url.searchParams.get("pass")).toBe(param);
  expect(url.searchParams.get("city")).toBe(city.id);
  await expect(chart).not.toHaveAccessibleName(chartName);
  await expect(chart).toHaveAccessibleName(new RegExp(peakTime));
  await expect(chart).toBeInViewport({ ratio: 0.9 });
  await expect(page.getByRole("group", { name: "你選的過境" })).toBeFocused();
  await expect(currentLink).toHaveCount(1);
  await expect(links.nth(1)).toHaveAttribute("aria-current", "true");
  // 開頭仍然回答下一次
  await expect(nextAnswer).toHaveText(answer!);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  // 分享的網址不需要 JavaScript，正式網址不含選取的過境
  const html = await getHtml(request, `${url.pathname}${url.search}`);
  expect(getText(html)).toContain("這是你選的過境，不是下一次：");
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/iss"/>`);

  await page.getByRole("link", { name: "回到下一次過境" }).click();
  await expect(selectedAnswer).toHaveCount(0);
  await expect(chart).toHaveAccessibleName(chartName);
  expect(new URL(page.url()).searchParams.has("pass")).toBe(false);
  await expect(page.getByRole("group", { name: "下一次過境" })).toBeFocused();

  // 別座城市的過境不同，換城市時不保留選取
  await links.nth(1).click();
  await expect(selectedAnswer).toBeVisible();
  const other = CITIES.find(({ id }) => id !== city.id)!;
  await page.getByRole("combobox", { name: "觀測城市" }).selectOption(other.id);
  await expect(page).toHaveURL(`/iss?city=${other.id}`);
  await expect(selectedAnswer).toHaveCount(0);
});

test("iss_page_explains_missing_orbit", async ({ request }) => {
  const html = await getHtml(request, `${NO_LAUNCHES_WEB_URL}/iss`);

  expect(getText(html)).toContain("現在暫時無法預報太空站過境");
  expect(html).toContain('href="https://www.nasa.gov/spot-the-station/"');
  // 不能讓人誤會成沒有過境
  expect(getText(html)).not.toMatch(/看不到國際太空站。|下一次在/);
  expect(html).not.toContain("<table");
});

/** 以公開 API 取得太空站目前的位置，與頁面內容比對 */
async function getCurrentPosition(request: APIRequestContext) {
  const response = await request.get("/api/v1/iss?city=taipei");
  const { data } = (await response.json()) as {
    data: {
      currentPosition: {
        asOf: string;
        latitude: number;
        longitude: number;
        altitudeKm: number;
        speedKmh: number;
        isSunlit: boolean;
        region: string;
      };
    };
  };
  return data.currentPosition;
}

test("iss_page_says_where_it_is", async ({ request }) => {
  const text = getText(await getHtml(request, "/iss?city=taipei"));
  const position = await getCurrentPosition(request);

  // 地區名稱沒有查到時會是空字串或代碼
  expect(text).toMatch(
    /台北時間 \d{2}:\d{2}，國際太空站在[^。，a-z]+上空，高度約 4\d\d 公里，時速約 27,\d00 公里。/,
  );
  // 兩次請求相隔數秒，太空站每秒移動不到 0.1 度
  const [, hemisphere, latitude] = text.match(/([南北])緯 ([\d.]+)°/)!;
  const signedLatitude = Number(latitude) * (hemisphere === "北" ? 1 : -1);
  expect(Math.abs(signedLatitude - position.latitude)).toBeLessThan(3);

  expect(Math.abs(Date.parse(position.asOf) - Date.now())).toBeLessThan(60_000);
  expect(position.altitudeKm).toBeGreaterThan(400);
  expect(position.altitudeKm).toBeLessThan(450);
  expect(position.speedKmh).toBeGreaterThan(27_000);
  expect(position.speedKmh).toBeLessThan(28_000);
  expect(typeof position.isSunlit).toBe("boolean");
  expect(position.region).toMatch(/^[^a-z]+$/);

  const english = getText(await getHtml(request, "/en/iss?city=new-york"));
  expect(english).toMatch(
    /Right now over: [A-Z][^.:]+\. At \d{2}:\d{2} New York time, the International Space Station is about 4\d\d km \(2\d\d miles\) above Earth, travelling at about 27,\d00 km\/h/,
  );
});

test("live_map_is_hidden_without_orbit", async ({ request }) => {
  // 正常時有這個區塊，才能確認下面不是因為名稱改變而找不到
  expect(await getHtml(request, "/iss")).toContain('id="now"');

  const html = await getHtml(request, `${NO_LAUNCHES_WEB_URL}/iss`);
  expect(html).not.toContain('id="now"');
  expect(html).not.toContain('href="#now"');
  expect(getText(html)).not.toMatch(/太空站現在在哪裡|上空，高度/);
});

test("map_has_legend_and_text", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/iss?city=tokyo");

  await page.getByRole("link", { name: "看太空站現在飛到哪裡" }).click();
  const section = page.getByRole("region", { name: "太空站現在在哪裡" });
  await expect(section).toBeInViewport();
  // 錨點連結不能讓觀測城市變回預設值
  await expect(page).toHaveURL("/iss?city=tokyo#now");

  const map = section.getByRole("img", { name: /世界地圖.*東京/ });
  await expect(map).toBeVisible();
  // 過去與未來的線型不同
  await expect(map.getByTestId("past-track")).toHaveAttribute("stroke-dasharray", /\d/);
  await expect(map.getByTestId("next-track")).not.toHaveAttribute("stroke-dasharray");
  // 手機上標記仍看得清楚
  const marker = (await map.getByTestId("iss-marker").boundingBox())!;
  expect(marker.width).toBeGreaterThanOrEqual(12);

  await expect(section.getByRole("list", { name: "圖例" }).getByRole("listitem")).toHaveText([
    "國際太空站",
    "東京",
    "過去一圈",
    "未來一圈",
    "夜晚",
  ]);
  await expect(section.getByRole("term")).toHaveText([
    "所在地區",
    "經緯度",
    "高度",
    "速度",
    "與東京的直線距離",
    "陽光",
  ]);
  await expect(section.getByRole("definition").nth(1)).toHaveText(
    /^[南北]緯 \d+\.\d° [東西]經 \d+\.\d°$/,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
