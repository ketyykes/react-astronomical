import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

import { expect, test as base, type Frame, type Page } from "@playwright/test";

/** 另一個網域的空白網頁，用來嵌入小工具；setBody 決定網頁內容 */
const test = base.extend<{ host: { url: string; setBody: (html: string) => void } }>({
  // eslint-disable-next-line no-empty-pattern
  host: async ({}, use) => {
    let body = "";
    const server = createServer((_, response) => {
      response.setHeader("Content-Type", "text/html; charset=utf-8");
      response.end(`<!doctype html><title>別人的網站</title><body style="margin:0">${body}`);
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    await use({ url: `http://127.0.0.1:${port}/`, setBody: (html) => (body = html) });
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  },
});

function getCode(page: Page, name = "HTML") {
  return page.getByRole("figure", { name }).locator("code");
}

/** 小工具的捲動範圍、底色，以及兩種文字顏色與底色的對比 */
function inspect(frame: Frame) {
  return frame.evaluate(() => {
    const context = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true })!;
    const luminance = (color: string) => {
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = Array.from(context.getImageData(0, 0, 1, 1).data, (channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const background = luminance(getComputedStyle(document.body).backgroundColor);
    const contrasts = [...document.querySelectorAll("p, h1, footer a, footer span")].map((text) => {
      const color = luminance(getComputedStyle(text).color);
      const [dark, light] = [color, background].sort((a, b) => a - b);
      return (light + 0.05) / (dark + 0.05);
    });
    const { scrollWidth, scrollHeight } = document.documentElement;
    return {
      fits: scrollWidth <= innerWidth && scrollHeight <= innerHeight,
      isDark: background < 0.2,
      contrast: Math.min(...contrasts),
      linkHeight: Math.min(
        ...[...document.querySelectorAll("a")].map((link) => link.getBoundingClientRect().height),
      ),
    };
  });
}

test("widgets_fit_narrow_and_wide_frames", async ({ page, host, baseURL }) => {
  await page.setViewportSize({ width: 700, height: 900 });

  for (const path of ["/embed/moon", "/embed/events", "/en/embed/moon", "/en/embed/events"]) {
    // 高度取自說明頁提供的程式碼
    const [prefix, widget] = path.split("/embed/");
    await page.goto(`${prefix}/widgets?widget=${widget}&city=los-angeles`);
    const code = await getCode(page).innerText();

    for (const [theme, colorScheme, isDark] of [
      ["auto", "light", false],
      ["auto", "dark", true],
      ["light", "dark", false],
      ["dark", "light", true],
    ] as const) {
      await page.emulateMedia({ colorScheme });
      host.setBody(
        [200, 260, 300, 420, 480, 600]
          .map((width) => `<div style="width:${width}px">${code}</div>`)
          .join("")
          .replaceAll("theme=auto", `theme=${theme}`)
          .replaceAll("lazy", "eager"),
      );
      await page.goto(host.url);
      const frames = page.frames().slice(1);
      expect(frames).toHaveLength(6);

      for (const frame of frames) {
        const name = `${frame.url()} ${colorScheme} ${await frame.evaluate(() => innerWidth)}`;
        expect(new URL(frame.url()).origin, name).toBe(baseURL);
        // 當天的內容可能剛好很短；七月底會有兩場名稱很長的流星雨，換成那時的長度再量
        await frame.evaluate(
          (names) => {
            const elements = [...document.querySelectorAll("li .name")];
            // 已經是七月底時，直接量當天的內容
            if (elements.some((element) => element.textContent === names)) return;
            for (const element of elements.slice(0, 2)) element.textContent = names;
          },
          prefix === "/en" ? "Southern Delta Aquariids meteor shower" : "寶瓶座 δ 南支流星雨",
        );
        const result = await inspect(frame);
        expect(result, name).toMatchObject({ fits: true, isDark });
        expect(result.contrast, name).toBeGreaterThan(4.5);
        expect(result.linkHeight, name).toBeGreaterThanOrEqual(32);
      }
    }
  }
});

test("widget_code_can_be_copied_and_used", async ({ page, context, host, baseURL }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
  await page.goto("/widgets");
  const preview = page.locator("main iframe");
  await expect(preview).toHaveAttribute("title", "今天的月相");
  await expect(preview).toHaveAttribute("src", `${baseURL}/embed/moon?city=taipei&theme=auto`);

  // hydration 完成後才有複製按鈕；在那之前換城市不會自動送出
  await expect(page.getByRole("button", { name: "複製 HTML" })).toBeVisible();

  // 每次選擇後，預覽、程式碼與網址都跟著變
  const content = page.getByRole("navigation", { name: "內容" });
  await content.getByRole("link", { name: "天象" }).click();
  await expect(getCode(page)).toContainText("/embed/events?city=taipei&amp;theme=auto");
  await expect(content.getByRole("link", { name: "天象" })).toHaveAttribute("aria-current", "true");
  await page.getByRole("combobox", { name: "觀測城市" }).selectOption("tokyo");
  await expect(getCode(page)).toContainText("/embed/events?city=tokyo&amp;theme=auto");
  await page.getByRole("navigation", { name: "亮暗" }).getByRole("link", { name: "暗色" }).click();
  await expect(getCode(page)).toContainText("/embed/events?city=tokyo&amp;theme=dark");
  await expect(preview).toHaveAttribute("src", `${baseURL}/embed/events?city=tokyo&theme=dark`);
  await expect(preview.contentFrame().getByRole("listitem")).toHaveCount(3);
  await expect(preview.contentFrame().locator("footer")).toContainText("東京");

  // 換選項不會在瀏覽紀錄多留預覽框的紀錄，按一次上一頁就回到前一個選項
  await page.goBack();
  await expect(getCode(page)).toContainText("theme=auto");
  await page.goForward();
  await expect(getCode(page)).toContainText("theme=dark");
  const text = await preview.contentFrame().locator("body").innerText();

  await page.getByRole("button", { name: "複製 HTML" }).click();
  await expect(page.getByRole("status").filter({ hasText: "已複製" })).toHaveCount(1);
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(await getCode(page).innerText());

  // 貼到另一個網站，內容與預覽相同
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  host.setBody(copied);
  await page.goto(host.url);
  const embedded = page.locator("iframe");
  await expect(embedded).toHaveAttribute("title", "接下來的天象");
  await expect(embedded).toHaveAttribute("loading", "lazy");
  await expect(embedded.contentFrame().getByRole("listitem")).toHaveCount(3);
  expect(await embedded.contentFrame().locator("body").innerText()).toBe(text);
  await page.waitForLoadState("networkidle");
  expect(requests.filter((url) => url.startsWith(baseURL!))).toEqual([
    `${baseURL}/embed/events?city=tokyo&theme=dark`,
  ]);
  expect(await context.cookies()).toEqual([]);

  // 連結在新分頁開啟本站，並帶上城市
  const [opened] = await Promise.all([
    context.waitForEvent("page"),
    embedded.contentFrame().getByRole("link", { name: "觀天 Skywell" }).click(),
  ]);
  await expect(opened.getByRole("heading", { level: 1 })).toContainText("東京");
  await expect(page).toHaveURL(host.url);
});

test("widget_page_is_linked_and_indexed", async ({ page, request, baseURL }) => {
  await page.goto("/moon?city=tokyo");
  await page.getByRole("contentinfo").getByRole("link", { name: "網站小工具" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("網站小工具");
  await expect(page).toHaveURL("/widgets?city=tokyo");
  await expect(page).toHaveTitle("天文小工具：把月相與天象免費嵌入你的網站");
  await expect(getCode(page)).toContainText("city=tokyo");

  await page.goto("/en/developers");
  await page.getByRole("main").getByRole("link", { name: "widgets page" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Widgets for your website");
  await expect(page).toHaveTitle("Free Moon phase and sky event widgets for your website");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /no sign-up/);
  await expect(getCode(page)).toContainText(`${baseURL}/en/embed/moon?`);

  const sitemap = await (await request.get("/sitemap.xml")).text();
  const llms = await (await request.get("/llms.txt")).text();
  for (const path of ["/widgets", "/en/widgets"]) {
    expect(sitemap).toContain(`<loc>${baseURL}${path}</loc>`);
    expect(llms).toContain(`](${baseURL}${path}): `);
  }
  expect(sitemap).not.toContain("/embed/");
  // robots.txt 不可阻擋小工具，搜尋引擎才看得到 noindex
  expect(await (await request.get("/robots.txt")).text()).not.toContain("embed");
});

test("widget_page_fits_small_screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });

  for (const path of ["/widgets", "/en/widgets?widget=events&city=los-angeles"]) {
    await page.goto(path);
    await expect(page.locator("main iframe")).toBeVisible();
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(scrollWidth, path).toBeLessThanOrEqual(innerWidth);
  }
});

test.describe("沒有 JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("widget_page_works_without_javascript", async ({ page, baseURL }) => {
    await page.goto("/widgets");
    await expect(getCode(page)).toContainText(
      `src="${baseURL}/embed/moon?city=taipei&amp;theme=auto"`,
    );
    const preview = page.locator("main iframe");
    await expect(preview.contentFrame().getByRole("link").first()).toContainText("照亮");
    await expect(page.getByRole("button", { name: /複製/ })).toHaveCount(0);

    // 用連結與表單換選項
    await page.getByRole("link", { name: "天象", exact: true }).click();
    await page.getByRole("link", { name: "亮色" }).click();
    await page.getByRole("combobox", { name: "觀測城市" }).selectOption("sydney");
    await page.getByRole("button", { name: "更新" }).click();
    await expect(getCode(page)).toContainText("/embed/events?city=sydney&amp;theme=light");
    await expect(preview.contentFrame().getByRole("listitem")).toHaveCount(3);
  });
});
