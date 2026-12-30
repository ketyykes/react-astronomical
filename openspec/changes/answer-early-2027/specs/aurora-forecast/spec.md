## ADDED Requirements

### Requirement: 展望不和三天預報重疊

27 天展望 SHALL 從 Kp 三天預報涵蓋的日子之後開始；拿不到三天預報時從今天開始。

#### Scenario: 同一天只有一種 Kp

- **WHEN** 兩種資料都有
- **THEN** 三天預報裡的日子不會出現在展望

### Requirement: 太陽活動的高峰

極光頁的常見問題 SHALL 說明太陽活動高峰過後還看不看得到極光，並附來源。

#### Scenario: 正在訂極光行程

- **WHEN** 使用者閱讀常見問題
- **THEN** 看得到高緯度地區仍有機會
