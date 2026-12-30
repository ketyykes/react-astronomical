# Design: add-large-asteroid-approaches

## Context

- 60 天的清單由 JPL 的掠過資料 API 即時取得；大型小行星的軌道早已確定，十年內不會有明顯改變。

## Goals

- 新聞提到某一顆時，在這裡查得到會不會撞、多近、看不看得到

## Non-Goals

- 小型或剛發現的小行星

## Decisions

### Decision: 用靜態資料

**Choice**: 2026-12-30 向 JPL 查詢一次，條件是絕對星等 22 以下、2.6 倍月球距離以內、2027 到 2036 年，共 6 筆；過去的自動不列。

**Rationale**: 其中四顆的時刻誤差不到 1 分鐘；2024 QP2 與 2023 QP8 有十幾小時，距離也只知道範圍，沿用 60 天清單的規則寫「約」與範圍。十年內不會因為多請求幾次而更準。門檻取 2.6 倍，才包含新聞常提到的 1997 XF11。

### Decision: 台灣的可見時段用 JPL 星曆

**Choice**: 以 JPL Horizons 查台北 2027-08-07 晚上每小時的仰角、方位與亮度，寫成一句話。

**Rationale**: 掠過地球時位置變化很快，站上的行星計算不適用。

## Risks / Trade-offs

- [Trade-off] 新發現的大型小行星不會自動加入，要定期重新查詢

## Open Questions

（無）

## Deferred Findings

（無）
