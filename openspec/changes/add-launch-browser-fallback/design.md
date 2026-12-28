# Design: add-launch-browser-fallback

## Context

- 同一個網址從一般網路呼叫正常，從 Workers 呼叫則持續失敗。看不到 Worker 日誌，429 是依來源的限額規則推測。
- 來源回應 `Access-Control-Allow-Origin: *`，瀏覽器可直接呼叫，限額改以訪客的 IP 計算。

## Goals

- 訪客在預覽版與正式區都看得到發射時程

## Non-Goals

- 公開 API、MCP 與不執行 JavaScript 的讀者：伺服器拿不到資料時維持 503 或說明文字
- 更換或增加資料來源

## Decisions

### Decision: 頁面 hydrate 後才補抓

**Choice**: 頁面內的 `useLaunchSchedule()` 在伺服器資料為 null 時，於 effect 動態載入驗證程式並請求來源，成功後更新畫面；同一次瀏覽內沿用 `createCachedLoader` 的 30 分鐘快取。

**Rationale**: 伺服器有資料時不多下載 Zod，也不影響首次畫面；取得期間頁面其他部分照常可用。

**Alternatives considered**:

- `clientLoader.hydrate`：文件要求首次載入回傳與伺服器相同的資料，且站內換頁會等來源回應
- 向來源申請金鑰：需要使用者註冊帳號，之後可再加
- 改用 RocketLaunch.Live：免費版只有 5 筆，且不允許跨網域請求

### Decision: 瀏覽器請求不帶自訂標頭

**Choice**: 瀏覽器直接 `fetch(url)`，不沿用伺服器的 `User-Agent` 標頭與 `cf` 選項。

**Rationale**: 自訂 `User-Agent` 會觸發 CORS 預檢，來源不一定允許。

**Alternatives considered**:

- 共用 `fetchSource()`：在部分瀏覽器會被預檢擋下

## Risks / Trade-offs

- [Risk] 訪客的 IP 會被來源看到 → Mitigation: 只在伺服器沒有資料時請求，不附帶任何識別資訊
- [Risk] 訪客也用完額度 → Mitigation: 維持原本的說明與來源連結

## Open Questions

（無）

## Deferred Findings

（無）
