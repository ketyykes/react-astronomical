import { chromium, expect, test } from "@playwright/test";

const PATHS = [
  "/",
  "/sky",
  "/stargazing",
  "/stargazing/taiwan",
  "/planets",
  "/moon",
  "/moon/2027",
  "/sun",
  "/sun/taiwan",
  "/sun/taiwan/alishan",
  "/constellations",
  "/constellations/ori",
  "/iss",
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

// 兩種語系分開測，才不會超過單一測試的時限
for (const prefix of ["", "/en"]) {
  test(`pages_reflow_with_enlarged_text${prefix}`, async ({ baseURL }) => {
    test.setTimeout(150_000);
    // 瀏覽器設定的預設字級，不是頁面的樣式
    const browser = await chromium.launch({ args: ["--blink-settings=defaultFontSize=24"] });
    const page = await browser.newPage({ baseURL, viewport: { width: 320, height: 800 } });
    const wide: string[] = [];
    for (const path of PATHS) {
      await page.goto(`${prefix}${path === "/" && prefix ? "" : path}`);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      if (width > 320) wide.push(`${prefix}${path} ${width}`);
    }
    await browser.close();
    expect(wide).toEqual([]);
  });
}
