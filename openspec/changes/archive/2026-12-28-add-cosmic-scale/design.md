# Design: add-cosmic-scale

## Context

- 範圍從 1.7 公尺到約 8.8 × 10²⁶ 公尺，相差 26 個數量級，只能用對數縮放。
- 實驗室頁與首頁的實驗清單共用 `components/experiments.tsx`；目前五項。
- 站上已有太陽系、恆星與黑洞的資料與畫法（`lib/astronomy/solar-system.ts`、`lib/physics/black-hole-fall.ts`、`components/planet-glyph.tsx`）。

## Goals

- 縮放順暢，讓人一直想再拉遠一點

## Non-Goals

- 比人更小的尺度
- 真實照片與 3D
- 物體之間的真實位置；圖中只比大小

## Decisions

### Decision: 畫法

**Choice**: 每個物體一個 SVG 群組，以共同中心疊放，依目前比例設定縮放；只渲染直徑在畫面寬度 1% 到 300% 之間的。球形天體用簡化的圖形，星系與星系團用示意圖。

**Rationale**: 同時只有四、五個物體，SVG 足夠順，線條在任何比例都清晰，也能沿用三種主題的顏色。

**Alternatives considered**:

- Canvas 或 WebGL：文字與無障礙要另外處理
- 照片：檔案大，授權不一

### Decision: 操作

**Choice**: 以對數滑桿為主，加上前後按鈕與鍵盤；滾輪只在按住 Ctrl 或觸控板雙指縮放時作用；觸控雙指縮放。

**Rationale**: 不攔截頁面捲動。

**Alternatives considered**:

- 捲動頁面即縮放：手機上容易卡住，也無法快速跳站

### Decision: 收錄的物體

**Choice**: 約 24 個：人、台北 101、聖母峰、台灣島、月球、地球、木星、太陽、天狼星 B 或中子星、參宿四、太陽系（海王星軌道）、歐特雲、最近的恆星、獵戶座大星雲、銀河系、到仙女座星系的距離、本星系群、室女座超星系團、可觀測宇宙等，每個都有可查證的來源。台灣的讀者較有感的地標優先。

**Rationale**: 每個數量級大約一個，縮放時一直有東西可看。

**Alternatives considered**:

- 上百個物體：查證成本高，畫面也太擠

### Decision: 網址

**Choice**: 以 `?at=` 記錄停留的物體，縮放過程中不改網址，停下來才更新。

**Rationale**: 可以分享，又不會塞滿瀏覽紀錄。

**Alternatives considered**:

- 記錄精確的比例：網址難讀

## Risks / Trade-offs

- [Risk] 恆星與星系的大小有不確定性 → Mitigation: 以「約」表示，註明來源
- [Risk] 相鄰物體中心重疊而看不清 → Mitigation: 較小的依序往旁邊錯開，並以標示線連到名稱

## Open Questions

（無）

## Deferred Findings

（無）
