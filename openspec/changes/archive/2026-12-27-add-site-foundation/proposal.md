# Proposal: add-site-foundation

## Why

網站目前只有 Hello World，沒有任何可看的頁面，也沒有設計語言可供後續功能沿用。流量最大的天文工具站（例如 timeanddate.com）靠的是「可計算、每天都有人需要」的實用資訊，因此第一步先做出每天都會變的「今晚天空」首頁，並把設計系統、版面框架與搜尋／AI 引擎可讀的基礎一次打好。

## What Changes

- 新增品牌「觀天 Skywell」（取自「坐井觀天」）與取材自印刷星圖集的設計系統，包含亮色、暗色兩套配色
- 新增全站框架：頁首（品牌、主題切換、語言切換）、頁尾（資料來源）、跳至主要內容連結；404 頁也保留框架
- 首頁從 Hello World 改為「今晚天空」：依所選城市即時計算的星圖、日月時刻、月相，以及今晚看得到的行星
- 新增觀測城市選擇，以網址參數 `?city=` 表示，可分享、不需 JavaScript 也能使用
- 新增搜尋與 AI 引擎可讀的基礎：canonical、hreflang、Open Graph、JSON-LD、`sitemap.xml`、`robots.txt`、`llms.txt`
- 讓單元測試能解析 `@/` 路徑別名

## Capabilities

### New Capabilities

- `site-shell`: 全站版面框架、亮色與暗色主題、語言切換與錯誤頁
- `observing-city`: 觀測城市清單與選擇方式
- `tonight-sky`: 首頁的即時星圖、日月時刻、月相與可見行星
- `search-discovery`: 搜尋引擎與 AI 引擎所需的中繼資料與探索檔案

### Modified Capabilities

（無，`openspec/specs/` 目前沒有既有規格）

## Impact

- 程式碼：`apps/web`（路由、元件、語系檔、`src/lib`）、`packages/ui/src/styles/globals.css`、根目錄 `vite.config.ts`
- 相依套件：`astronomy-engine`（MIT，只在伺服器端執行）、`@fontsource/b612`（OFL-1.1）
- 資料：從 d3-celestial（BSD-3-Clause）轉出精簡星表，隨 repo 提交並標示來源
- 測試：既有的 `e2e/i18n.e2e.ts` 檢查 Hello World 文字，需要改為新首頁內容
- 不影響：Better Auth、登入頁與 dashboard 的行為、部署設定、後端 API
