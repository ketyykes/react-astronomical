# Design: add-home-experiments

## Context

- 實驗清單與兩個示意圖目前在實驗室頁的資料夾內；第二個頁面要用時，依 colocation 規則移到共用層。

## Goals

- 訪客不必打開導覽就看得到最吸引人的內容

## Non-Goals

- 更動首頁既有區塊
- 首頁直接執行 WebGL

## Decisions

### Decision: 共用清單，版面各自決定

**Choice**: `components/experiments.tsx` 匯出清單（代稱、路徑、圖），首頁與實驗室頁各自排版；名稱與說明都取自 `lab` 語系檔。首頁為桌機四欄、手機兩欄，只放圖與名稱。

**Rationale**: 內容一致，但首頁要精簡、實驗室頁要有說明。

**Alternatives considered**:

- 一個元件用參數切換兩種版面：條件太多，不如分開

## Risks / Trade-offs

- [Risk] 首頁變重 → Mitigation: 兩張 WebP 共約 100 KB，延後載入

## Open Questions

（無）

## Deferred Findings

（無）
