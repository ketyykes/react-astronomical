import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

import { CITIES } from "../src/lib/cities";
import { NO_SOURCES_WEB_URL } from "./fixtures/servers";

// 軌道根數來自 fixtures/source-server.ts，時間是今天；過境次數隨日期改變，可能一次都沒有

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
async function getPasses(request: APIRequestContext, city: string, station = "iss") {
  const response = await request.get(`/api/v1/iss?city=${city}&station=${station}`);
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
async function findCityWithPasses(request: APIRequestContext, station = "iss") {
  for (const city of CITIES) {
    const passes = await getPasses(request, city.id, station);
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

test("hero_names_highest_pass_of_the_week", async ({ request }) => {
  let shown = 0;
  for (const path of ["/iss", "/iss/tiangong"]) {
    for (const city of CITIES) {
      const html = await getHtml(request, `${path}?city=${city.id}`);
      const altitude = /升得最高的一次是[^。]*仰角 (\d+) 度/.exec(getText(html))?.[1];
      const rows = (/<tbody.*?<\/tbody>/s.exec(html)?.[0] ?? "").split("</tr>").slice(0, -1);
      const best = rows.findIndex((row) => row.includes("最值得看"));
      if (best <= 0) {
        // 下一次就是最高的，或只有一次
        expect(altitude, `${path} ${city.id}`).toBeUndefined();
      } else if (altitude) {
        shown += 1;
        expect(getText(rows[best]), `${path} ${city.id}`).toContain(`${altitude}°`);
      }
    }
  }
  expect(shown).toBeGreaterThan(0);
});

test("pass_list_shows_cloud_forecast", async ({ page, request }) => {
  // 假來源的逐時預報從取得時的整點起涵蓋 60 小時
  const forecastEnd = Date.now() + 60 * 3_600_000;
  const rows = page.getByRole("table", { name: "未來 7 天的過境" }).locator("tbody tr");
  let checked = 0;
  for (const city of CITIES) {
    const passes = await getPasses(request, city.id);
    if (passes.length === 0 || checked >= 4) continue;
    checked += 1;
    await page.goto(`/iss?city=${city.id}`);
    await expect(rows).toHaveCount(passes.length);
    for (const [index, { peak }] of passes.entries()) {
      const remaining = forecastEnd - Date.parse(peak.time);
      // 預報結束的前後可能有也可能沒有，要看是幾分取得的
      if (Math.abs(remaining) < 1.5 * 3_600_000) continue;
      // 第二格是最高點
      await expect(rows.nth(index).getByRole("cell").nth(1)).toContainText(
        remaining > 0 ? /雲量 \d+%/ : "尚無預報",
      );
    }
    await expect(page.getByRole("link", { name: "MET Norway" })).toBeVisible();
  }
  expect(checked).toBeGreaterThan(0);
});

test("selecting_pass_updates_chart_and_url", async ({ page, request, baseURL }) => {
  const { city, passes } = await findCityWithPasses(request);
  const second = passes[1];
  const param = `${new Date(second.peak.time).toISOString().slice(0, 16)}Z`;
  const peakTime = new Date(second.peak.time).toLocaleTimeString("zh-TW", {
    timeZone: city.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const marker = page.getByTestId("iss-marker");
  const chart = page.getByRole("img", { name: /星圖/ });
  const currentLink = page.locator("tbody a[aria-current=true]");
  const links = page.getByRole("table", { name: "未來 7 天的過境" }).getByRole("link");
  const nextAnswer = page.getByText(/^下一次在.*看得到國際太空站|^國際太空站正在飛過/);
  const selectedAnswer = page.getByText(/^這是你選的過境，不是下一次：/);

  // 手機上星圖在清單上方，選取後要看得到變化
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`/iss?city=${city.id}`);
  // 標記開始移動代表已 hydrate；太早點連結會變成整頁載入
  await expect(marker).not.toHaveAttribute("transform", (await marker.getAttribute("transform"))!);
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
  const html = await getHtml(request, `${NO_SOURCES_WEB_URL}/iss`);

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
  // 沒有 JavaScript 時看得到的句子
  expect(text).toMatch(/台北時間 \d{2}:\d{2}，國際太空站正在[^。，a-z]+上空/);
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
    /Right now over: [A-Z][^.:]+\. At \d{2}:\d{2} New York time, the International Space Station is about 4\d\d km \(2\d\d miles\) above Earth, traveling at about 27,\d00 km\/h/,
  );
});

test("live_map_is_hidden_without_orbit", async ({ request }) => {
  // 正常時有這個區塊，才能確認下面不是因為名稱改變而找不到
  expect(await getHtml(request, "/iss")).toContain('id="now"');

  const html = await getHtml(request, `${NO_SOURCES_WEB_URL}/iss`);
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
    "白天",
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

/** 標記在世界地圖上的位置，單位是地圖的座標 */
async function getMarkerPosition(page: Page) {
  const transform = await page.getByTestId("iss-marker").getAttribute("transform");
  const [x, y] = transform!.match(/[\d.]+/g)!.map(Number);
  return { x, y };
}

/** 模擬切換到別的分頁再回來 */
async function setPageHidden(page: Page, isHidden: boolean) {
  await page.evaluate((hidden) => {
    Object.defineProperty(document, "hidden", { value: hidden, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  }, isHidden);
}

/** 計算重新取得資料的次數；shouldFail 為 true 時模擬斷網 */
async function watchReloads(page: Page) {
  const reloads = { count: 0, shouldFail: false };
  await page.route(/\/iss\.data/, async (route) => {
    reloads.count += 1;
    await (reloads.shouldFail ? route.abort("internetdisconnected") : route.continue());
  });
  return reloads;
}

/** 開啟頁面並等到標記開始移動，也就是完成 hydration */
async function openLiveMap(page: Page, path: string) {
  await page.clock.install();
  await page.goto(path);
  const marker = page.getByTestId("iss-marker");
  await expect(marker).not.toHaveAttribute("transform", (await marker.getAttribute("transform"))!);
}

test("iss_marker_moves_silently", async ({ page, request }) => {
  const staticText = getText(await getHtml(request, "/iss?city=tokyo&format=md"));
  // Markdown 版略過變動的內容，仍要有載入時的數值
  expect(staticText).toMatch(/東京時間 \d{2}:\d{2}，國際太空站在/);
  expect(staticText).toMatch(/經緯度\W+[南北]緯 \d+\.\d° [東西]經 \d+\.\d°/);

  await page.goto("/iss?city=tokyo");
  const section = page.getByRole("region", { name: "太空站現在在哪裡" });
  const marker = section.getByTestId("iss-marker");
  const live = section.getByTestId("iss-live-facts");
  const answer = section.getByTestId("iss-live-answer");
  const spokenBefore = await section.getByRole("definition").allTextContents();

  // 第一次移動代表已完成 hydration，之後才計時
  await expect(marker).not.toHaveAttribute("transform", (await marker.getAttribute("transform"))!);
  const liveBefore = (await live.textContent())!;
  await expect(marker).not.toHaveAttribute("transform", (await marker.getAttribute("transform"))!, {
    timeout: 2000,
  });
  await expect(live).not.toHaveText(liveBefore, { timeout: 4000 });

  // 變動的數字不給報讀器，載入時的文字維持不變，也沒有會主動播報的區域
  await expect(live).toHaveAttribute("aria-hidden", "true");
  await expect(answer).toHaveAttribute("aria-hidden", "true");
  expect(spokenBefore).toHaveLength(6);
  expect(await section.getByRole("definition").allTextContents()).toEqual(spokenBefore);
  await expect(section.locator("[aria-live], [role=status], [role=timer]")).toHaveCount(0);

  // 看不到頁面時不更新，回來時立刻更新
  await setPageHidden(page, true);
  const hiddenAt = (await marker.getAttribute("transform"))!;
  await page.waitForTimeout(2500);
  await expect(marker).toHaveAttribute("transform", hiddenAt);
  await setPageHidden(page, false);
  await expect(marker).not.toHaveAttribute("transform", hiddenAt, { timeout: 500 });
});

test("live_region_follows_station", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openLiveMap(page, "/iss?city=taipei");
  const region = page.getByTestId("iss-live-facts").locator("dd").first();
  const answer = page.getByTestId("iss-live-answer");
  const map = page.getByRole("img", { name: /世界地圖/ });
  const loaded = (await region.textContent())!;
  const loadedAnswer = (await answer.textContent())!;
  const mapTop = (await map.boundingBox())!.y;

  await expect(answer).toBeVisible();
  expect(loadedAnswer).toMatch(new RegExp(`^台北時間 \\d{2}:\\d{2}，國際太空站正在${loaded}上空$`));

  // 半圈後在地球另一側
  await page.clock.fastForward(46 * 60_000);
  await expect(region).not.toHaveText(loaded);
  await expect(region).toHaveText(/^[^a-z]+$/);
  const name = (await region.textContent())!;
  await expect(answer).toContainText(`國際太空站正在${name}上空`);
  // 時刻與地區一起更新
  expect((await answer.textContent())!.slice(0, 10)).not.toBe(loadedAnswer.slice(0, 10));

  // 地區名稱長短不一，地圖不可上下跳動
  for (let step = 0; step < 8; step += 1) {
    await page.clock.fastForward(4 * 60_000);
    expect((await map.boundingBox())!.y).toBe(mapTop);
  }
});

test.describe(() => {
  // 沒有 JavaScript 時，標記停在 HTML 產生的時刻，才能分辨 HTML 的新舊
  test.use({ javaScriptEnabled: false });

  test("back_navigation_shows_current_position", async ({ page, request }) => {
    // 左右邊緣相連
    const getDistance = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      const distance = Math.abs(a.x - b.x);
      return Math.hypot(Math.min(distance, 720 - distance), a.y - b.y);
    };

    await page.goto("/iss?city=taipei");
    const left = await getMarkerPosition(page);
    await page.goto("/mars");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("火星");
    await page.waitForTimeout(8000);

    await page.goBack();
    await expect(page).toHaveURL("/iss?city=taipei");
    const returned = await getMarkerPosition(page);
    const { latitude, longitude } = await getCurrentPosition(request);
    const current = { x: (longitude + 180) * 2, y: (90 - latitude) * 2 };
    expect(getDistance(returned, current)).toBeLessThan(getDistance(left, current) / 2);
  });
});

// 分布在各大洋的地點（緯度、經度），避開經緯線；任何時刻都有幾處在白天、幾處在夜晚
const SEA_POINTS = [
  [-45, -165],
  [-45, -135],
  [-45, -100],
  [-45, -25],
  [-45, 20],
  [-45, 75],
  [-45, 105],
  [15, -165],
  [15, -135],
  [15, -45],
  [15, 65],
  [15, 140],
  [15, 165],
  [-15, -100],
  [-15, -20],
  [-15, 75],
  [45, -165],
  [45, -140],
  [45, -40],
  [45, 165],
];

for (const theme of ["light", "dark", "night"]) {
  test(`night_side_is_clearly_darker (${theme})`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
    await page.goto("/iss?city=taipei");
    await expect(page.locator("html")).toHaveClass(theme);

    const map = page.getByRole("img", { name: /世界地圖/ });
    const points = SEA_POINTS.map(([latitude, longitude]) => ({
      x: (longitude + 180) * 2,
      y: (90 - latitude) * 2,
    }));
    const isNight = await map
      .getByTestId("night-area")
      .evaluate(
        (path, places) =>
          places.map(({ x, y }) => (path as SVGPathElement).isPointInFill(new DOMPoint(x, y))),
        points,
      );
    const screenshot = (await map.screenshot()).toString("base64");
    const luminances = await page.evaluate(
      async ({ base64, places }) => {
        const image = new Image();
        image.src = `data:image/png;base64,${base64}`;
        await image.decode();
        const canvas = new OffscreenCanvas(image.width, image.height);
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0);
        return places.map(({ x, y }) => {
          const column = Math.floor((x / 720) * image.width);
          const row = Math.floor((y / 360) * image.height);
          const [r, g, b] = Array.from(context.getImageData(column, row, 1, 1).data, (channel) => {
            const value = channel / 255;
            return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        });
      },
      { base64: screenshot, places: points },
    );

    // 軌跡或標記可能剛好經過某一處，因此取中位數
    const getMedian = (night: boolean) => {
      const values = luminances.filter((_, index) => isNight[index] === night);
      expect(values.length).toBeGreaterThanOrEqual(3);
      return values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
    };
    expect((getMedian(false) + 0.05) / (getMedian(true) + 0.05)).toBeGreaterThanOrEqual(1.5);
  });
}

test("track_is_reloaded_before_it_ends", async ({ page, request }) => {
  const { city, passes } = await findCityWithPasses(request);
  const reloads = await watchReloads(page);
  const pass = `${new Date(passes[1].peak.time).toISOString().slice(0, 16)}Z`;
  await openLiveMap(page, `/iss?city=${city.id}&pass=${encodeURIComponent(pass)}#now`);
  const answer = page.getByText(/^這是你選的過境，不是下一次：/);
  const answerText = (await answer.textContent())!;

  // 離軌跡結束還有一圈以上時，不必重新取得
  await page.clock.fastForward(60 * 60_000);
  await page.clock.runFor(3000);
  expect(reloads.count).toBe(0);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const scrollY = await page.evaluate(() => window.scrollY);
  const response = page.waitForResponse(/\/iss\.data/);
  await page.clock.fastForward(60 * 60_000);
  await response;

  // 新的軌跡從伺服器現在的時刻起算，標記回到目前的位置並繼續移動
  const { latitude, longitude } = await getCurrentPosition(request);
  await expect(async () => {
    const { x, y } = await getMarkerPosition(page);
    // 先後相差數秒，太空站每秒最多移動 0.2 個單位；左右邊緣相連
    const distance = Math.abs(x - (longitude + 180) * 2);
    expect(Math.min(distance, 720 - distance)).toBeLessThan(8);
    expect(Math.abs(y - (90 - latitude) * 2)).toBeLessThan(8);
  }).toPass({ timeout: 5000 });
  const moved = await getMarkerPosition(page);
  await page.clock.runFor(3000);
  expect(await getMarkerPosition(page)).not.toEqual(moved);
  expect(reloads.count).toBe(1);

  // 不影響正在看的內容
  expect(new URL(page.url()).searchParams.get("pass")).toBe(pass);
  await expect(answer).toHaveText(answerText);
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
});

test("failed_reload_keeps_page_and_retries", async ({ page }) => {
  const reloads = await watchReloads(page);
  await openLiveMap(page, "/iss?city=taipei");
  const section = page.getByRole("region", { name: "太空站現在在哪裡" });
  const marker = section.getByTestId("iss-marker");
  const outdated = section.getByText("手上的軌跡已經過期");
  reloads.shouldFail = true;

  await page.clock.fastForward(2 * 60 * 60_000);
  await expect.poll(() => reloads.count).toBe(1);
  // 手上的軌跡還沒用完，照常顯示；重試的間隔逐次拉長，不是每秒一次
  await expect(marker).toBeVisible();
  await expect(outdated).toHaveCount(0);
  await page.clock.runFor(5000);
  expect(reloads.count).toBe(1);
  await page.clock.runFor(10_000);
  await expect.poll(() => reloads.count).toBe(2);

  // 用完之後沒有正確的位置可以顯示
  await page.clock.fastForward(8 * 60 * 60_000);
  await expect(outdated).toBeVisible();
  await expect(marker).toHaveCount(0);
  await expect(section.getByTestId("iss-live-facts")).toHaveCount(0);
  await expect(section.getByTestId("iss-live-answer")).toHaveCount(0);
  // 地圖上沒有太空站與軌跡，名稱與圖例也不能提到
  const map = section.getByRole("img", { name: /世界地圖/ });
  await expect(map).not.toHaveAccessibleName(/太空站|軌跡/);
  const legend = section.getByRole("list", { name: "圖例" }).getByRole("listitem");
  await expect(legend).toHaveText(["台北", "白天", "夜晚"]);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("台北");

  // 恢復連線後自動更新
  reloads.shouldFail = false;
  await page.clock.fastForward(60_000);
  await expect(marker).toBeVisible();
  await expect(outdated).toHaveCount(0);
  await expect(map).toHaveAccessibleName(/國際太空站.*軌跡/);
  await expect(legend).toHaveCount(6);
});

test("iss_faq_answers_common_questions", async ({ request }) => {
  for (const [path, expected] of [
    [
      "/iss",
      [
        ["天上一排整齊的光點是什麼？", "那不是太空站，是剛發射不久的星鏈"],
        ["現在太空站上有誰？", "請看 NASA 的遠征隊清單"],
        ["太空站會用到什麼時候？", "最新的計畫請看 NASA 的說明"],
      ],
    ],
    [
      "/en/iss",
      [["What is that neat line of lights in the sky?", "That is not the space station"]],
    ],
  ] as const) {
    const html = await (await request.get(path)).text();
    for (const [question, answer] of expected) {
      const block = html.slice(html.indexOf(`>${question}<`));
      const paragraph = block.slice(block.indexOf("<p"), block.indexOf("</p>"));
      expect(paragraph.replaceAll(/<[^>]+>/g, ""), question).toContain(answer);
      expect(paragraph, question).toMatch(/<a href="https:\/\//);
    }
  }
});

test("tiangong_page_answers_next_pass", async ({ request, baseURL }) => {
  const html = await getHtml(request, "/iss/tiangong?city=taipei");
  const text = getText(html);
  expect(text).toMatch(
    /下一次在台北看得到天宮太空站，是[^。]*\d{1,2}月\d{1,2}日[^。]*\d{2}:\d{2}[^。]*。[^。]*[東西南北]方|天宮太空站正在飛過台北的天空[^。]*。|未來 7 天在台北看不到天宮太空站。/,
  );
  // 傾斜約 41.5 度的軌道不會飛到更北或更南
  expect(text).toMatch(/台北時間 \d{2}:\d{2}，天宮太空站在[^。，a-z]+上空，高度約 [34]\d\d 公里/);
  expect(Number(/[南北]緯 ([\d.]+)°/.exec(text)![1])).toBeLessThan(41.8);
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/iss/tiangong"/>`);
  expect(html).toContain('href="https://tle.ivanstanojevic.me/"');

  const english = getText(await getHtml(request, "/en/iss/tiangong?city=new-york"));
  expect(english).toMatch(
    /The next time you can see the Tiangong space station from New York is |The Tiangong space station is crossing the sky over New York|The Tiangong space station cannot be seen from New York/,
  );

  expect((await request.get("/iss/tiankong")).status()).toBe(404);
  expect(await getHtml(request, "/sitemap.xml")).toContain("/iss/tiangong</loc>");
});

test("tiangong_page_never_calls_itself_the_iss", async ({ page, request }) => {
  const { city, passes } = await findCityWithPasses(request, "tiangong");
  await page.goto(`/iss/tiangong?city=${city.id}`);
  const rows = page.getByRole("table", { name: "未來 7 天的過境" }).locator("tbody tr");
  await expect(rows).toHaveCount(passes.length);

  // 選了別次過境，網址與回到下一次的連結都留在這一頁
  await expect(async () => {
    await rows.nth(1).getByRole("link").click();
    await expect(page).toHaveURL(/\/iss\/tiangong\?pass=[^#]+#chart$/, { timeout: 1000 });
  }).toPass();
  const chart = page.getByRole("group", { name: "你選的過境" });
  await expect(chart).toContainText("看得到天宮太空站");
  await expect(chart.getByRole("img", { name: /畫出天宮太空站從/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /世界地圖，標出天宮太空站/ })).toBeVisible();

  // 只有連結與常見問題會提到國際太空站
  const mentions = await page
    .getByRole("main")
    .evaluate((main) =>
      [...main.querySelectorAll("p, th, td, li, figcaption, h1, h2, [aria-label]")]
        .map((element) => `${element.getAttribute("aria-label") ?? ""}${element.textContent}`)
        .filter((text) => text.includes("國際太空站")),
    );
  expect(mentions).toHaveLength(2);

  await chart.getByRole("link", { name: "回到下一次過境" }).click();
  await expect(page).toHaveURL(new RegExp(`/iss/tiangong(\\?city=${city.id})?#chart$`));

  // 英文頁除了連結與常見問題，也只寫天宮
  await page.goto(`/en/iss/tiangong?city=${city.id}`);
  const english = await page
    .getByRole("main")
    .evaluate((main) =>
      [...main.querySelectorAll("p, th, td, li, figcaption, h1, h2, [aria-label]")]
        .map((element) => `${element.getAttribute("aria-label") ?? ""}${element.textContent}`)
        .filter((text) => text.includes("International Space Station")),
    );
  expect(english).toHaveLength(2);
});

test("station_pages_link_to_each_other", async ({ page, request }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/iss?city=tokyo");
  const main = page.getByRole("main");
  const rows = page.getByRole("table", { name: "未來 7 天的過境" }).locator("tbody tr");
  await main.getByRole("link", { name: "看天宮太空站的時刻" }).click();
  await expect(page).toHaveURL("/iss/tiangong?city=tokyo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("東京的天宮太空站過境預報");
  await expect(rows).toHaveCount((await getPasses(request, "tokyo", "tiangong")).length);
  await expect(page.getByTestId("iss-live-answer")).toContainText("天宮太空站正在");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await main.getByRole("link", { name: "看國際太空站的時刻" }).click();
  await expect(page).toHaveURL("/iss?city=tokyo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("東京的國際太空站過境預報");
  await expect(rows).toHaveCount((await getPasses(request, "tokyo")).length);
  await expect(page.getByTestId("iss-live-answer")).toContainText("國際太空站正在");
});

test("tiangong_page_explains_missing_orbit", async ({ request }) => {
  const text = getText(await getHtml(request, `${NO_SOURCES_WEB_URL}/iss/tiangong`));
  expect(text).toContain("現在暫時無法預報天宮太空站過境");
  expect(text).toContain("看國際太空站的時刻");
  // 沒有預報也能回答常見問題
  expect(text).toContain("哪些地方看得到天宮？");
});
