import { expect, test, type Page } from "@playwright/test";

import { getPosition } from "../src/routes/($lang).exoplanets/chart-scale";
import { expectSection } from "./fixtures/navigation";

const ANSWER =
  "截至 2026年12月30日，已確認的系外行星有 6,488 顆。離地球最近的是比鄰星 b，距離 4.24 光年。";
const NEAREST = "離地球最近的系外行星";
const SIMILAR = "大小與星光最接近地球的行星";
const NOTABLE = "有代表性的行星";
const FAILED = /^無法載入全部行星/;

const getChart = (page: Page) => page.getByRole("application", { name: /^系外行星圖/ });
const getDetails = (page: Page) => page.getByRole("region", { name: "選取的行星" });
const getTitle = (page: Page) => getDetails(page).getByRole("heading", { level: 2 });
const getStanding = (page: Page) => page.getByRole("region", { name: "如果站在那裡" });
const getSearch = (page: Page) => page.getByRole("combobox", { name: "找一顆行星" });

/** 名稱與數值清單中的一項 */
const getFact = (page: Page, label: string) =>
  getStanding(page)
    .locator("div:not([aria-hidden]) > dl > div")
    .filter({ has: page.getByText(label, { exact: true }) })
    .getByRole("definition")
    .first();

/** 開啟頁面並等到全部行星都畫好 */
async function openChart(page: Page, path = "/exoplanets") {
  await page.goto(path);
  // 圖快要進入畫面時才載入全部行星
  // 站在行星上的景色也是 application，圖在它前面；英文頁的名稱不同，所以不用名稱找
  const chart = page.getByRole("application").first();
  await chart.scrollIntoViewIfNeeded();
  await expect(chart.locator("canvas")).toBeVisible();
}

