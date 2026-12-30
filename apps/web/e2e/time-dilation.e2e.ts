import { expect, test } from "@playwright/test";

test("time_dilation_url_reproduces_result", async ({ request, baseURL }) => {
  const speed = await request.get("/time-dilation?mode=speed&beta=0.99");
  expect(speed.status()).toBe(200);
  const speedHtml = await speed.text();
  expect(speedHtml).toContain("以光速的 99% 飛往比鄰星");
  expect(speedHtml).toContain("7.09 倍");
  expect(speedHtml).toContain(`<link rel="canonical" href="${baseURL}/time-dilation"/>`);

  const gravity = await (await request.get("/time-dilation?mode=gravity&radius=1.5")).text();
  expect(gravity).toContain(
    "在離黑洞中心 1.5 倍史瓦西半徑的地方待 1 小時，遠方已經過了 1 小時 44 分。",
  );
  expect(gravity).toContain("1.73 倍");

  const english = await (await request.get("/en/time-dilation?beta=0.99&trip=trappist-1")).text();
  expect(english).toContain("Fly to TRAPPIST-1 at 99% of the speed of light");
  expect(english).toContain("TRAPPIST-1");
});

test("invalid_dilation_params_use_defaults", async ({ request }) => {
  const defaultAnswer = "以光速的 90% 飛往比鄰星，地球上過了 4.7 年，你只過了 2.1 年。";

  for (const query of ["", "?mode=speed&beta=2", "?mode=x", "?beta=abc&trip=mars"]) {
    const response = await request.get(`/time-dilation${query}`);
    expect(response.status(), query).toBe(200);
    expect(await response.text(), query).toContain(defaultAnswer);
  }

  const gravity = await request.get("/time-dilation?mode=gravity&radius=0");
  expect(gravity.status()).toBe(200);
  expect(await gravity.text()).toContain("在離黑洞中心 1.5 倍史瓦西半徑的地方");
});

test("radius_cannot_reach_horizon", async ({ page }) => {
  await page.goto("/time-dilation?mode=gravity&radius=1.01");
  const lab = page.getByRole("region", { name: "你的時間會差多少？" });
  const slider = lab.getByRole("slider", { name: "與黑洞中心的距離" });

  await expect(slider).toHaveAttribute("aria-valuetext", "1.01 倍史瓦西半徑");
  await slider.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", "1.0001 倍史瓦西半徑");
  await slider.press("ArrowLeft");
  await expect(slider).toHaveAttribute("aria-valuetext", "1.0001 倍史瓦西半徑");
  await expect(page).toHaveURL(/radius=1\.0001$/);
  await expect(lab.getByText(/視界.*沒有靜止的觀察者/)).toBeVisible();
});

test("time_dilation_cites_navigation_satellites", async ({ page }) => {
  for (const [path, title, text] of [
    ["/time-dilation", "衛星導航每天都在修正時間", "38 微秒"],
    ["/en/time-dilation", "Satellite navigation corrects for it every day", "38 microseconds"],
  ]) {
    await page.goto(path);
    const section = page.getByRole("region", { name: title });
    await expect(section.getByText(text).first()).toBeVisible();
    await expect(section.locator('a[href*="ohio-state.edu"]')).toBeVisible();
  }
});

test("speed_slider_updates_result_and_url", async ({ page }) => {
  await page.goto("/time-dilation?beta=0.99&city=tokyo");
  const lab = page.getByRole("region", { name: "你的時間會差多少？" });
  const slider = lab.getByRole("slider", { name: "速度" });
  await expect(lab.getByText("7.09 倍")).toBeVisible();
  const historyLength = await page.evaluate(() => history.length);

  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "光速的 99.9999%");
  await expect(lab.getByText("707 倍")).toBeVisible();
  await expect(page.getByText("你只過了 2.2 天").first()).toBeVisible();
  // 停手後才寫入網址，並保留其他查詢參數
  await expect(page).toHaveURL("/time-dilation?beta=0.999999&city=tokyo");
  await expect(lab.getByRole("status")).toHaveText(/你只過了 2\.2 天/);

  await slider.press("Home");
  await expect(lab.getByText("永遠到不了").first()).toBeVisible();
  await expect(page).toHaveURL("/time-dilation?beta=0&city=tokyo");
  expect(await page.evaluate(() => history.length)).toBe(historyLength);
});

