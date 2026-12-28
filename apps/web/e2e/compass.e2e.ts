import { expect, test, type Page } from "@playwright/test";

import { getLayoutShift, TRACK_LAYOUT_SHIFT } from "./fixtures/layout-shift";

const START = "跟著手機方向轉動";
const STOP = "停止轉動";

// Chromium 測試環境預設拒絕感測器，實際的 Android 預設允許
test.use({
  viewport: { width: 390, height: 844 },
  // 預設的桌機螢幕是橫的，螢幕角度會變成 90 度
  screen: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  permissions: ["accelerometer", "gyroscope", "magnetometer"],
});

/** 記錄還在監聽方位的事件，確認關閉後有停止 */
const TRACK_LISTENERS = `
  window.compassListeners = new Set();
  for (const [method, change] of [["addEventListener", "add"], ["removeEventListener", "delete"]]) {
    const original = window[method];
    window[method] = function (type, ...rest) {
      if (String(type).startsWith("deviceorientation")) window.compassListeners[change](type);
      return original.call(this, type, ...rest);
    };
  }
`;

function getListenerCount(page: Page) {
  return page.evaluate(
    () => (window as unknown as { compassListeners: Set<string> }).compassListeners.size,
  );
}

/** 模擬手機平放並轉向 heading；連續送出多次，等平滑處理跟上 */
async function face(page: Page, heading: number, platform: "android" | "ios" = "android") {
  await page.evaluate(
    ({ heading, platform }) => {
      for (let index = 0; index < 90; index += 1) {
        const isIos = platform === "ios";
        const event = new Event(isIos ? "deviceorientation" : "deviceorientationabsolute");
        const compass = { webkitCompassHeading: heading, webkitCompassAccuracy: 10 };
        Object.assign(event, { alpha: isIos ? 33 : 360 - heading, beta: 0, gamma: 0 });
        Object.assign(event, isIos ? compass : { absolute: true });
        window.dispatchEvent(event);
      }
    },
    { heading, platform },
  );
}

async function openHome(page: Page, path = "/?city=tokyo") {
  await page.addInitScript(TRACK_LISTENERS);
  await page.goto(path);
  await expect(page.getByRole("button", { name: START })).toBeVisible();
}

function getChart(page: Page) {
  return page.getByRole("img", { name: /的星圖$/ });
}

/** 星圖上看得到的文字：中心相對圖中心的位置（以半徑為單位，向右、向下為正）與是否正立 */
function readTexts(page: Page) {
  return getChart(page).evaluate((svg) => {
    const chart = svg.getBoundingClientRect();
    return [...svg.querySelectorAll("text")]
      .filter((text) => text.getBoundingClientRect().width > 0)
      .map((text) => {
        const { left, top, right, bottom } = text.getBoundingClientRect();
        const { a, b } = text.getScreenCTM()!;
        return {
          text: text.textContent!,
          x: ((left + right) / 2 - (chart.left + chart.right) / 2) / (chart.width / 2),
          y: ((top + bottom) / 2 - (chart.top + chart.bottom) / 2) / (chart.height / 2),
          box: { left, top, right, bottom },
          isUpright: a > 0 && Math.abs(b) < 1e-3,
        };
      });
  });
}

async function expectAtBottom(page: Page, direction: string) {
  const texts = await readTexts(page);
  const { x, y } = texts.find(({ text }) => text === direction)!;
  expect(x, direction).toBeCloseTo(0, 1);
  expect(y, direction).toBeGreaterThan(0.9);

  const cardinals = texts.filter(({ text }) => /^[東南西北]$/.test(text));
  expect(cardinals).toHaveLength(4);
  for (const label of texts) {
    expect(label.isUpright, label.text).toBe(true);
    for (const cardinal of cardinals) {
      if (cardinal === label) continue;
      const [a, b] = [label.box, cardinal.box];
      const isApart =
        a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
      expect(isApart, `${label.text} ${cardinal.text}`).toBe(true);
    }
  }

  // 連結仍然對齊同名的文字
  const links = page.getByRole("navigation", { name: "星圖上的星座" }).getByRole("link");
  const boxes = await links.filter({ hasNotText: "跳過", visible: true }).evaluateAll((items) =>
    items.map((link) => {
      const { left, top, right, bottom } = link.getBoundingClientRect();
      return { name: link.textContent!, x: (left + right) / 2, y: (top + bottom) / 2 };
    }),
  );
  expect(boxes.length).toBeGreaterThan(0);
  for (const { name, x: linkX, y: linkY } of boxes) {
    const { left, top, right, bottom } = texts.find(({ text }) => text === name)!.box;
    expect(Math.abs(linkX - (left + right) / 2), name).toBeLessThan(2);
    expect(Math.abs(linkY - (top + bottom) / 2), name).toBeLessThan(3);
  }

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
}