test("exoplanet_page_works_without_javascript", async ({ browser, request, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/exoplanets");

  await expect(page.getByText(ANSWER)).toBeVisible();
  await expect(getTitle(page)).toHaveText("比鄰星 b");
  await expect(getFact(page, "一年有多長")).toHaveText("約 11.2 天");
  await expect(getFact(page, "恆星看起來有多大")).toHaveText("寬度約是太陽的 2.9 倍");
  await expect(getFact(page, "以航海家一號的速度過去")).toHaveText("約 7.5 萬年");
  await expect(getChart(page).getByText("地球", { exact: true })).toBeVisible();
  await expect(page.getByText(/^沒有 JavaScript 時/)).toBeVisible();
  // 沒有 JavaScript 時不顯示無法使用的搜尋
  await expect(getSearch(page)).toBeHidden();

  const nearest = page.getByRole("table", { name: NEAREST });
  await expect(nearest.getByRole("rowheader").first()).toHaveText("比鄰星 b");
  expect(await nearest.getByRole("rowheader").count()).toBeGreaterThanOrEqual(10);
  const similar = page.getByRole("table", { name: SIMILAR });
  await expect(similar.getByRole("row", { name: /^TRAPPIST-1 e/ })).toContainText("0.646");
  // 推估的大小在清單標「約」，在圖上是空心圓
  await expect(nearest.getByRole("row", { name: /^比鄰星 b/ })).toContainText("約 1.0");
  await expect(similar.getByText(/約/)).toHaveCount(0);
  const marks = getChart(page).locator("[data-kind=estimated], [data-kind=measured]");
  await expect(marks).not.toHaveCount(0);
  for (const mark of await marks.all()) {
    const isHollow = (await mark.getAttribute("data-kind")) === "estimated";
    const color = await mark.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(color === "rgba(0, 0, 0, 0)").toBe(isHollow);
  }
  await expect(getFact(page, "體重")).toHaveText("大小或質量還沒有可靠的測量");
  await expect(page.getByText(/截至 2026年12月，還不知道它們有沒有大氣或水/).first()).toBeVisible();
  const notable = page.getByRole("region", { name: NOTABLE });
  await expect(notable.getByRole("heading", { level: 3 })).toHaveCount(12);

  // 清單的連結不需要 JavaScript；直接開啟網址，伺服器輸出的就是那顆行星
  await notable.getByRole("link", { name: "飛馬座 51 b" }).click();
  await expect(page).toHaveURL("/exoplanets?planet=51-peg-b");
  await expect(getTitle(page)).toHaveText("飛馬座 51 b");
  // 體重的倍數與公斤數四捨五入後仍然一致
  await page.goto("/exoplanets?planet=kepler-16-b");
  await expect(getFact(page, "體重")).toHaveText("地球的 1.5 倍，60 公斤變成 90 公斤");
  // 沒有的行星使用預設
  await page.goto("/exoplanets?planet=earth");
  await expect(getTitle(page)).toHaveText("比鄰星 b");
  await context.close();

  // 全部行星不放進 HTML
  const html = await (await request.get("/exoplanets")).text();
  expect(html).not.toContain("Kepler-1000");

  const markdown = await (await request.get("/exoplanets?format=md")).text();
  expect(markdown).toContain(ANSWER);
  expect(markdown).toMatch(/^\|.*\[比鄰星 b\]\(.*planet=proxima-cen-b\).*4\.24.*\|$/m);
  expect(markdown).toMatch(/^\|.*\[TRAPPIST-1 e\]\(.*\| 0\.92 .*0\.646.*\|$/m);
  expect(markdown).toMatch(/\[WASP-12 b\]\(.*planet=wasp-12-b\)/);
  // Markdown 沒有圖，不必說明圖上的位置
  expect(markdown).not.toMatch(/直條|右下角/);
  const enMarkdown = await (await request.get("/en/exoplanets?format=md")).text();
  expect(enMarkdown).toContain(
    "there are 6,488 confirmed exoplanets. The closest to Earth is Proxima Centauri b, 4.24 light-years away.",
  );
});

test("planet_can_be_found_and_shared", async ({ page, browser, baseURL }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openChart(page, "/exoplanets?city=tokyo");
  const chart = getChart(page);
  const historyLength = await page.evaluate(() => history.length);

  // 點圖：行星密集的地方，離哪一顆近就選哪一顆
  const box = (await chart.boundingBox())!;
  await chart.click({ position: { x: box.width * 0.5, y: box.height * 0.6 } });
  await expect(getTitle(page)).not.toHaveText("比鄰星 b");
  await expect(page).toHaveURL(/\/exoplanets\?city=tokyo&planet=[a-z0-9-]+$/);
  const clicked = (await getTitle(page).textContent())!;
  // 停手後才寫入網址，不增加瀏覽紀錄
  expect(await page.evaluate(() => history.length)).toBe(historyLength);

  // 直接開啟網址會看到同一顆，即使它不在清單裡
  await page.reload();
  await expect(getTitle(page)).toHaveText(clicked);

  // 空白處不選取
  await chart.click({ position: { x: box.width * 0.9, y: box.height * 0.95 } });
  await expect(getTitle(page)).toHaveText(clicked);

  // 方向鍵移到相鄰的行星
  await chart.focus();
  await chart.press("ArrowLeft");
  await expect(getTitle(page)).not.toHaveText(clicked);
  const moved = (await getTitle(page).textContent())!;
  await chart.press("ArrowUp");
  await expect(getTitle(page)).not.toHaveText(moved);

  // 中文名稱、原名、不分大小寫與空格都找得到
  const search = getSearch(page);
  const options = page.getByRole("option");
  for (const query of ["克卜勒-452", "kepler452b", "KEPLER 452 B"]) {
    await search.fill(query);
    await expect(options.first()).toHaveText("克卜勒-452 b");
  }
  await search.fill("比鄰星");
  await expect(options).toHaveText(["比鄰星 b", "比鄰星 d"]);
  await expect(search).toHaveAttribute("aria-expanded", "true");
  await search.press("ArrowDown");
  await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(search).toHaveAttribute(
    "aria-activedescendant",
    (await options.nth(1).getAttribute("id"))!,
  );
  await search.press("Enter");
  await expect(getTitle(page)).toHaveText("比鄰星 d");
  await expect(options).toHaveCount(0);
  await expect(page).toHaveURL("/exoplanets?city=tokyo&planet=proxima-cen-d");

  await search.fill("51 pegasi");
  await options.first().click();
  await expect(getTitle(page)).toHaveText("飛馬座 51 b");
  await expect(page).toHaveURL("/exoplanets?city=tokyo&planet=51-peg-b");
  await search.fill("沒有這顆");
  await expect(page.getByText("找不到這個名稱")).toBeVisible();
  await search.press("Escape");
  await expect(page.getByText("找不到這個名稱")).toBeHidden();

  // 符合的太多時只列出前面的；關閉後按向下鍵或點一下重新展開
  await search.fill("克卜勒");
  await expect(page.getByText(/^2,\d{3} 個結果，只列出前 50 個$/)).toBeVisible();
  await expect(options).toHaveCount(50);
  await search.blur();
  await expect(options).toHaveCount(0);
  await search.focus();
  await search.press("ArrowDown");
  await expect(options).toHaveCount(50);
  await expect(options.first()).toHaveAttribute("aria-selected", "true");
  await search.blur();
  await expect(options).toHaveCount(0);
  await search.click();
  await expect(options).toHaveCount(50);
  await search.press("Escape");

  // 缺少的資料要說明，不在圖上的也要說明
  const link = page
    .getByRole("region", { name: NOTABLE })
    .getByRole("link", { name: "PSR B1257+12 c" });
  await link.click();
  await expect(getTitle(page)).toHaveText("PSR B1257+12 c");
  await expect(link).toHaveAttribute("aria-current", "true");
  await expect(getFact(page, "恆星看起來有多大")).toHaveText("還沒有資料");
  await expect(getFact(page, "接收到的星光")).toHaveText("還沒有資料");
  await expect(page.getByText(/圖上沒有這一顆/)).toBeVisible();
  // 清單離圖很遠，選取後要看得到結果；上一頁回到前一顆
  await expect(chart).toBeInViewport();
  await page.goBack();
  await expect(getTitle(page)).toHaveText("飛馬座 51 b");

  // 觸控：點在行星附近也選得到
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    viewport: { width: 390, height: 800 },
  });
  const phone = await context.newPage();
  await openChart(phone);
  await getChart(phone).scrollIntoViewIfNeeded();
  const phoneBox = (await getChart(phone).boundingBox())!;
  await getChart(phone).tap({
    position: { x: phoneBox.width * 0.45, y: phoneBox.height * 0.6 },
  });
  await expect(getTitle(phone)).not.toHaveText("比鄰星 b");
  await context.close();
});

