import { expect, type Page, test } from "@playwright/test";

const getField = (page: Page) => page.getByLabel("查哪一天");
const getAnswer = (page: Page) => page.getByTestId("spot-answer");

/** 按下前後一天的按鈕；hydrate 之前沒有反應，因此重試到日期改變 */
async function goToNextDay(page: Page, expected: string) {
  await expect(async () => {
    await page.getByRole("button", { name: "後一天" }).click();
    await expect(getField(page)).toHaveValue(expected, { timeout: 1000 });
  }).toPass();
}

test("list_changes_date", async ({ page, browser, baseURL }) => {
  await page.goto("/sun/taiwan");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("台灣看日出、日落的地點");
  const answer = page.getByTestId("spots-answer");
  // 最早的地點隨季節改變，這裡只確認句型
  await expect(answer).toContainText(
    /^(今天|明天)最早看得到日出的，山上是.+，\d{2}:\d{2}；平地是.+，\d{2}:\d{2}。/,
  );
  await expect(page.getByTestId("spots-sunrise").getByRole("listitem")).toHaveCount(16);
  await expect(page.getByTestId("spots-sunset").getByRole("listitem")).toHaveCount(7);

  // 元旦捷徑：日期欄位、清單與地點的連結都跟著改變
  await page.getByRole("link", { name: /^\d{4} 元旦$/ }).click();
  await expect(page).toHaveURL(/\?date=\d{4}-01-01$/);
  // 12 月 31 日與元旦當天寫的是「明天」「今天」
  await expect(answer).toContainText(
    /^(\d{4}年1月1日|今天|明天)最早看得到日出的，山上是玉山，06:2\d；/,
  );
  await expect(getField(page)).toHaveValue(/-01-01$/);
  await expect(page.getByRole("link", { name: /^07:0\d 阿里山/ })).toHaveAttribute(
    "href",
    /^\/sun\/taiwan\/alishan\?date=\d{4}-01-01$/,
  );

  // 連按兩次後一天，不會漏掉其中一次
  await getField(page).fill("2025-06-20");
  await expect(answer).toContainText("2025年6月20日");
  await page.getByRole("button", { name: "後一天" }).dblclick();
  await expect(getField(page)).toHaveValue("2025-06-22");
  await expect(page).toHaveURL(/\?date=2025-06-22$/);
  await expect(answer).toContainText("2025年6月22日");

  await page.getByRole("link", { name: "下一次" }).click();
  await expect(page).toHaveURL(/\/sun\/taiwan$/);
  await expect(answer).toContainText(/^(今天|明天)/);

  // 網路慢時，按了元旦馬上按後一天，也是從元旦往後
  await page.route(/\.data/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  await page.getByRole("link", { name: /^\d{4} 元旦$/ }).click();
  await page.getByRole("button", { name: "後一天" }).click();
  await expect(page).toHaveURL(/\?date=\d{4}-01-02$/);
  await expect(answer).toContainText(/^(\d{4}年1月2日|明天)/);
  // 按了「下一次」馬上按後一天，是從下一次往後；先換到過去的日期，才分得出有沒有換
  await getField(page).fill("2025-06-20");
  await expect(answer).toContainText("2025年6月20日");
  await page.getByRole("link", { name: "下一次" }).click();
  const nextDate = await getField(page).inputValue();
  await page.getByRole("button", { name: "後一天" }).click();
  const dayAfter = new Date(Date.parse(nextDate) + 86_400_000).toISOString().slice(0, 10);
  await expect(page).toHaveURL(new RegExp(`\\?date=${dayAfter}$`));
  expect(nextDate).not.toBe("2025-06-20");
  // 兩次點擊只隔一瞬間，換頁狀態還沒更新時，也不會漏掉後一次
  await page.getByRole("button", { name: "後一天" }).evaluate(async (button) => {
    [...document.querySelectorAll("a")].find((link) => link.textContent === "下一次")!.click();
    await Promise.resolve();
    (button as HTMLButtonElement).click();
  });
  await expect(getField(page)).toHaveValue(dayAfter);
  await page.waitForTimeout(1500);
  await expect(page).toHaveURL(new RegExp(`\\?date=${dayAfter}$`));
  await page.unroute(/\.data/);

  // 在新分頁開啟元旦時，這一頁的日期不變
  const [popup] = await Promise.all([
    page.context().waitForEvent("page"),
    page.getByRole("link", { name: /^\d{4} 元旦$/ }).click({ modifiers: ["ControlOrMeta"] }),
  ]);
  await popup.close();
  await expect(getField(page)).toHaveValue(dayAfter);

  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }

  // 沒有 JavaScript 時以表單送出日期
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const plain = await context.newPage();
  await plain.goto("/sun/taiwan");
  await getField(plain).fill("2025-01-01");
  await plain.getByRole("button", { name: "查詢" }).click();
  await expect(plain).toHaveURL(/\?date=2025-01-01$/);
  await expect(plain.getByTestId("spots-answer")).toContainText("2025年1月1日");
  await context.close();
});