test("chart_turns_with_device", async ({ page }) => {
  await page.addInitScript(TRACK_LAYOUT_SHIFT);
  await openHome(page);
  const original = await getChart(page).innerHTML();
  const status = page.getByRole("status");

  for (const platform of ["android", "ios"] as const) {
    await page.getByRole("button", { name: START }).click();
    await expect(status).toHaveText("正在讀取手機的方位…");
    await face(page, 180, platform);
    await expect(status).toHaveText("面向南方");
    await expect(page.getByText("畫 8 字")).toBeVisible();
    await expectAtBottom(page, "南");

    await face(page, 90, platform);
    await expect(status).toHaveText("面向東方");
    await expectAtBottom(page, "東");
    await face(page, 0, platform);
    await expect(status).toHaveText("面向北方");
    await expectAtBottom(page, "北");

    await page.getByRole("button", { name: STOP }).click();
    await expect(status).toBeEmpty();
    expect(await getChart(page).innerHTML()).toBe(original);
    expect(await getListenerCount(page)).toBe(0);
  }
  expect(await getLayoutShift(page)).toBeLessThan(0.01);

  // 看不到分頁時暫停，回來時繼續；離開頁面後停止
  await page.getByRole("button", { name: START }).click();
  await face(page, 270);
  await expect(status).toHaveText("面向西方");
  const setHidden = (hidden: boolean) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, "hidden", { value: hidden, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await setHidden(true);
  expect(await getListenerCount(page)).toBe(0);
  await setHidden(false);
  expect(await getListenerCount(page)).toBeGreaterThan(0);
  await face(page, 180);
  await expect(status).toHaveText("面向南方");

  await page.getByRole("main").getByRole("link", { name: "今晚看得到哪些星座" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("哪些星座");
  expect(await getListenerCount(page)).toBe(0);
});

test("compass_permission_denied_is_explained", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(DeviceOrientationEvent, {
      requestPermission: () => {
        // iOS 只接受在使用者手勢內提出的要求
        if (!navigator.userActivation.isActive) return Promise.reject(new Error("no gesture"));
        return Promise.resolve(localStorage.getItem("permission") ?? "denied");
      },
    });
  });
  await openHome(page);
  const original = await getChart(page).innerHTML();
  const status = page.getByRole("status");

  await page.getByRole("button", { name: START }).click();
  await expect(status).toContainText("沒有取得方向權限");
  await expect(status).toContainText("重新開啟");
  await face(page, 90);
  expect(await getChart(page).innerHTML()).toBe(original);
  expect(await getListenerCount(page)).toBe(0);

  await page.evaluate(() => localStorage.setItem("permission", "granted"));
  await page.getByRole("button", { name: START }).click();
  await expect.poll(() => getListenerCount(page)).toBeGreaterThan(0);
  await face(page, 90, "ios");
  await expect(status).toHaveText("面向東方");
});

test("compass_is_hidden_without_sensor", async ({ page, browser, baseURL, request }) => {
  // 伺服器輸出沒有按鈕
  expect(await (await request.get("/")).text()).not.toContain(START);

  // 有介面但沒有資料：說明後恢復
  await openHome(page);
  const original = await getChart(page).innerHTML();
  const status = page.getByRole("status");
  await page.getByRole("button", { name: START }).click();
  await expect(status).toHaveText("正在讀取手機的方位…");
  await expect(status).toContainText("這個裝置讀不到方位");
  await expect(page.getByRole("button", { name: START })).toBeVisible();
  expect(await getChart(page).innerHTML()).toBe(original);
  expect(await getListenerCount(page)).toBe(0);

  // 沒有事件介面的觸控裝置，以及有介面但沒有感測器的桌機
  const withoutApi = await browser.newContext({ baseURL, hasTouch: true, isMobile: true });
  await withoutApi.addInitScript(() => Reflect.deleteProperty(window, "DeviceOrientationEvent"));
  const desktop = await browser.newContext({ baseURL, hasTouch: false, isMobile: false });
  for (const context of [withoutApi, desktop]) {
    const other = await context.newPage();
    await other.goto("/");
    // 選單能開啟代表 hydration 已完成
    await expect(async () => {
      await other.getByRole("button", { name: "切換主題" }).click({ timeout: 1000 });
      await expect(other.getByRole("menu")).toBeVisible({ timeout: 1000 });
    }).toPass();
    await expect(other.getByText(START)).toHaveCount(0);
    await context.close();
  }
});

test("compass_respects_reduced_motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openHome(page);
  await page.getByRole("button", { name: START }).click();
  await face(page, 180);
  const status = page.getByRole("status");
  await expect(status).toHaveText("面向南方");

  await status.evaluate((element) => {
    Object.assign(window, { statusChanges: 0 });
    new MutationObserver(() => {
      (window as unknown as { statusChanges: number }).statusChanges += 1;
    }).observe(element, { childList: true, characterData: true, subtree: true });
  });
  const readTurn = () =>
    getChart(page).evaluate((svg) => {
      const { a, b } = svg.querySelector("g")!.getScreenCTM()!;
      return (Math.atan2(b, a) * 180) / Math.PI;
    });

  const turns = [];
  for (let heading = 180; heading >= 90; heading -= 5) {
    await face(page, heading);
    turns.push(await readTurn());
  }
  for (const turn of turns) {
    expect(Math.abs(turn / 15 - Math.round(turn / 15))).toBeLessThan(1e-3);
  }
  expect(new Set(turns.map((turn) => Math.round(turn))).size).toBeGreaterThanOrEqual(6);

  // 南 → 東南 → 東，只更新兩次
  await expect(status).toHaveText("面向東方");
  expect(
    await page.evaluate(() => (window as unknown as { statusChanges: number }).statusChanges),
  ).toBe(2);
});