test("chart_failure_keeps_page_usable", async ({ page }) => {
  await page.route("**/data/exoplanets.json", (route) => route.fulfill({ status: 500 }));
  // 網址指定的行星不在清單裡，載入失敗時顯示預設的行星
  await page.goto("/exoplanets?planet=kepler-1000-b");
  await expect(page.getByRole("status").filter({ hasText: FAILED })).toBeVisible();
  await expect(getChart(page).locator("canvas")).toHaveCount(0);
  await expect(getTitle(page)).toHaveText("比鄰星 b");
  await expect(page.getByText("無法載入網址指定的行星，先顯示比鄰星 b。")).toBeVisible();
  // 沒有載入的行星不能說找不到
  await getSearch(page).fill("kepler-1000");
  await expect(page.getByText("全部行星沒有載入，只能找清單裡的行星")).toBeVisible();
  await expect(page.getByText("找不到這個名稱")).toHaveCount(0);
  await getSearch(page).press("Escape");

  await page
    .getByRole("table", { name: SIMILAR })
    .getByRole("link", { name: "TRAPPIST-1 e" })
    .click();
  await expect(getTitle(page)).toHaveText("TRAPPIST-1 e");
  await expect(page.getByText(/^無法載入網址指定的行星/)).toHaveCount(0);
  await expect(getFact(page, "體重")).toHaveText("地球的 0.82 倍，60 公斤變成 49 公斤");
  await getSearch(page).fill("k218b");
  await page.getByRole("option", { name: "K2-18 b" }).click();
  await expect(getTitle(page)).toHaveText("K2-18 b");
  await getChart(page).focus();
  await getChart(page).press("ArrowDown");
  await expect(getTitle(page)).not.toHaveText("K2-18 b");
});

test("shared_planet_outside_lists_is_loaded_on_phone", async ({ page }) => {
  // 英文版的圖在第一個畫面之外，還沒捲到時不載入全部行星
  await page.setViewportSize({ width: 320, height: 400 });
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/data/exoplanets.json")) {
      requests.push(request.url());
    }
  });
  await page.goto("/en/exoplanets", { waitUntil: "networkidle" });
  expect(requests).toHaveLength(0);

  // 網址指定的行星不在清單裡，不必捲動也要載入
  await page.goto("/en/exoplanets?planet=lkca-15-b");
  const details = page.getByRole("region", { name: "Selected planet" });
  await expect(details.getByRole("heading", { level: 2 })).toHaveText("LkCa 15 b");
  expect(requests.length).toBeGreaterThan(0);

  // 有爭議的行星要標明
  await page.goto("/exoplanets?planet=lkca-15-b");
  await expect(getTitle(page)).toHaveText("LkCa 15 b");
  await expect(getDetails(page)).toContainText("有研究質疑它是不是行星");

  // 資料庫裡沒有的行星
  await page.goto("/exoplanets?planet=earth");
  await expect(page.getByText("找不到網址指定的行星，先顯示比鄰星 b。")).toBeVisible();
});