test("spot_page_works", async ({ page }) => {
  await page.goto("/sun/taiwan?date=2025-01-01");
  await page.getByRole("link", { name: /^\d{2}:\d{2} 阿里山/ }).click();
  await expect(page).toHaveURL(/\/sun\/taiwan\/alishan\?date=2025-01-01$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "阿里山 2025年1月1日幾點看得到日出？",
  );
  await expect(getAnswer(page)).toContainText(
    /看得到太陽 ?07:0[56] ?東南方 11[78] 度，玉山南峰旁邊/,
  );
  await expect(page.getByRole("img", { name: /^從祝山觀日平台看過去的天際線/ })).toBeVisible();
  await expect(
    page.getByRole("table", { name: "阿里山 2025 年的日出時刻" }).getByRole("row"),
  ).toHaveCount(13);

  await goToNextDay(page, "2025-01-02");
  await expect(page).toHaveURL(/\?date=2025-01-02$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("2025年1月2日");

  // 換地點時保留選擇的日期
  await page.getByRole("link", { name: /^下一個/ }).click();
  await expect(page).toHaveURL(/\/sun\/taiwan\/hehuanshan\?date=2025-01-02$/);
  // 網址比畫面早一點改變，等畫面換好再點，才不會點到上一頁的連結
  await expect(page.getByRole("heading", { level: 1 })).toContainText("合歡山");
  await expect(page.getByRole("link", { name: "看所有地點" })).toHaveAttribute(
    "href",
    "/sun/taiwan?date=2025-01-02",
  );
  await page.getByRole("link", { name: /^上一個/ }).click();
  await expect(page).toHaveURL(/\/sun\/taiwan\/alishan\?date=2025-01-02$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("阿里山");

  // 下一次：網址不留日期
  await page.getByRole("button", { name: "下一次" }).click();
  await expect(page).toHaveURL(/\/sun\/taiwan\/alishan$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /^阿里山(今天|明天)幾點看得到日出？$/,
  );

  await page.getByRole("link", { name: /^下一個/ }).click();
  await expect(page).toHaveURL(/\/sun\/taiwan\/hehuanshan$/);
  await page.getByRole("link", { name: "看所有地點" }).click();
  await expect(page).toHaveURL(/\/sun\/taiwan$/);

  // 最窄的手機放得下圖上的文字
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ["/sun/taiwan/sun-moon-lake?date=2027-01-01", "/en/sun/taiwan/waiao"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320);
  }
});

test("new_year_answer_and_ludao_use_the_calculated_times", async ({ page }) => {
  await page.goto("/sun/taiwan");
  const faq = page.getByRole("region", { name: "常見問題" });
  await expect(faq).toContainText(/\d{4} 年元旦最早的，山上是玉山，06:27；平地是蘭嶼，06:32；/);
  await expect(faq.getByRole("link", { name: "中央氣象署的全年時刻表" })).toBeVisible();

  // 綠島以不必購票的草原計算，不是溫泉
  await page.goto("/sun/taiwan/ludao?date=2027-01-01");
  await expect(getAnswer(page)).toContainText("06:33");
  await expect(page.getByRole("main")).toContainText("帆船鼻大草原");
  await expect(page.getByRole("main")).not.toContainText("朝日溫泉");
});

test("day_names_change_after_midnight", async ({ page }) => {
  await page.clock.install();
  await page.goto("/sun/taiwan/alishan");
  const heading = page.getByRole("heading", { level: 1 });
  const before = (await heading.textContent())!;
  expect(before).toMatch(/^阿里山(今天|明天)/);

  // 等頁面可以操作，計時才會開始
  await expect(async () => {
    await page.clock.fastForward("24:00:00");
    await expect(heading).not.toHaveText(before, { timeout: 500 });
  }).toPass();
  // 過了一天，明天變成今天，今天變成日期
  await expect(heading).toHaveText(
    before.startsWith("阿里山明天") ? /^阿里山今天/ : /^阿里山 \d{4}年/,
  );
});

test("skyline_texts_do_not_overlap", async ({ page }) => {
  for (const path of [
    "/sun/taiwan/hehuanshan?date=2027-01-01",
    "/en/sun/taiwan/hehuanshan?date=2027-01-01",
    "/sun/taiwan/alishan?date=2027-02-15",
    "/sun/taiwan/sun-moon-lake?date=2027-03-20",
    "/en/sun/taiwan/datunshan?date=2027-03-15",
  ]) {
    await page.goto(path);
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const problems = await page.getByTestId("skyline").evaluate(async (figure) => {
        await document.fonts.ready;
        const frame = figure.getBoundingClientRect();
        const texts = [...figure.querySelectorAll("span")].map((element) => ({
          text: element.textContent,
          box: element.getBoundingClientRect(),
        }));
        const isOutside = ({ box }: (typeof texts)[number]) =>
          box.left < frame.left || box.right > frame.right || box.bottom > frame.bottom;
        const outside = texts.filter(isOutside).map(({ text }) => `${text} 超出圖`);
        const overlaps = texts.flatMap(({ text, box: a }, index) =>
          texts
            .slice(index + 1)
            .filter(
              ({ box: b }) =>
                a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom,
            )
            .map((other) => `${text} 和 ${other.text} 重疊`),
        );
        return [...outside, ...overlaps];
      });
      expect(problems, `${path} ${width}px`).toEqual([]);
    }
  }
});

