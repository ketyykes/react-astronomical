# Design: add-compass-chart

## Context

- 星圖是伺服器輸出的 SVG，圓心為天頂，北在上、東在左；名稱與透明連結分別疊在圖上。
- Android 的 Chromium 以 `deviceorientationabsolute` 提供絕對方位；iOS Safari 以 `webkitCompassHeading` 提供，需先呼叫 `DeviceOrientationEvent.requestPermission()`。桌機多半沒有。

## Goals

- 拿起手機就能把圖和天空對上

## Non-Goals

- 擴增實境、依仰角平移畫面
- 自動取得地理位置
- 其他頁面的星圖

## Decisions

### Decision: 轉動圖形，名稱反向轉正

**Choice**: 以 CSS 變數記錄角度，圖形群組整體旋轉，名稱與方位標示以各自位置為中心反向旋轉；星圖上的連結同步。只更新 CSS 變數，不重新計算星圖。

轉動時只留下任何角度都不互相重疊的一組名稱，優先保留容易辨認的星座。行星與月亮一定會顯示：靠近地平線又靠在一起時，名稱往天頂方向錯開，仍可能有少許重疊。

**Rationale**: 每秒更新數十次也不需重新渲染 React 或重跑標籤避讓。

**Alternatives considered**:

- 重新計算每個座標：手機負擔大，也會讓名稱跳動

### Decision: 方位平滑處理

**Choice**: 以圓周平均低通濾波（跨越 0 度時不倒轉），變化小於 1 度不更新。平放時以螢幕上緣、直立時以螢幕背面的指向為準，兩者依螢幕朝上的程度相加，舉起過程保持連續；螢幕旋轉時扣除螢幕角度。iOS 的羅盤在螢幕朝下時可能反向，因此只在螢幕朝上時校正，其餘由陀螺儀接續。一開始就舉過頭頂時沒有可以相信的方位，請訪客先把手機放低。平滑程度依經過的時間計算，不受感測器頻率影響；iOS 羅盤較慢，以約 1.5 秒慢慢校正。

**Rationale**: 磁力計雜訊會讓畫面抖動。

**Alternatives considered**:

- 直接使用原始值：抖動明顯

### Decision: 磁偏角不修正

**Choice**: 兩個平台給的都是磁北（iOS 依 WebKit 原始碼為 magneticHeading），與真北的差距在本站城市多為 5 度內（紐約、洛杉磯約 12 度），在說明中註明方位是大約值。

**Rationale**: 認星座不需要更精確；加入地磁模型不划算。

**Alternatives considered**:

- 加入世界地磁模型：多一份資料與維護

## Risks / Trade-offs

- [Risk] 開發環境沒有實機 → Mitigation: 以模擬事件測試兩種平台的事件格式，並在報告註明尚未實機驗證
- [Risk] 金屬或磁鐵干擾 → Mitigation: 說明在空中畫 8 字校正

## Open Questions

（無）

## Deferred Findings

- 尚未在 iPhone 與 Android 實機驗證，需確認：授權流程、平放與舉起時的方向、橫向、平滑程度與報讀頻率；iOS 舉過頭頂時羅盤是否反向、羅盤實際延遲、長時間舉著時陀螺儀的漂移
- 模擬五個城市一年的星圖：轉到某些角度時行星與月亮名稱明顯重疊的晚數，中文每年 9–20 晚、英文 71–103 晚（修正前為 52–81、130–185 晚）；多為相合時