/** 畫布上某顆行星中心的顏色（0–255）與不透明度，以及邊緣最高的不透明度 */
async function readPoint(page: Page, planet: { starlight: number; radius: number }) {
  return getChart(page)
    .locator("canvas")
    .evaluate((canvas: HTMLCanvasElement, { x, y }) => {
      const ratio = canvas.width / canvas.clientWidth;
      const [left, top] = [x * canvas.width, y * canvas.height].map(Math.floor);
      const read = (dx: number, dy: number) =>
        canvas.getContext("2d")!.getImageData(left + dx, top + dy, 1, 1).data;
      const [red, , , alpha] = read(0, 0);
      const edges = [];
      for (let offset = 1; offset <= 4 * ratio; offset++) {
        edges.push(read(offset, 0)[3]);
      }
      return { red, alpha, edge: Math.max(...edges), width: canvas.width };
    }, getPosition(planet));
}

// 圖上孤立的兩顆：HD 100546 b 的大小是推估的，Kepler-1979 b 測量過
const ESTIMATED = { starlight: 0.0113, radius: 77.3 };
const MEASURED = { starlight: 51.3, radius: 29.3 };

test("chart_points_follow_theme_print_and_zoom", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  // 視窗比版面的最大寬度還寬，之後縮放時圖的大小不變，只有縮放比例改變
  await page.setViewportSize({ width: 1500, height: 900 });
  await openChart(page);
  // 推估的是空心圓，測量過的是實心圓點
  // 畫布要等瀏覽器通知大小後才會畫，因此先等到畫出來
  await expect.poll(async () => (await readPoint(page, ESTIMATED)).edge).toBeGreaterThan(20);
  expect((await readPoint(page, ESTIMATED)).alpha).toBe(0);
  const measured = await readPoint(page, MEASURED);
  expect(measured.alpha).toBeGreaterThan(100);
  expect(measured.red).toBeLessThan(80);

  // 切換主題後改用新的顏色
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(async () => (await readPoint(page, MEASURED)).red).toBeGreaterThan(200);
  // 列印一律是亮色
  await page.emulateMedia({ colorScheme: "dark", media: "print" });
  await expect.poll(async () => (await readPoint(page, MEASURED)).red).toBeLessThan(80);
  await page.emulateMedia({ colorScheme: "dark", media: "screen" });
  await expect.poll(async () => (await readPoint(page, MEASURED)).red).toBeGreaterThan(200);

  // 縮放比例改變時重畫，圖才不會模糊
  const { width } = await readPoint(page, MEASURED);
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setDeviceMetricsOverride", {
    // 縮放時視窗的寬度也會改變，瀏覽器才會通知
    width: 1490,
    height: 900,
    deviceScaleFactor: 2,
    mobile: false,
  });
  await expect.poll(async () => (await readPoint(page, MEASURED)).width).toBe(width * 2);
});

