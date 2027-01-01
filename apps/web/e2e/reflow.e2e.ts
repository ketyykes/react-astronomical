import { chromium, expect, type Page, test } from "@playwright/test";

const PATHS = [
  "/",
  "/sky",
  "/stargazing",
  "/stargazing/taiwan",
  "/planets",
  "/planets/jupiter",
  "/planets/venus",
  "/planets/uranus",
  "/moon",
  "/moon/2027",
  "/sun",
  "/sun/taiwan",
  "/sun/street-sunsets",
  "/sun/taiwan/alishan",
  "/constellations",
  "/constellations/ori",
  "/constellations/zodiac",
  "/iss",
  "/iss/tiangong",
  "/milky-way",
  "/eclipses",
  "/eclipses/total-solar-eclipse-2027-08-02",
  "/meteor-showers",
  "/meteor-showers/geminids",
  "/aurora",
  "/calendar/2027",
  "/solar-system",
  "/mars",
  "/asteroids",
  "/exoplanets",
  "/launches",
  "/probes",
  "/moon-landings",
  "/mars-landings",
  "/history",
  "/lab",
  "/time-dilation",
  "/gravity",
  "/scale",
  "/birthday",
  "/widgets",
  "/developers",
];

/** 被拆成兩行的時刻、日期與數字，例如「18:4」「4」 */
function findBrokenNumbers(page: Page) {
  return page.getByRole("main").evaluate((main) => {
    const broken: string[] = [];
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      if (node.parentElement!.closest("svg, script, style, pre, code, .sr-only")) continue;
      for (const match of node.data.matchAll(/\d[\d:.,]*\d/g)) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const tops = new Set([...range.getClientRects()].map(({ top }) => Math.round(top)));
        if (tops.size > 1) broken.push(match[0]);
      }
    }
    return broken;
  });
}

// 兩種語系分開測，才不會超過單一測試的時限
for (const prefix of ["", "/en"]) {
  for (const fontSize of [16, 24]) {
    test(`pages_reflow_at_${fontSize}px_text${prefix}`, async ({ baseURL }) => {
      test.setTimeout(150_000);
      // 瀏覽器設定的預設字級，不是頁面的樣式
      const browser = await chromium.launch({
        args: [`--blink-settings=defaultFontSize=${fontSize}`],
      });
      const page = await browser.newPage({ baseURL, viewport: { width: 320, height: 800 } });
      const problems: string[] = [];
      for (const path of PATHS) {
        const url = `${prefix}${path === "/" && prefix ? "" : path}`;
        await page.goto(url);
        const width = await page.evaluate(() => document.documentElement.scrollWidth);
        if (width > 320) problems.push(`${url} ${width}`);
        const broken = await findBrokenNumbers(page);
        if (broken.length > 0) problems.push(`${url} ${broken.slice(0, 5).join(" ")}`);
      }
      await browser.close();
      expect(problems).toEqual([]);
    });
  }
}
