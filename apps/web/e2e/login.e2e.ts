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
  await page.getByRole("button", { name: "註冊", exact: true }).click();

  await expect(page.getByText("姓名至少需要 2 個字")).toBeVisible();
  await expect(page.getByText("電子郵件格式不正確")).toBeVisible();
  await expect(page.getByText("密碼至少需要 8 個字元")).toBeVisible();
});

test("可以從註冊切換到登入表單", async ({ page }) => {
  await page.getByRole("button", { name: "已經有帳號？立即登入" }).click();

  await expect(page.getByRole("heading", { name: "歡迎回來" })).toBeVisible();
  await expect(page.getByLabel("姓名")).toHaveCount(0);
});

test("登入頁有套用 Tailwind 樣式", async ({ page }) => {
  // 路由資料夾若被 .gitignore 忽略，Tailwind 會掃不到裡面的 class
  await expect(page.getByRole("heading", { name: "建立帳號" })).toHaveCSS("font-size", "30px");
});
