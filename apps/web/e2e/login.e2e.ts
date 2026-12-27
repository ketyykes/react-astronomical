import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // 模擬未登入狀態，不需要啟動後端
  await page.route("**/api/auth/get-session", (route) =>
    route.fulfill({
      json: null,
      headers: {
        "access-control-allow-origin": route.request().headers().origin ?? "*",
        "access-control-allow-credentials": "true",
      },
    }),
  );
  await page.goto("/login");
});

test("註冊表單空白送出時顯示驗證錯誤", async ({ page }) => {
  await page.getByRole("button", { name: "Sign Up", exact: true }).click();

  await expect(page.getByText("Name must be at least 2 characters")).toBeVisible();
  await expect(page.getByText("Invalid email address")).toBeVisible();
  await expect(page.getByText("Password must be at least 8 characters")).toBeVisible();
});

test("可以從註冊切換到登入表單", async ({ page }) => {
  await page.getByRole("button", { name: "Already have an account? Sign In" }).click();

  await expect(page.getByRole("heading", { name: "Welcome Back" })).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveCount(0);
});
