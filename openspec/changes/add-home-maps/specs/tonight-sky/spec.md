# Specification: tonight-sky

## ADDED Requirements

### Requirement: 太空地圖入口

系統 SHALL 在首頁以圖片與名稱列出月球登陸地點、火星登陸地點、太陽系與系外行星，並保留觀測城市與語言。圖片 MUST 延後載入，不影響首頁主要內容的速度。

#### Scenario: 從首頁進入

- **WHEN** 訪客在首頁捲到太空地圖
- **THEN** 看得到四個項目的圖與名稱，按下後進入對應頁面

#### Scenario: 各種寬度與主題

- **WHEN** 在手機或桌機、亮色、暗色或夜視主題查看
- **THEN** 四個項目排列整齊，沒有孤單的一個，夜視主題只有紅色
