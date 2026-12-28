# Design: add-solar-system-map

## Context

- 伺服器以 `astronomy-engine` 計算行星；該套件不進瀏覽器（體積）。
- 火星頁以伺服器取樣加瀏覽器內插的方式讓滑桿可拖動，範圍只有幾年。
- 主導覽已達上限，新頁掛在「行星」單元下。

## Goals

- 拖動日期立即反應，不必等伺服器
- 看一眼就知道哪些行星在太陽另一側

## Non-Goals

- 立體視角、行星表面貼圖、衛星與小行星
- 精密星曆

## Decisions

### Decision: 瀏覽器用近似軌道根數

**Choice**: 瀏覽器以 JPL 公布的近似軌道根數（六個根數加每世紀變率）解克卜勒方程式；伺服器輸出初始畫面與 API 時使用同一份程式，測試以 `astronomy-engine` 對照。

**Rationale**: 八顆行星的常數不到 1 KB，任何日期都能即時算；同一份程式保證 HTML、畫面與 API 一致。

**Alternatives considered**:

- 伺服器取樣：200 年範圍的水星取樣太大
- 把 `astronomy-engine` 送進瀏覽器：多約 100 KB

### Decision: 兩種距離比例

**Choice**: 預設以距離的平方根決定半徑，八顆都看得清楚；另一種為線性。兩者都用同一張 SVG，切換時軌道平滑過渡（減少動態時直接切換）。行星圓點大小不按比例，並在圖說註明。

**Rationale**: 平方根讓水星與海王星的半徑比從 77 倍降到約 9 倍，仍保留遠近順序與黃經。

**Alternatives considered**:

- 對數：外側行星間距幾乎相同，誤導更大

### Decision: 日期範圍與步進

**Choice**: 日期滑桿以今天為中心前後一年、每格一天；播放每秒約 10 天。直接輸入日期可到 1900–2100 年。日期以世界時正午計算。

**Rationale**: 一年內足以看出內側行星繞行與外側行星幾乎不動；更遠的日期交給日期欄位。

**Alternatives considered**:

- 滑桿涵蓋 200 年：一格超過一個月，無法精細選擇

## Risks / Trade-offs

- [Risk] JPL 根數有兩份，1800–2050 與較長期間 → Mitigation: 採涵蓋 1900–2100 的版本，並以測試確認誤差
- [Risk] 標籤在內圈重疊 → Mitigation: 沿用星圖的標籤避讓方式，或以引線標示

## Open Questions

（無）

## Deferred Findings

（無）
