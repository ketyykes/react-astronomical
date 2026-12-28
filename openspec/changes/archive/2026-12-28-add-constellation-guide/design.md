# Design: add-constellation-guide

## Context

- 既有 `star-data.json` 只有 29 個星座名稱與未分組的連線，供全天星圖使用。
- d3-celestial 提供 88 個星座的連線、邊界與多語名稱（巨蛇座分成兩塊）；授權檔已在專案內。
- 首頁、太空站與生日頁共用 `components/sky-chart/`。

## Goals

- 每頁第一句就回答「什麼時候、往哪裡看」
- 88 頁的內容都由資料產生，不寫無法查證的故事

## Non-Goals

- 神話故事、星座插畫、占星
- 可拖動縮放的星圖
- 深空天體目錄

## Decisions

### Decision: 以腳本產生單一資料檔

**Choice**: `scripts/generate-constellations.ts` 讀取本機的 d3-celestial 與 HYG 檔案，輸出 `constellation-data.json`（連線、邊界、中心、面積、亮星）；只在伺服器端匯入。面積由邊界計算，並以 IAU 公布值檢查。

**Rationale**: 建置時不需網路；瀏覽器只收到單一星座的 SVG。

**Alternatives considered**:

- 擴充 `star-data.json`：首頁每次請求都要解析用不到的資料

### Decision: 可見時間以星座中心計算

**Choice**: 以星座中心的赤經赤緯計算中天時刻與最高仰角；最適合的月份為當地晚上 9 點位於中天前後各兩小時的月份。今晚的位置在天黑（太陽低於 −12 度）期間取最高點。中心升不到 10 度但有亮星升得到時，月份與今晚的位置改用看得到的最亮恆星，並指明是哪一顆；適合的月份另要求當月中旬晚上 9 點高於 10 度。

**Rationale**: 一個點就能回答時間與方向；星座多半只有二、三十度寬。

**Alternatives considered**:

- 所有星座都逐顆星計算：對整個看得到的星座，結果差異小於訪客在意的程度

### Decision: 星座頁的投影

**Choice**: 以星座中心為切點的立體投影，北方朝上、東方朝左，範圍依連線與亮星決定，標得出的相鄰星座不足 2 個時逐步放大；相鄰星座以較淡的線畫出。沿用星圖的符號、配色與標籤避讓。

**Rationale**: 小範圍內形狀不變形，天極附近與跨赤經 0 度都不需特別處理。

**Alternatives considered**:

- 直接用赤經赤緯當座標：高緯度嚴重變形

### Decision: 導覽與連結

**Choice**: 列表頁掛在「今晚天空」單元下，不增加主導覽項目；首頁、星圖名稱與生日頁的太陽星座連到星座頁。

**Rationale**: 主導覽已達上限。

**Alternatives considered**:

- 取代既有導覽項目：會影響已上線頁面

## Risks / Trade-offs

- [Risk] 88 頁內容相似被視為低品質 → Mitigation: 每頁的時間、方向、亮星與星圖都不同；標題寫明各自的重點
- [Risk] 中文星名錯置 → Mitigation: 只收錄能由兩個來源確認的名稱，其餘用拜耳名稱
- [Risk] Workers 冷啟動解析較大的 JSON → Mitigation: 資料檔控制在 150 KB 內，座標取兩位小數

## Open Questions

（無）

## Deferred Findings

（無）