test("dilation_links_switch_mode_and_destination", async ({ page }) => {
  await page.goto("/time-dilation?beta=0.99");
  const lab = page.getByRole("region", { name: "你的時間會差多少？" });

  const slider = lab.getByRole("slider", { name: "速度" });
  await slider.press("Home");
  await expect(lab.getByText("永遠到不了").first()).toBeVisible();

  // 滑桿的值還沒寫入網址就點連結，兩個變更都要保留
  await slider.press("End");
  await lab.getByRole("link", { name: /仙女座星系/ }).click();
  await expect(page.getByText(/^以光速的 99\.9999% 飛往仙女座星系/).first()).toBeVisible();
  await expect(page).toHaveURL("/time-dilation?beta=0.999999&trip=andromeda");

  await lab.getByRole("link", { name: "靠近黑洞" }).click();
  await expect(lab.getByRole("slider", { name: "與黑洞中心的距離" })).toBeVisible();
  await page.goBack();
  await expect(lab.getByRole("slider", { name: "速度" })).toHaveAttribute(
    "aria-valuetext",
    "光速的 99.9999%",
  );
});

test("dilation_lab_works_without_javascript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/time-dilation");
  const lab = page.getByRole("region", { name: "你的時間會差多少？" });

  await expect(lab.getByRole("slider")).toBeHidden();
  await lab.getByRole("link", { name: "99.9%", exact: true }).click();
  await expect(page.getByText(/^以光速的 99\.9% 飛往比鄰星/)).toBeVisible();
  await lab.getByRole("link", { name: "靠近黑洞" }).click();
  await lab.getByRole("link", { name: "3", exact: true }).click();
  await expect(page.getByText(/^在離黑洞中心 3 倍史瓦西半徑/)).toBeVisible();
  await context.close();
});

test("slider_change_does_not_cancel_navigation", async ({ page }) => {
  await page.goto("/time-dilation");
  const slider = page.getByRole("slider", { name: "速度" });
  await slider.press("ArrowRight");
  await expect(page).toHaveURL(/beta=/);

  // 目標頁載入的時間比滑桿寫入網址的延遲長
  await page.route(/\/moon\.data/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  const request = page.waitForRequest(/\/moon\.data/);
  await slider.press("ArrowRight");
  await page.locator('a[href^="/moon"]').first().click();
  await request;
  await expect(page).toHaveURL(/\/moon/);
  await expect(slider).toBeHidden();
});

test("slider_change_does_not_cancel_navigation_on_slow_devices", async ({ page }) => {
  await page.goto("/time-dilation");
  const slider = page.getByRole("slider", { name: "速度" });
  await slider.press("ArrowRight");
  await expect(page).toHaveURL(/beta=/);
  await page.route(/\/moon\.data/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });

  // 畫面忙碌時，寫入網址的計時會比「正在換頁」的畫面更新先到
  await slider.press("ArrowRight");
  await page.evaluate(() => {
    document.querySelector<HTMLAnchorElement>('a[href^="/moon"]')!.click();
    // 先讓換頁開始，再占用主執行緒超過寫入的延遲
    setTimeout(() => {
      const end = performance.now() + 500;
      while (performance.now() < end);
    }, 0);
  });
  await expect(page).toHaveURL(/\/moon/);
  await expect(slider).toBeHidden();
});

test("dilation_status_stays_after_returning_to_initial_value", async ({ page }) => {
  await page.goto("/time-dilation?beta=0.99");
  const slider = page.getByRole("slider", { name: "速度" });
  const status = page.getByRole("region", { name: "你的時間會差多少？" }).getByRole("status");
  await expect(status).toBeEmpty();

  await slider.press("ArrowRight");
  await expect(status).toHaveText(/^以光速的 99\.0/);
  await slider.press("ArrowLeft");
  await expect(status).toHaveText(/^以光速的 99% /);
});

for (const { path, width } of [
  { path: "/en/time-dilation?trip=galactic-center", width: 360 },
  { path: "/en/time-dilation?trip=galactic-center", width: 1280 },
  { path: "/time-dilation?mode=gravity", width: 390 },
]) {
  test(`dragging_does_not_move_slider ${path} ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    const slider = page.getByRole("slider");
    const { min, max } = await slider.evaluate((input: HTMLInputElement) => ({
      min: Number(input.min),
      max: Number(input.max),
    }));
    const tops = new Set<number>();
    for (let position = min; position <= max; position += 30) {
      await slider.fill(String(position));
      await expect(slider).toHaveValue(String(position));
      tops.add(await slider.evaluate((input) => input.getBoundingClientRect().top + scrollY));
    }
    expect([...tops]).toHaveLength(1);
  });
}
