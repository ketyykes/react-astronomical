import { expect, test, type Page } from "@playwright/test";

/** 取得區塊內的範例，以標示的名稱區分 */
function getExample(page: Page, section: string, name: string) {
  return page
    .getByRole("region", { name: section, exact: true })
    .getByRole("figure", { name })
    .locator("code");
}

/** 從 curl 範例取出網址與標頭，讓測試實際執行範例 */
function parseCurl(command: string) {
  const [, url] = command.match(/"(https?:[^"]+)"/) ?? [];
  const [, name, value] = command.match(/-H "([^:]+): ([^"]+)"/) ?? [];
  const headers: Record<string, string> = name ? { [name]: value } : {};
  return { url, headers };
}

test("developers_page_has_examples", async ({ page, request, baseURL }) => {
  await page.goto("/developers");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("給開發者與 AI");
  await expect(page.getByRole("main")).toContainText("不需要金鑰");

  // API：照著範例請求，得到頁面上節錄的結構
  const api = parseCurl(await getExample(page, "JSON API", "用 curl 取得今晚天空").innerText());
  expect(api.url).toBe(`${baseURL}/api/v1/tonight?city=taipei&lang=zh-TW`);
  const { data, meta } = await (await request.get(api.url)).json();
  const excerpt = JSON.parse(await getExample(page, "JSON API", "回應節錄").innerText());
  expect(data).toMatchObject(excerpt.data);
  expect(excerpt.meta).toEqual({ ...meta, generatedAt: expect.any(String) });

  // 端點表列出每個端點與對應的網頁
  const { paths } = await (await request.get("/openapi.json")).json();
  const endpoints = page.getByRole("region", { name: "端點" }).getByRole("listitem");
  await expect(endpoints).toHaveCount(Object.keys(paths).length);
  for (const [path, { get }] of Object.entries<any>(paths)) {
    const endpoint = endpoints.filter({
      has: page.getByRole("link", { name: path, exact: true }),
    });
    for (const { name } of get.parameters) {
      await expect(endpoint, path).toContainText(name);
    }
    const links = endpoint.getByRole("link");
    await expect(links, path).toHaveCount(2);
    // 有必填參數的端點附上範例值，連結才打得開
    const href = (await links.first().getAttribute("href"))!;
    for (const { name } of get.parameters.filter((parameter: any) => parameter.required)) {
      expect(href, path).toContain(`${name}=`);
    }
  }
  const birthdayLink = endpoints.getByRole("link", { name: "/api/v1/birthday", exact: true });
  expect((await request.get((await birthdayLink.getAttribute("href"))!)).status()).toBe(200);

  // 錯誤範例與實際回應相同
  const error = await request.get("/api/v1/tonight?location=tokyo");
  expect(JSON.parse(await getExample(page, "回應格式", "400 錯誤").innerText())).toEqual(
    await error.json(),
  );

  // Markdown：網址參數與標頭兩種方式都可用
  for (const name of ["用網址參數", "用 Accept 標頭"]) {
    const { url, headers } = parseCurl(await getExample(page, "Markdown", name).innerText());
    const response = await request.get(url, { headers });
    expect(response.headers()["content-type"], name).toBe("text/markdown; charset=utf-8");
  }

  // MCP：連線網址與用戶端設定
  const mcpUrl = `${baseURL}/mcp`;
  await expect(getExample(page, "MCP", "連線網址")).toHaveText(mcpUrl);
  await expect(getExample(page, "MCP", "Claude Code")).toHaveText(
    `claude mcp add --transport http skywell ${mcpUrl}`,
  );
  const config = JSON.parse(await getExample(page, "MCP", "VS Code").innerText());
  expect(config.mcpServers.skywell).toMatchObject({ type: "http", url: mcpUrl });

  // 行事曆
  const calendar = await request.get(await getExample(page, "行事曆", "訂閱網址").innerText());
  expect(calendar.headers()["content-type"]).toContain("text/calendar");
});

test("english_developers_page_links_to_english_data", async ({ page, baseURL }) => {
  await page.goto("/en/developers");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("For developers and AI");
  await expect(getExample(page, "JSON API", "Tonight's sky with curl")).toContainText(
    `${baseURL}/api/v1/tonight?city=taipei&lang=en`,
  );
  const endpoints = page.getByRole("region", { name: "Endpoints" });
  await expect(endpoints.getByRole("link", { name: "Eclipses", exact: true })).toHaveAttribute(
    "href",
    "/en/eclipses",
  );
});

test("copy_button_copies_example", async ({ page, context, baseURL }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/developers");

  await page.getByRole("button", { name: "複製 連線網址" }).click();

  await expect(page.getByRole("status").filter({ hasText: "已複製" })).toHaveCount(1);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL}/mcp`);
});

test("footer_links_to_developers_page", async ({ page }) => {
  await page.goto("/en");

  await page.getByRole("contentinfo").getByRole("link", { name: "For developers and AI" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("For developers and AI");
  await expect(
    page.getByRole("banner").getByRole("link", { name: "For developers and AI" }),
  ).toHaveCount(0);
});

test("developers_page_fits_small_screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });

  for (const path of ["/developers", "/en/developers"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(scrollWidth, path).toBeLessThanOrEqual(innerWidth);
  }
});

test.describe("沒有 JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("examples_are_readable_without_javascript", async ({ page, baseURL }) => {
    await page.goto("/developers");

    await expect(getExample(page, "MCP", "連線網址")).toHaveText(`${baseURL}/mcp`);
    await expect(page.getByRole("main").getByRole("button")).toHaveCount(0);
  });
});
