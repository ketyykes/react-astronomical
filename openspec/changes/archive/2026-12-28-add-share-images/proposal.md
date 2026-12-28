# Proposal: add-share-images

## Why

天文內容常在 LINE、Facebook 與 Threads 上分享，但目前貼上連結只有文字，沒有圖。有圖的連結更容易被點開，也讓人一眼認出是本站。

## What Changes

- 每個公開頁面提供 1200×630 的分享圖，繁體中文與英文各一張，沿用本站的星圖集視覺
- 中繼資料加入 `og:image`、尺寸與替代文字，X（Twitter）卡片改為大圖
- 新增產生分享圖的腳本，畫面取自本站自己的圖形

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `search-discovery`: 新增分享圖需求

## Impact

- 程式碼：`apps/web/src/lib/seo.ts` 與各頁中繼資料、產生腳本
- 靜態檔：`apps/web/public/og/`，每張不超過 90 KB
- 相依套件：無新增（腳本使用既有的 Playwright）
- 不影響：登入、dashboard、後端 API 與部署設定
