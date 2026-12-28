# Design: add-home-maps

## Context

- 首頁已有「宇宙實驗室」的圖片清單（`experiment-links.tsx` 與 `components/experiments.tsx`）。

## Goals

- 新訪客在首頁就知道有這些頁面

## Non-Goals

- 改動主導覽與首頁其他區塊

## Decisions

### Decision: 圖

**Choice**: 月球與火星使用網站自己的球體截圖（WebP），太陽系與系外行星用 SVG 示意圖。

**Rationale**: 真實影像最能說明內容；示意圖跟著主題換色。

**Alternatives considered**:

- 直接放可轉動的球體：首頁變重

## Risks / Trade-offs

- [Risk] 首頁變長 → Mitigation: 只有一列圖片

## Open Questions

（無）

## Deferred Findings

（無）
