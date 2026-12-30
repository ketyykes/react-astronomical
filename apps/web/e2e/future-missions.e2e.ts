import { expect, test } from "@playwright/test";

test("future_missions_are_listed_on_four_pages", async ({ page }) => {
  for (const [path, title, mission] of [
    ["/moon-landings", "接下來誰要去月球？", "阿提米絲三號"],
    ["/mars", "接下來誰要去火星？", "天問三號"],
    ["/probes", "接下來幾年的深空任務", "蜻蜓號"],
    ["/en/moon-landings", "Who is going to the Moon next?", "Artemis III"],
  ] as const) {
    await page.goto(path);
    const section = page.getByRole("region", { name: title });
    await expect(section.getByRole("heading", { name: mission, exact: true })).toBeVisible();
    const items = await section.getByRole("listitem").count();
    expect(items, path).toBeGreaterThanOrEqual(3);
    await expect(section.getByRole("listitem").getByRole("link")).toHaveCount(items);
  }
  await page.goto("/moon-landings");
  await expect(
    page.getByRole("region", { name: "接下來誰要去月球？" }).getByRole("listitem"),
  ).toContainText([/這次不登月/]);

  await page.goto("/launches?city=tokyo");
  const highlights = page.getByRole("region", { name: "未來幾年的重要任務" });
  await expect(highlights.getByRole("listitem")).not.toHaveCount(0);
  await highlights.getByRole("link", { name: "更多去月球的任務" }).click();
  await expect(page).toHaveURL("/moon-landings?city=tokyo");
});
