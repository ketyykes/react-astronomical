# Design: add-stargazing-forecast

## Context

- 已有 `fetchSource()` 與 `createCachedLoader()`；後者每個來源一份快取，這次需要依城市分開。
- MET Norway 的使用條款：依 `Expires` 快取、座標最多四位小數、須標示來源與授權、請求須能辨識應用程式。逐時資料約 2.5 天，之後每 6 小時一筆。
- 天黑時刻、月亮位置與照亮比例已有計算。

## Goals

- 打開頁面第一句就知道今晚值不值得出門
- 天氣來源失效時，天文內容完全不受影響

## Non-Goals

- 光害、視寧度、透明度與空氣品質
- 任意地點；仍以 14 個城市為準
- 三晚以後的預報

## Decisions

### Decision: 由伺服器取得並依城市快取

**Choice**: 伺服器向 MET Norway 取得預報，記憶體快取以城市為鍵，並用 Workers 的邊緣快取；快取時間取 `Expires`，最少 30 分鐘。測試以環境變數指向假伺服器。

**Rationale**: 來源沒有依 IP 的小時額度，官方也建議由伺服器代理並快取。

**Alternatives considered**:

- 訪客瀏覽器直接請求：爬蟲與代理讀不到，也增加來源負擔
- Open-Meteo：免費版依 IP 計額度，Workers 共用 IP 時容易用完

### Decision: 判斷規則單純且公開

**Choice**: 三個等級：適合（連續 2 小時以上 < 30%）、不適合（天黑期間都 ≥ 70%）、看運氣（其他）。只用總雲量；月光另外說明，不併入等級。標準直接寫在頁面。

**Rationale**: 讓人能自己判斷，不用無法解釋的綜合分數。

**Alternatives considered**:

- 加權成 0–100 分：看似精確，但權重沒有依據

### Decision: 首頁與太空站頁只加必要資訊

**Choice**: 首頁一句話加連結；太空站清單加一欄雲量。兩頁的天氣請求與天文計算平行，來源慢時最多等 5 秒，逾時就不顯示。

**Rationale**: 首頁的主角仍是星圖。

**Alternatives considered**:

- 首頁放逐時圖：版面過重

## Risks / Trade-offs

- [Risk] 天氣來源拖慢首頁 → Mitigation: 快取命中時不需等待；冷啟動用較短的逾時，沒有就不顯示
- [Risk] 預報不準讓人白跑 → Mitigation: 用「預報」一詞並顯示更新時間
- [Risk] Workers 免費方案 CPU → Mitigation: 只解析需要的欄位

## Open Questions

（無）

## Deferred Findings

（無）
