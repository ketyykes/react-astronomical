# Design: add-aurora-forecast

## Context

- 來源（2026-12-28 實際讀取確認）：
  - `https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json`（約 7 KB）：物件陣列，`time_tag`（UTC、沒有時區標記）、`kp`（數字）、`observed`（observed、estimated、predicted）、`noaa_scale`（null 或 G1 等）。前後約 10 天，每 3 小時一筆，`time_tag` 是時段的開始
  - `https://services.swpc.noaa.gov/json/ovation_aurora_latest.json`（約 900 KB）：`Observation Time`、`Forecast Time`、`coordinates` 為 `[經度 0–359, 緯度 -90–90, 機率]` 共 65,160 筆，提前約 30 到 90 分鐘
  - `https://services.swpc.noaa.gov/text/27-day-outlook.txt`（約 1.6 KB）：每週一更新，`# :` 開頭為註解，每行為日期、F10.7、A 指數、最高 Kp
- 三者都是 `max-age=60`，允許跨網域。使用條款見 https://www.weather.gov/disclaimer ：公眾領域，不得聲稱為自己所有、不得暗示背書、不得修改後冒充官方。
- 既有 `lib/cached-source.ts`（逾時、快取、冷卻、沿用舊資料）、`lib/world/land-path.json`（1 度精度的海岸線，等距圓柱）、`lib/agent` 的資源登錄表。
- Workers 每次請求的 CPU 有限，解析 900 KB 的 JSON 不可每次都做。

## Goals

- 三秒內知道值不值得出門，或該選哪幾天

## Non-Goals

- 天氣與雲量
- 推播通知
- 自行推算極光位置
- 自動取得訪客的位置

## Decisions

### Decision: 在伺服器整理後快取

**Choice**: 各來源分開快取：Kp 10 分鐘、機率模型 10 分鐘、27 天展望 6 小時。機率模型解析後只留下繪圖與地點需要的精簡結果，不保留原始陣列。

**Rationale**: 來源提前量約 1 小時，10 分鐘不影響判讀；避免重複解析大檔。

**Alternatives considered**:

- 由瀏覽器讀取：每位訪客多下載 900 KB

### Decision: 地圖

**Choice**: 以極點為中心的方位等距投影，範圍到緯度 40 度（荷巴特在南緯 42.9 度）；機率分成幾個級距，同級的範圍畫成等值線，直接輸出 SVG。圖上只標熱門地點，並標出目前的夜晚側。

**Rationale**: 沒有 JavaScript 也看得到，HTML 增加的大小可控制在約 15 KB（gzip）以內。

**Alternatives considered**:

- 直接放官方圖片：在暗色與亮色主題不協調，手機上看不清楚，也不能調整語言

### Decision: 地點的條件

**Choice**: 地點固定為黃刀鎮、費爾班克斯、雷克雅維克、特羅姆瑟、阿比斯庫、羅瓦涅米、皇后鎮與荷巴特，以 `?place=` 選擇，預設黃刀鎮。天黑定義為太陽低於地平線 12 度。每晚列出這段時間內預報的最高 Kp 與月亮被照亮的比例。模型機率顯示兩個數字：當地上空，以及往極地方向 5 度內的最大值（極光在遠處時會出現在天邊）。

**Rationale**: Kp 只說明整體活動，還要天夠暗才看得到；兩個機率都直接來自模型，不自創指數。

**Alternatives considered**:

- 自訂 0 到 100 的「極光指數」：沒有依據
- 換算每個地點需要的 Kp：地磁緯度的算法不一，容易誤導

### Decision: 用語

**Choice**: 「機率」指模型輸出；標明「整理自 NOAA 太空天氣預報中心」，不使用其標誌，並連到官方頁面。

**Rationale**: 符合使用條款。

**Alternatives considered**:

- 只寫「資料來源：NOAA」：看不出內容經過本站整理

## Risks / Trade-offs

- [Risk] 來源格式改變（2026 年才改過一次）→ Mitigation: 以 Zod 驗證，不符時視為取不到並記錄
- [Risk] 主導覽多一項 → Mitigation: 檢查各寬度，桌機放不下時沿用既有的捲動
- [Risk] 27 天展望常不準 → Mitigation: 以太陽自轉週期說明原理與限制

## Open Questions

（無）

## Deferred Findings

- 夜視主題的次要文字對比為 3.81，是全站既有的配色
- 快取是空的時候，同時進來的請求會各下載一次機率模型；這是 `cached-source.ts` 既有的限制，正式環境另有邊緣快取