test("exoplanet_sources_are_acknowledged", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();

  for (const [path, faqTitle, sourcesTitle, date, answers] of [
    [
      "/exoplanets",
      "常見問題",
      "資料來源",
      "2026年12月30日",
      [
        ["系外行星是怎麼找到的？", /^大多是看恆星有沒有定期變暗。/],
        ["「候選」和「已確認」差在哪裡？", /^候選行星是看起來很像/],
        ["有第二個地球嗎？", /^截至 2026年12月，還沒有找到。/],
        ["我們去得了系外行星嗎？", /^以現在的技術去不了。.*7 萬 5 千年/],
        ["系外行星的名字為什麼這麼奇怪？", /^因為多半直接用恆星的編號。/],
      ],
    ],
    [
      "/en/exoplanets",
      "Common questions",
      "Sources",
      "December 30, 2026",
      [
        ["How are exoplanets found?", /^Mostly by watching for stars that dim/],
        [
          "What is the difference between a candidate and a confirmed planet?",
          /^A candidate is a signal/,
        ],
        ["Is there a second Earth?", /^As of December 2026, none has been found\./],
        ["Could we travel to an exoplanet?", /^Not with today's technology\..*75,000 years/],
        ["Why do exoplanets have such strange names?", /^Because most are simply named after/],
      ],
    ],
  ] as const) {
    await page.goto(path);
    const faq = page.getByRole("region", { name: faqTitle });
    await expect(faq.getByRole("heading", { level: 3 }), path).toHaveCount(5);
    for (const [question, answer] of answers) {
      const heading = faq.getByRole("heading", { level: 3, name: question, exact: true });
      const paragraph = heading.locator("xpath=following-sibling::p");
      await expect(paragraph, question).toHaveText(answer);
      await expect(paragraph.locator('a[href^="https://"]').first(), question).toBeVisible();
    }

    const sources = page.getByRole("region", { name: sourcesTitle });
    await expect(sources).toContainText(date);
    // 資料庫要求的致謝文字不翻譯
    await expect(sources).toContainText(
      "This research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program.",
    );
    await expect(
      sources.locator('a[href="https://exoplanetarchive.ipac.caltech.edu/"]'),
    ).toBeVisible();
    // 每個來源都是 https
    for (const link of await page.locator('main a[rel="noreferrer"]').all()) {
      await expect(link).toHaveAttribute("href", /^https:\/\//);
    }
  }
  await context.close();
});

test("selecting_planet_keeps_content_below_in_place", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/exoplanets", "/en/exoplanets"]) {
      await openChart(page, path);
      // 逐一選取代表性的行星，記錄後面的清單在頁面上的位置
      const tops = await page.evaluate(async () => {
        const [table] = document.querySelectorAll("main table");
        const title = document.querySelector("main section h2")!;
        const found = new Set<number>();
        for (const link of document.querySelectorAll<HTMLElement>("main h3 a[href*=planet]")) {
          link.click();
          while (title.textContent !== link.textContent) {
            await new Promise(requestAnimationFrame);
          }
          found.add(Math.round(table.getBoundingClientRect().top + window.scrollY));
        }
        return [...found];
      });
      expect(tops, `${path} ${width}`).toHaveLength(1);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${path} ${width}`).toBe(0);
    }
  }
});

test("exoplanet_page_is_linked_and_indexed", async ({ page, request, baseURL }) => {
  for (const [from, name, to] of [
    ["/planets?city=tokyo", "看所有已知的系外行星", "/exoplanets?city=tokyo"],
    ["/en/planets", "See every known exoplanet", "/en/exoplanets"],
    ["/solar-system", "看所有已知的系外行星", "/exoplanets"],
    ["/en/solar-system", "See every known exoplanet", "/en/exoplanets"],
  ]) {
    await page.goto(from);
    await expect(
      page.getByRole("main").getByRole("link", { name, exact: true }),
      from,
    ).toHaveAttribute("href", to);
  }

  const sitemap = await (await request.get("/sitemap.xml")).text();
  const llms = await (await request.get("/llms.txt")).text();
  for (const [path, title, image, keyword] of [
    ["/exoplanets", "系外行星有幾顆", "exoplanets.zh-TW", "離地球最近的系外行星"],
    ["/en/exoplanets", "Exoplanets", "exoplanets.en", "closest exoplanet to Earth"],
  ]) {
    expect(sitemap, path).toContain(`<loc>${baseURL}${path}</loc>`);
    expect(llms, path).toContain(`](${baseURL}${path}): `);
    const html = await (await request.get(`${path}?planet=wasp-12-b`)).text();
    expect(html, path).toMatch(new RegExp(`<title>${title}.*${keyword}.*</title>`));
    expect(html, path).toMatch(
      new RegExp(`<meta name="description" content="(?=[^"]{60,}")[^"]*${keyword}`),
    );
    // 選取行星的網址都指向同一頁
    expect(html, path).toContain(`<link rel="canonical" href="${baseURL}${path}"/>`);
    expect(html, path).toContain(`${baseURL}/og/${image}.jpg`);
    expect((await request.get(`/og/${image}.jpg`)).headers()["content-type"]).toBe("image/jpeg");
  }

  // 在導覽的位置
  await page.goto("/exoplanets");
  await expectSection(page, "太陽系內外", "系外行星");
});
