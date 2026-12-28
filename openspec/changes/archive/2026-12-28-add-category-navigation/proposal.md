# Proposal: add-category-navigation

## Why

網站已有 29 個公開頁面，頁首卻只放得下 11 個連結，其餘 18 頁要從其他頁面的內文才找得到。手機上連這 11 個也超出畫面，要左右滑才看得到後面的「發射」「探測器」「火星」。

## What Changes

- 頁首改成 5 個分類：今晚觀星、天象、星球、太空任務、宇宙實驗室；展開後列出該類的每一頁與一句說明
- 小螢幕改用漢堡選單，從側邊滑出，一次看到所有分類與頁面
- 頁尾加上全部頁面的分類索引，沒有 JavaScript 時也到得了每一頁
- 分類、順序與名稱只在一處登錄，頁首、漢堡選單與頁尾共用；新增公開頁面而忘記分類時，測試會失敗

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `site-shell`: 主導覽改為分類選單，新增小螢幕選單與頁尾的頁面索引

## Impact

- 程式碼：`apps/web/src/components/{main-nav,site-header,site-footer}.tsx`、新增漢堡選單元件、`apps/web/src/lib/navigation.ts`、`common.ts` 的中英文字
- 共用元件：`packages/ui` 新增 shadcn 的 `navigation-menu` 與 `sheet`
- 測試：10 個 e2e 檔案以「主要導覽」裡的連結判斷目前單元，需要改寫
- 相依套件：無新增；兩個元件都使用已安裝的 `@base-ui/react`
- 不影響：網址、頁面內容、Markdown 版、API 與 MCP
