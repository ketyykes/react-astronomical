import type { Page } from "@playwright/test";

/** 頁面載入前執行，累計不是由操作造成的版面位移 */
export const TRACK_LAYOUT_SHIFT = `
  window.layoutShift = 0;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (!entry.hadRecentInput) window.layoutShift += entry.value;
    }
  }).observe({ type: "layout-shift", buffered: true });
`;

/** 等畫面穩定後讀取累計的版面位移 */
export async function getLayoutShift(page: Page): Promise<number> {
  await page.waitForTimeout(500);
  return page.evaluate(() => (window as unknown as { layoutShift: number }).layoutShift);
}
