import { expect, type Page } from "@playwright/test";

/**
 * 確認目前頁面在導覽的位置：頁首標示的分類，與頁尾索引標示的頁面；不屬於任何分類時傳入 null。
 * 都由伺服器輸出，不必展開選單
 */
export async function expectSection(page: Page, category: string | null, name: string | null) {
  const marked = [
    [page.getByRole("banner").locator("nav [aria-current]"), category],
    [page.getByRole("contentinfo").locator("nav [aria-current]"), name],
  ] as const;
  for (const [items, text] of marked) {
    await expect(items).toHaveText(text === null ? [] : [text]);
  }
}
