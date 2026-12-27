import { expect, test } from "@playwright/test";

test("wormhole_html_has_definition_and_image", async ({ request, baseURL }) => {
  for (const [path, definition] of [
    ["/wormhole", "蟲洞是連接兩個不同地方的時空通道"],
    ["/en/wormhole", "A wormhole is a tunnel through spacetime"],
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    expect(html).toContain(definition);
    expect(html).toMatch(/<img[^>]*src="\/wormhole\.webp"/);
    expect(html).toContain(`<link rel="canonical" href="${baseURL}${path}"/>`);
  }

  const image = await request.get("/wormhole.webp");
  expect(image.headers()["content-type"]).toBe("image/webp");
  expect((await image.body()).length).toBeLessThan(80_000);
});

test("wormhole_faq_states_no_evidence", async ({ page }) => {
  for (const [path, section, question, statement] of [
    ["/wormhole", "常見問題", "蟲洞真的存在嗎？", /^[^。]*沒有任何觀測證據/],
    ["/en/wormhole", "Common questions", "Do wormholes exist?", /^[^.]*no observational evidence/],
  ] as const) {
    await page.goto(path);
    const faq = page.getByRole("region", { name: section });
    const answer = faq
      .getByRole("heading", { name: question })
      .locator("xpath=following-sibling::p[1]");
    await expect(answer).toHaveText(statement);
    await expect(answer.getByRole("link").first()).toBeVisible();
  }
});
