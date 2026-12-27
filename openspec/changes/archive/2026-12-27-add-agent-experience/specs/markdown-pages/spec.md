# Specification: markdown-pages

## Purpose

定義公開頁面如何以 Markdown 提供，讓 AI 代理以較少的內容量取得與網頁相同的答案，並維持 HTML 與 Markdown 內容一致。

## ADDED Requirements

### Requirement: 以 Markdown 取得頁面

系統 SHALL 在請求標頭偏好 `text/markdown` 或網址參數為 `format=md` 時，回傳該頁主要內容的 Markdown。內容 MUST 由同一頁面的 HTML 轉換，不含導覽、頁尾、表單與裝飾圖形，並附上標題、說明、取得時間，以及打開後會看到相同內容的網址（保留城市與月份等參數）。

#### Scenario: 以標頭取得

- **WHEN** 以 `Accept: text/markdown` 請求 `/eclipses`
- **THEN** 回應類型為 `text/markdown; charset=utf-8`，含頁面一級標題與下一次日食的答案句，且沒有 HTML 標籤

#### Scenario: 以網址參數取得

- **WHEN** 請求 `/en/moon?format=md`
- **THEN** 回傳英文月相頁的 Markdown

#### Scenario: 保留城市與月份

- **WHEN** 請求 `/en/moon?city=tokyo&month=2027-08&format=md`
- **THEN** 標示的網址為 `/en/moon?city=tokyo&month=2027-08`，與 API 的 `meta.url` 一致

#### Scenario: 一般瀏覽器不受影響

- **WHEN** 以瀏覽器預設標頭請求任一頁
- **THEN** 回應仍為 HTML，並含 `Vary: Accept`

#### Scenario: 不存在的頁面

- **WHEN** 以 `Accept: text/markdown` 請求不存在的頁面
- **THEN** 狀態為 404，內容為 Markdown

### Requirement: 可被發現

系統 SHALL 在每個公開頁面的 HTML 提供 `rel="alternate" type="text/markdown"` 連結。

#### Scenario: 頁面標示 Markdown 版本

- **WHEN** 請求 `/moon`
- **THEN** HTML 含指向 `/moon?format=md` 的 alternate 連結
