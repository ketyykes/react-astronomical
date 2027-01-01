# sun-constellation Specification

## Purpose

TBD - created by archiving change add-sun-constellation-page. Update Purpose after archive.

## Requirements

### Requirement: 太陽所在的星座

系統 SHALL 在 `/constellations/zodiac` 說出所選日期太陽在哪個天文學星座、這次經過的起訖日期與天數、占星說的是哪一個星座，以及蛇夫座的日期。預設是所選城市的今天，日期以網址參數 `date` 表示，可以選 1900 到 2100 年。一天屬於哪個星座，以當地中午太陽的位置為準，和生日頁相同。

#### Scenario: 今天

- **WHEN** 訪客打開頁面
- **THEN** 標題直接說出太陽今天在哪個星座，內文寫出起訖日期、占星的星座與蛇夫座的日期

#### Scenario: 選其他日期

- **WHEN** 訪客選了 2027 年 12 月 1 日
- **THEN** 標題說出那一天太陽在蛇夫座，並說明占星沒有這個星座，網址帶著日期

#### Scenario: 日期無效

- **WHEN** 網址的日期不存在或超出範圍
- **THEN** 顯示今天

#### Scenario: 沒有 JavaScript

- **WHEN** 瀏覽器不執行 JavaScript
- **THEN** 答案、方向圖與對照表都讀得到，也能以表單查詢日期

#### Scenario: 從生日頁帶來的日期

- **WHEN** 訪客從生日頁的連結打開，網址帶著生日
- **THEN** 這個回應不存進快取

### Requirement: 方向圖

系統 SHALL 畫出從地球看出去的方向圖：外圈是天文學的 13 個星座，依國際天文學聯合會的界線有大有小，內圈是占星的 12 個等分，依所選日期的春分點對齊，並標出太陽的方向與它在兩圈裡的位置。

#### Scenario: 名稱都看得到

- **WHEN** 在 320 像素寬的手機上以中文或英文打開
- **THEN** 13 個星座的名稱都標在自己的那一格裡，不互相重疊

### Requirement: 和占星的日期對照

系統 SHALL 從所選日期的星座開始，依序列出一年內經過的 13 個星座、起訖日期與天數，以及同名占星星座的日期，並標示所選日期在哪一個。蛇夫座 SHALL 註明占星沒有。

#### Scenario: 對照表

- **WHEN** 訪客在 2027 年 1 月 2 日打開頁面
- **THEN** 第一列是人馬座，標示「現在」，日期從 12 月 19 日開始，占星的射手座從 11 月 23 日開始，最後一列是蛇夫座

### Requirement: 說明差別

系統 SHALL 以問答說明為什麼和占星的日期不同、NASA 有沒有更改星座、太陽所在的星座晚上看不看得到、每年的日期是否相同，並附官方來源。

#### Scenario: NASA 有沒有改星座

- **WHEN** 訪客讀常見問題
- **THEN** 直接回答沒有，並連到 NASA 的說明
