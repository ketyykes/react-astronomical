# Design: improve-agent-answers

## Context

- 13 個資源的 `load()` 各自輸出 `toISOString()` 的字串，都經過 `loadResource()`。
- 發射資料的時刻在精度不足時只是占位值，日期以世界時為準。

## Goals

- 代理不必換算時區就能回答

## Non-Goals

- 更改既有欄位名稱
- 縮小 MCP 回應：文字與結構化內容並存是協定為了舊版用戶端的建議

## Decisions

### Decision: 在共用層統一轉換

**Choice**: `loadResource()` 走訪 `data`，把以 `Z` 結尾的時刻改寫為所選城市的當地時間與時差，省略毫秒；`meta.generatedAt` 維持世界時。需要維持世界時的欄位由資源輸出 `+00:00`，不會被轉換。

**Rationale**: 規則只寫一次，新增資源自動適用。

**Alternatives considered**:

- 另加一組當地時間欄位：回應變大，也多一種可能不一致的來源

## Risks / Trade-offs

- [Risk] 以字串比對時刻的用戶端會看到不同寫法 → Mitigation: 仍是標準格式；API 剛上線，尚無已知用戶端

## Open Questions

（無）

## Deferred Findings

（無）
