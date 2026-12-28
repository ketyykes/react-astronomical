# Proposal: add-launch-browser-fallback

## Why

部署到 Cloudflare Workers 後，伺服器每次都拿不到 Launch Library 2 的資料，發射時程頁只剩「暫時無法取得」。該來源對未登入的呼叫依 IP 限制每小時 15 次，而 Workers 的對外 IP 由許多網站共用。

## What Changes

- 伺服器沒有資料時，由訪客的瀏覽器直接向來源取得，再顯示完整的發射時程
- 取得期間與結果有文字提示；瀏覽器也拿不到時，維持原本的說明與來源連結

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `launch-schedule`: 新增由瀏覽器補抓的需求

## Impact

- 程式碼：`apps/web/src/lib/launches*`、`/launches` 頁
- 相依套件：無新增
- 不影響：伺服器拿得到資料時的行為、公開 API 與 MCP、部署設定
