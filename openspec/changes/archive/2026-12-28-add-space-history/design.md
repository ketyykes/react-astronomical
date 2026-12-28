# Design: add-space-history

## Context

- 首頁依所選城市計算當地日期；頁面有最長 10 分鐘的伺服器快取。
- 代理資源以登錄表產生 API、OpenAPI 與 MCP。
- 頁面文字依分類登記（`locales/texts`）；大量內容不應放進共用的語系檔。

## Goals

- 每天打開都有一則值得看的故事

## Non-Goals

- 每一天都有；沒有就說沒有
- 生日名人與科幻作品
- 訂閱與通知

## Decisions

### Decision: 日期

**Choice**: 一律使用世界時的日期，並在頁面註明；與當地慣用日期不同時（例如美國東部時間的發射）在該則說明。

**Rationale**: 單一標準才能排序，也不會兩種說法並存。

**Alternatives considered**:

- 當地日期：同一任務的不同階段會用到不同時區

### Decision: 內容放置

**Choice**: 大事的年月日、來源、站內連結與中英文文字放在伺服器端的資料檔，只把要顯示的送到瀏覽器。

**Rationale**: 全部約 60 KB，不必讓瀏覽器再下載一次程式碼。

**Alternatives considered**:

- 放進語系檔：會重複下載

### Decision: 挑選

**Choice**: 以探索太空的里程碑為主：第一次、載人任務、探測器抵達、望遠鏡、重要的天文發現與事故。各國都收，語氣中性。同一天最多三則。

**Rationale**: 範圍清楚，避免流水帳。

**Alternatives considered**:

- 收錄每次發射：太多，也不有趣

## Risks / Trade-offs

- [Risk] 日期或說法錯誤 → Mitigation: 每則實際打開來源核對，審查時抽查並全數檢查日期
- [Risk] 事故的語氣 → Mitigation: 只陳述事實，不用輕鬆的語氣

## Open Questions

（無）

## Deferred Findings

（無）