test("unknown_spot_is_not_found", async ({ request }) => {
  expect((await request.get("/sun/taiwan/atlantis")).status()).toBe(404);
  expect((await request.get("/en/sun/taiwan/gaomei")).status()).toBe(200);
});

test("sun_page_links_to_spots", async ({ page }) => {
  const link = page.getByRole("link", { name: "台灣看日出、日落的地點，幾點看得到太陽" });

  await page.goto("/sun?city=tainan&date=2025-06-21");
  await link.click();
  await expect(page).toHaveURL(/\/sun\/taiwan\?date=2025-06-21&city=tainan$/);
  await expect(page.getByTestId("spots-answer")).toContainText("2025年6月21日");

  // 今天不帶日期，改用下一次；其他國家的城市沒有這個連結
  await page.goto("/sun");
  await expect(link).toHaveAttribute("href", "/sun/taiwan");
  await page.goto("/sun?city=london");
  await expect(link).toHaveCount(0);
});

test("spot_page_is_available_in_english_and_markdown", async ({ request }) => {
  // 用過去的日期，接近今天時標題會寫「今天」「明天」
  const html = await (await request.get("/en/sun/taiwan/alishan?date=2025-01-01")).text();
  expect(html).toContain("When does the Sun appear at Alishan on January 1, 2025?");
  expect(html).toMatch(/<link[^>]*rel="canonical"[^>]*href="[^"]*\/en\/sun\/taiwan\/alishan"/);
  expect(html).toContain("<title>Alishan sunrise time: when you can see the Sun today");

  const markdown = await (
    await request.get("/sun/taiwan/alishan?date=2025-01-01&format=md")
  ).text();
  expect(markdown).toMatch(/看得到太陽\n\* 07:05/);
  expect(markdown).toMatch(/\| 1月 *\| 07:05 *\|/);
});

test("date_links_and_quick_clicks_do_not_fight", async ({ page }) => {
  // 網路慢時，前一次換頁還沒完成就有下一個動作
  await page.route(/\.data/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  const nextDay = page.getByRole("button", { name: "後一天" });
  const clickLinkThenNextDay = () =>
    nextDay.evaluate(async (button) => {
      [...document.querySelectorAll("a")].find((link) => link.textContent === "下一次")!.click();
      await Promise.resolve();
      (button as HTMLButtonElement).click();
    });

  await page.goto("/sun/taiwan");
  const nextDate = await getField(page).inputValue();
  const dayAfter = new Date(Date.parse(nextDate) + 86_400_000).toISOString().slice(0, 10);

  // 網址寫著的日期剛好就是下一次時，連結只拿掉日期，後一次點擊仍要算
  // 尚未 hydrate 時選的日期不會寫入網址，因此重試到網址改變為止
  await expect(async () => {
    await getField(page).fill("2025-06-20");
    await getField(page).fill(nextDate);
    await expect(page).toHaveURL(`/sun/taiwan?date=${nextDate}`, { timeout: 2000 });
  }).toPass();
  await clickLinkThenNextDay();
  await expect(getField(page)).toHaveValue(dayAfter);
  await page.waitForTimeout(1500);
  await expect(getField(page)).toHaveValue(dayAfter);
  await expect(page).toHaveURL(new RegExp(`\\?date=${dayAfter}$`));

  // 連結還沒載入完就按上一頁，以上一頁為準
  await getField(page).fill("2025-06-20");
  await expect(page).toHaveURL(/\?date=2025-06-20$/);
  await expect(page.getByTestId("spots-answer")).toContainText("2025年6月20日");
  await page.getByRole("link", { name: /^\d{4} 元旦$/ }).click();
  await expect(page).toHaveURL(/-01-01$/);
  await clickLinkThenNextDay();
  await page.goBack();
  await page.waitForTimeout(1500);
  await expect(page).toHaveURL(/\?date=2025-06-20$/);
  await expect(getField(page)).toHaveValue("2025-06-20");
});
