# Test Plan: add-milky-way-guide

## milky-way-guide

### Requirement: 今晚的答案

| Test name                        | Scenario                       | Assertion                                                                                           | Why first | Tier |
| -------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------- | --------- | ---- |
| `core_windows_match_ephemeris`   | 看得到、季節不對、月光、高緯度 | 多個城市與日期的時段和天文函式庫相差 5 分鐘內；十二月的台北沒有時段；月光會切短；倫敦與高緯度不出錯 | 計算核心  | unit |
| `milky_way_page_answers_tonight` | 看得到、季節不對               | 關閉 JavaScript 時第一段有答案；換城市後更新                                                        | 主要內容  | e2e  |

### Requirement: 整年的圖

| Test name                       | Scenario       | Assertion                                                          | Why first  | Tier |
| ------------------------------- | -------------- | ------------------------------------------------------------------ | ---------- | ---- |
| `year_is_computed_quickly`      | 每月最好的夜晚 | 一次計算 12 個月、每月最多三晚；運算次數在上限內；跨時區與換日正確 | 伺服器限制 | unit |
| `selecting_night_shows_details` | 選擇日期       | 點選、方向鍵選擇後文字更新，版面不跳動                             | 互動       | e2e  |

### Requirement: 可被找到

| Test name                            | Scenario | Assertion                                                                 | Why first | Tier |
| ------------------------------------ | -------- | ------------------------------------------------------------------------- | --------- | ---- |
| `milky_way_resource_answers_by_date` | 代理查詢 | 城市與日期的答案、無效日期為 400、MCP 工具存在                            | 代理使用  | unit |
| `milky_way_page_is_indexed`          | 代理查詢 | 網站地圖、`llms.txt`、標題、描述、結構化資料與分享圖；Markdown 含逐月清單 | 流量來源  | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
