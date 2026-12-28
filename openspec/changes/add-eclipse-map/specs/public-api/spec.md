# Specification: public-api

## ADDED Requirements

### Requirement: 日食路徑經過的地區

系統 SHALL 在日月食端點的每一筆日食列出全食帶或環食帶由起點到終點經過的主要國家與海域，文字依 `lang` 參數的語系；日偏食與月食 MUST 為 null，並在 OpenAPI 文件說明。

#### Scenario: 日全食

- **WHEN** 請求 `/api/v1/eclipses?lang=zh-TW`，結果包含 2027 年 8 月 2 日的日全食
- **THEN** 該筆的 `pathRegions` 包含埃及；`lang=en` 時包含 Egypt

#### Scenario: 沒有全食帶

- **WHEN** 結果中有日偏食或月食
- **THEN** 該筆的 `pathRegions` 為 null
