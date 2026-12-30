# Proposal: add-moon-near-planets

## Why

抬頭看到月亮旁邊有一顆很亮的星，是大家最常問「那是什麼」的時候，站上卻沒有任何一頁回答：月相頁只講月亮，行星頁只講行星。用月亮找行星也是最簡單的方法，不必認得星座。

同類網站有專頁，例如 [Star Walk](https://starwalk.space/en/news/moon-in-conjunction-with-mars-venus-saturn-jupiter) 每個月列出月亮靠近哪些行星，標題就是「What Planet Is Next to the Moon Tonight」。這類關鍵字的搜尋量查不到公開數字，台灣的也查不到。

## What Changes

- 月相頁：選的那天晚上，月亮旁邊有肉眼看得到的行星或亮星時，寫出是哪一顆、在月亮的哪一邊、相距多遠、幾點最靠近；沒有時也說沒有
- 行星頁：新增「接下來月亮靠近哪顆行星」，列出日期、時刻、相距幾度，連到那一刻的星圖
- 首頁預告、整年天象與行事曆訂閱：加入靠得特別近的幾次
- 常見問題：月亮旁邊那顆很亮的星是什麼、靠近是真的靠近嗎
- 公開 API 與 MCP 提供相同的資料

## Capabilities

### New Capabilities

- `moon-near-planets`: 月亮旁邊的行星與亮星

### Modified Capabilities

- `event-calendar`: 加入月亮靠近行星
- `year-calendar`: 加入月亮靠近行星

## Impact

- 程式碼：新增計算與 2026 到 2035 年的時刻資料；月相頁、行星頁、首頁預告、整年天象、行事曆、公開 API、語系檔
- 相依套件：無
- 不包含：月掩星的掩食時刻與可見範圍、天王星與海王星、雲量
