# Design: add-relativity-lab

## Context

- 探針已驗證：Ellis 度規 `ds² = −dt² + dl² + (b² + l²)dΩ²` 的零測地線以四階龍格庫塔積分，守恆量誤差小於 1e-6；觀察者位於 `l = 5b` 時，切換到另一側的臨界角為 11.31 度，與理論值 `asin(b / √(b² + l²))` 相同。
- 度規球對稱，偏折只取決於視線與蟲洞中心方向的夾角，因此一張一維查表即可描述整個畫面；1024 點查表以數值積分約 28 毫秒，改用解析解後不到 1 毫秒。
- 語系、導覽、公開頁面與滑桿模式沿用既有做法。

## Goals

- 畫面由計算得來，不是美術示意
- 任何裝置都能得到完整的文字答案

## Non-Goals

- 自轉黑洞（克爾度規）、吸積盤成像
- 蟲洞喉部長度與透鏡寬度等進階參數
- 太空船加速過程的時間膨脹（只算等速）

## Decisions

### Decision: CPU 算一維查表，GPU 只負責取樣

**Choice**: `src/lib/physics/wormhole.ts` 的 `buildDeflectionTable(l, size)` 對 0 至 π 的夾角以橢圓積分的解析解（Carlson R_F）求光線的最終方向，輸出每個角度的「最終側」與「總偏折方位角」；數值積分（四階龍格庫塔）只留在測試中作為獨立對照；元件把它上傳成浮點紋理，片段著色器依夾角查表、旋轉出最終方向，再取樣兩側天空。距離改變時才重算，拖曳視角不需重算。臨界角附近夾角取樣加密。

**Rationale**: 著色器輕量，手機也能順暢；物理計算是純函式，可單元測試。

**Alternatives considered**:

- 著色器內逐像素積分：每像素上百步，手機吃力且無法測試
- 使用 three.js：多出數百 KB，而這裡只需要一個全螢幕三角形

### Decision: 兩側天空以程式產生

**Choice**: 著色器以雜湊函式產生兩種風格不同的星空：本側冷色、有一條銀河；另一側暖色、有星雲。不使用外部圖片。

**Rationale**: 任何角度都銳利、沒有圖片授權與下載量；兩側差異明顯才看得出「另一端」。

**Alternatives considered**:

- NASA 全天圖：單張數 MB
- 使用本站星表畫本側天空：可辨識度低，效益不大

### Decision: 靜態圖作為替代與首次畫面

**Choice**: 提交一張由本元件輸出的 WebP（1280 寬，小於 80 KB），伺服器輸出 `<img>`；WebGL 2 可用時以畫布覆蓋。畫布尺寸上限為裝置像素比 1.5，離開視窗或分頁隱藏時停止繪製；沒有互動時不重繪。

**Rationale**: 首次畫面立即可見，爬蟲與不支援的瀏覽器也有內容；省電。

**Alternatives considered**:

- 只顯示載入中：無 JavaScript 時空白

### Decision: 時間膨脹以網址參數為狀態

**Choice**: `/time-dilation` 的 `mode=speed|gravity`，速度模式 `beta`、`trip`，重力模式 `radius`（單位為史瓦西半徑）；伺服器依參數計算並輸出文字。滑桿操作時前端即時計算，停手後以 `replace` 更新網址。速度範圍 0 至 0.999999，半徑範圍 1.0001 至 100。

**Rationale**: 結果可分享、可被引用；拖曳時不必等待伺服器。

**Alternatives considered**:

- 只用前端狀態：無法分享，HTML 沒有答案

### Decision: 導覽以單一項目「宇宙實驗室」涵蓋兩頁

**Choice**: 新增索引頁 `/lab` 列出兩個實驗，導覽項目指向 `/lab`，`/wormhole` 與 `/time-dilation` 皆視為其下單元。

**Rationale**: 導覽項目已接近上限；之後新增實驗不必再動導覽。

**Alternatives considered**:

- 兩個導覽項目：小螢幕過長

## Risks / Trade-offs

- [Risk] 測試環境沒有 GPU → Mitigation: 物理用單元測試；端對端測試只驗證控制項、替代內容與畫布非空白（軟體繪製）
- [Risk] 快速移動造成不適 → Mitigation: 偏好減少動態時不做連續動畫，且不自動播放
- [Risk] 使用者誤以為蟲洞已被發現 → Mitigation: 第一個問答與圖說都明說沒有觀測證據
- [Risk] 瀏覽器限制 WebGL 環境數量 → Mitigation: 離開頁面時釋放環境

## Open Questions

（無）

## Deferred Findings

- [low] §1 / quality / round 1: 測試 `table_matches_direct_integration` 比對的已是解析解，名稱與內容不符（task 1.2）
