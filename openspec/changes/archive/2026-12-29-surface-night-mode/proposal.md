# Proposal: surface-night-mode

## Why

夜視紅光是給已經在戶外、眼睛適應黑暗的人用的，入口卻是右上角一個沒有文字的太陽圖示，打開後夜視是第 4 個選項，按鈕與選項都只有 32px 高、選項字 12px。最需要它的時候最難找到。

這次一併修正兩個常常會遇到的小錯：桌機主選單滑過展開後再點會關掉；點左上角的標誌會把觀測城市變回台北。

## What Changes

- 天色夠暗後，首頁在星圖之前顯示「切到夜視（紅光）」按鈕，高 44px；夜視模式中變成「關閉夜視」，按下後回到原本的主題
- 漢堡選單最上方放同一顆按鈕，手機上每一頁、任何時刻都能切換
- 主題選單的選項加大到 44px 高、16px 字；頁首語言與主題按鈕的點擊範圍加大到 44px
- 夜視模式使用自己的圖示，不再和暗色共用月亮
- 夜視模式宣告深紅色的瀏覽器介面，支援的瀏覽器會把網址列也變暗
- 桌機主選單由滑過展開時，第一次點擊不再關閉它
- 點標誌回首頁時保留觀測城市

不會自動切換到夜視模式。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `site-shell`: 新增夜視模式的入口；主題選單的大小、圖示與瀏覽器介面顏色；主導覽滑過後點擊的行為；品牌連結保留觀測城市

## Impact

- 程式碼：`main-nav.tsx`、`mobile-nav.tsx`、`site-header.tsx`、`theme-toggle.tsx`、`language-switcher.tsx`、`root.tsx` 與首頁；新增一個共用按鈕與一個 hook；中英文共用文字各加兩句
- 設計系統：`DESIGN.md` 的按鈕說明，以及它的衍生檔 `.impeccable/design.json`
- 瀏覽器儲存空間：localStorage 多一個項目，記住切到夜視前的主題，關閉夜視後清除
- 測試：`theme`、`navigation`、`shell` 與 `home` 的 e2e
- 相依套件：無新增
- 不影響：夜視模式的配色、公開 API 與 MCP
