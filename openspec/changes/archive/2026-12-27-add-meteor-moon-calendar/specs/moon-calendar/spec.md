# Specification: moon-calendar

## Purpose

定義月相頁的內容，包含目前月相與月面圖形、可以切換月份的月相月曆，以及接下來各次新月、上弦、滿月與下弦的當地時刻。

## ADDED Requirements

### Requirement: 目前月相

系統 SHALL 在 `/moon` 開頭以完整句子說明目前月相、照亮比例，以及下一次滿月與新月的當地日期時刻，並以圖形呈現目前月面。

#### Scenario: 下一次滿月

- **WHEN** 2026-12-28 以台北開啟月相頁
- **THEN** 下一次滿月為 2027 年 1 月 22 日 20:17（台北時間），誤差不超過 2 分鐘

#### Scenario: 南半球的月面方向

- **WHEN** 以雪梨開啟月相頁
- **THEN** 月面圖形的亮面方向與北半球相反

### Requirement: 月相月曆

系統 SHALL 以月曆呈現指定月份每一天的月相，月份以網址參數 `month=YYYY-MM` 表示，可前後切換。參數無效或超出 1900 至 2100 年 MUST 使用目前月份。

#### Scenario: 指定月份

- **WHEN** 開啟 `/moon?month=2027-01`
- **THEN** 顯示 2027 年 1 月共 31 天，1 月 22 日標示滿月

#### Scenario: 無效月份

- **WHEN** 開啟 `/moon?month=2027-13`
- **THEN** 顯示目前月份

#### Scenario: 切換月份保留城市

- **WHEN** 在 `/moon?month=2027-01&city=tokyo` 前往下個月
- **THEN** 網址為 `/moon?month=2027-02&city=tokyo`
