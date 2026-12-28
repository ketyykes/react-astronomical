# Proposal: split-page-texts

## Why

所有頁面、兩種語言的文字打包在同一個檔案，壓縮後 110 KB，是每一頁都要下載的最大檔案，而且每新增一頁就再變大。單一頁面實際只用到其中一成多。慢速手機要等它下載並執行完才能操作。

## What Changes

- 每個頁面只載入自己用到的文字，共用的文字另外一份
- 加上檢查：頁面用到卻沒有載入的文字，測試會失敗

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `site-shell`: 頁面只載入需要的文字

## Impact

- 程式碼：`apps/web/src/locales/**` 的載入方式、`entry.client.tsx`、`i18n/middleware.ts`、每個路由的匯入
- 文字內容、網址與畫面都不變
- 相依套件：無新增
