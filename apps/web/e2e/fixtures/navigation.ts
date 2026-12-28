import type { Page } from "@playwright/test";

/**
 * 目前頁面在主導覽的位置：頁首標示的分類，與頁尾索引裡標示的頁面。
 * 都由伺服器輸出，不必展開選單
 */
export async function getSection(page: Page) {
  const category = page.getByRole("banner").locator("nav [aria-current]");
  const current = page.getByRole("contentinfo").locator("nav [aria-current=page]");
  const getText = async (items: typeof category) => {
    const texts = await items.allInnerTexts();
    if (texts.length > 1) throw new Error(`標示了 ${texts.length} 項：${texts.join("、")}`);
    return texts[0]?.trim() ?? null;
  };
  return { category: await getText(category), page: await getText(current) };
}
