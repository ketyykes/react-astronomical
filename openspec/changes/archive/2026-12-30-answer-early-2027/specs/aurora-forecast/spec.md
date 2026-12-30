## MODIFIED Requirements

### Requirement: 27 天展望

系統 SHALL 列出 NOAA 27 天展望中，今天以後、三天預報沒有整天涵蓋的每一天預估的最高 Kp，協助安排行程，並說明愈遠愈不準。拿不到三天預報時 SHALL 從今天開始。最高的 Kp MUST 寫出是哪一段日期。

#### Scenario: 安排行程

- **WHEN** 訪客查看展望
- **THEN** 每天有日期與最高 Kp，最高的幾天看得出來

#### Scenario: 三天預報的最後一天

- **WHEN** 三天預報的最後一天只有開頭 3 小時
- **THEN** 那一天仍列在展望，不會漏掉

## ADDED Requirements

### Requirement: 太陽活動的高峰

極光頁的常見問題 SHALL 說明太陽活動高峰過後還看不看得到極光，並附來源。

#### Scenario: 正在訂極光行程

- **WHEN** 使用者閱讀常見問題
- **THEN** 看得到高緯度地區仍有機會
