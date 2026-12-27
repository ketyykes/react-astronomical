# Specification: event-calendar

## Purpose

定義如何將日食、月食、流星雨、滿月與火星衝合併成單一時間表，供首頁的天象預告與可訂閱的行事曆共同使用，避免兩處判定不一致。

## ADDED Requirements

### Requirement: 合併天象時間表

系統 SHALL 將所選城市看得到的日食、本影月食、流星雨極大、火星衝與滿月合併，依時間排序。看不到的日月食 MUST 不列入。每項 MUST 連到對應頁面，滿月連到該月份的月曆。

#### Scenario: 依時間排序

- **WHEN** 2026-12-28 以台北查詢接下來的天象
- **THEN** 第一項是象限儀座流星雨，其後是 1 月 22 日滿月

#### Scenario: 排除看不到的食

- **WHEN** 以台北查詢 2027 年的天象
- **THEN** 不包含 2027-08-02 日食；以倫敦查詢則包含

#### Scenario: 納入火星衝

- **WHEN** 2026-12-28 以台北查詢接下來的天象
- **THEN** 包含 2027-02-19 的火星衝，連到 `/mars`

#### Scenario: 滿月連到當月月曆

- **WHEN** 查詢 2027 年 2 月的滿月
- **THEN** 連結為 `/moon?month=2027-02`

### Requirement: 首頁預告

系統 SHALL 在首頁列出接下來 5 項天象，每項 MUST 有名稱、當地日期、距今天數與專頁連結。

#### Scenario: 首頁顯示預告

- **WHEN** 訪客開啟首頁
- **THEN** 「接下來的天象」有 5 項，每項都有連結

### Requirement: 可訂閱的行事曆

系統 SHALL 以 `/calendar.ics` 提供符合 RFC 5545 的行事曆，包含未來一年所選城市的天象，語系與城市由網址參數決定。每個事件 MUST 有穩定的 UID。

#### Scenario: 行事曆格式

- **WHEN** 請求 `/calendar.ics?city=taipei`
- **THEN** 回應類型為 `text/calendar`，以 CRLF 換行，每行不超過 75 個位元組，內容含象限儀座流星雨

#### Scenario: 更新時不重複建立事件

- **WHEN** 在不同日期請求同一行事曆
- **THEN** 同一天象的 UID 相同

#### Scenario: 從網頁訂閱

- **WHEN** 訪客在首頁按下「訂閱行事曆」
- **THEN** 連結為所選城市與語系的 `webcal://` 網址，並提供下載 `.ics` 的替代連結
