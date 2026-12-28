# Specification: search-discovery

## ADDED Requirements

### Requirement: 分享圖

系統 SHALL 為每個公開頁面提供分享圖，以絕對網址寫在 `og:image`，並 MUST 標示寬高與替代文字。圖片 MUST 為 1200×630 的 PNG 或 JPEG，文字語系與頁面一致，且不含會過期的日期或數值。

#### Scenario: 每頁都有分享圖

- **WHEN** 依公開頁面清單請求每一頁的 HTML
- **THEN** 都有 `og:image`、`og:image:width`、`og:image:height` 與 `og:image:alt`，圖片網址回應 200 且類型為圖片

#### Scenario: 語系對應

- **WHEN** 請求 `/en/mars`
- **THEN** 分享圖為英文版，與 `/mars` 的不同

#### Scenario: 檔案大小

- **WHEN** 檢查所有分享圖
- **THEN** 尺寸都是 1200×630，且每張不超過 90 KB（92,160 位元組）
