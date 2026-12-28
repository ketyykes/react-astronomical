# Proposal: improve-agent-answers

## Why

讓一個不認識本站的小模型只靠線上介面回答天文問題，它答對了大部分，但也指出幾個要靠猜的地方：時刻都是世界時，換算當地時間容易出錯；分不出回應是「哪一晚」；最近與最遠的行星要自己比；發射資料拿不到時不知道多久後重試、能不能直接查來源。

## What Changes

- 時刻改為所選城市的當地時間並附時差，例如 `2026-12-28T18:06:51+09:00`，仍是同一時刻的 ISO 8601
- `tonight` 加上 `night`（當晚的當地日期）；`solar-system` 加上最近與最遠的行星
- 補清楚最佳時刻、最高仰角等欄位的定義
- 外部來源沒有資料時，附上建議的重試時間；發射另附可直接查詢的來源網址

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `public-api`: 時刻格式、來源失效時的指引與新增欄位
- `mcp-server`: 工具說明與錯誤訊息同步

## Impact

- 程式碼：`apps/web/src/lib/agent/**`、`routes/api.v1.$.ts`、開發者頁文字與相關測試
- 相容性：欄位名稱不變；時刻的寫法由 `Z` 改為時差，標準的日期解析結果相同
- 不影響：網頁內容、登入、dashboard、後端 API 與部署設定
