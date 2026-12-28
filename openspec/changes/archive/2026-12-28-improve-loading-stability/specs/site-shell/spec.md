# Specification: site-shell

## ADDED Requirements

### Requirement: 載入穩定

系統 SHALL 讓檔名帶雜湊的靜態檔可長期快取，並在網頁字型載入前後維持相同的折行。手機寬度下，各頁載入期間的累計版面位移 MUST 低於 0.1；發射頁確定拿不到資料、取消預留空間時除外。

#### Scenario: 靜態檔快取

- **WHEN** 請求 `/assets/` 下的檔案
- **THEN** 回應標示可快取一年且不需重新確認

#### Scenario: 字型較晚載入

- **WHEN** 網頁字型在首次畫面之後才載入
- **THEN** 文字不因換字而大幅重新折行，累計版面位移低於 0.1
