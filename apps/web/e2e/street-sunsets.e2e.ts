import { expect, test } from "@playwright/test";

test("street_sunsets_page_answers_and_changes_year", async ({ page }) => {
  await page.goto("/sun?city=tainan");
  await page.getByRole("link", { name: "下一次懸日是哪天" }).click();
  await expect(page).toHaveURL(/\/sun\/street-sunsets\?city=tainan$/);

  const answer = page.getByTestId("next-sunset");
  await expect(answer).toContainText(/懸日.*在.+的/);
  const text = await answer.textContent();
  await expect(page.getByTestId("street-sunsets").locator("> li")).toHaveCount(16);

  // 換年份時保留城市，第一個畫面的答案不變
  await page
    .getByRole("link", { name: /^\d{4} 年$/ })
    .last()
    .click();
  await expect(page).toHaveURL(/\/sun\/street-sunsets\?city=tainan&year=\d{4}$/);
  const year = new URL(page.url()).searchParams.get("year");
  await expect(page.getByRole("heading", { name: `${year} 年的懸日` })).toBeVisible();
  await expect(answer).toHaveText(text!);
});

test.describe("沒有 JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("street_sunsets_work_without_script", async ({ page }) => {
    await page.goto("/sun/street-sunsets?year=2027");
    const first = page.getByTestId("street-sunsets").locator("> li").first();
    await expect(first).toContainText("南平路");
    await expect(first).toContainText("17:09");
    await page.getByRole("link", { name: "2028 年" }).click();
    await expect(page.getByRole("heading", { name: "2028 年的懸日" })).toBeVisible();
  });
});

test("street_sunsets_page_can_be_indexed", async ({ request }) => {
  const html = await (await request.get("/en/sun/street-sunsets?year=2030")).text();
  expect(html).toMatch(/<link[^>]*rel="canonical"[^>]*href="[^"]*\/en\/sun\/street-sunsets"/);
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/sun/street-sunsets</loc>");
  const markdown = await (await request.get("/sun/street-sunsets?year=2027&format=md")).text();
  expect(markdown).toContain("1月14日");
});
