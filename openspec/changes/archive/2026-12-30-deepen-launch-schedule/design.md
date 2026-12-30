# Design: deepen-launch-schedule

## Context

- 發射資料來自 Launch Library 2，每個 IP 每小時 15 次；伺服器拿不到時由瀏覽器補抓。

## Goals

- 第一個畫面就有下一次發射的時間、倒數與直播
- 剛發射完的人查得到結果

## Non-Goals

- 發射影片嵌入與推播通知

## Decisions

### Decision: 一次請求包含最近三天

**Choice**: 改用 `launches/`，條件是三天前的世界時零時以後，依時間排序，共 34 筆。

**Rationale**: 每 IP 的額度很少，不能為了結果多發一次請求。起點取整天，網址一天只變一次，邊緣快取仍然有效。

### Decision: 直播連到這次發射的頁面

**Choice**: 連到 Space Launch Now 的發射頁，以 Launch Library 2 的代號組成網址。

**Rationale**: 直播網址只有詳細模式才有，回應超過 1 MB。這個頁面由同一份資料產生，直播與最新消息都在上面。

### Decision: 台灣的衛星以任務名稱對應

**Choice**: 在程式裡寫明 FS-8B 搭 Transporter-19，時間由資料來源決定；來源沒有列出時，只寫國家太空中心在 2026 年 12 月宣布的目標與查詢的地方。發射超過三天、還沒排進清單與沒有資料，在這份資料裡無法分辨，因此不說它還沒發射。

**Rationale**: 共乘任務的時間常改，寫死會過期。

## Risks / Trade-offs

- [Risk] 來源改了任務名稱 → Mitigation: 對應不到時退回公布的目標月份
- [Trade-off] 結果只有三天，更早的要到來源網站查

## Open Questions

（無）

## Deferred Findings

- 福衛八號第二顆發射後，要把這一段改成下一顆（FS-8C）。
- 伺服器拿不到資料時的備援：RocketLaunch.Live 的條款或付費的 Launch Library 2 金鑰，需要使用者決定。
