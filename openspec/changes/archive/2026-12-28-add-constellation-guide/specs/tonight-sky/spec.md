# Specification: tonight-sky

## ADDED Requirements

### Requirement: 星圖連到星座頁

系統 SHALL 讓首頁星圖上的星座名稱連到對應的星座頁。連結 MUST 能以鍵盤操作並有清楚的焦點，且不改變星圖的外觀。

#### Scenario: 點選星座名稱

- **WHEN** 訪客點選星圖上的「獵戶座」
- **THEN** 前往 `/constellations/ori`，保留語系與城市
