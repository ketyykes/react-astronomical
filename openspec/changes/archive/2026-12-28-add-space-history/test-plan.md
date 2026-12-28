# Test Plan: add-space-history

## space-history

### Requirement: 今天的大事

| Test name                       | Scenario                   | Assertion                                                                                  | Why first  | Tier |
| ------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------ | ---------- | ---- |
| `todays_events_use_local_date`  | 今天有大事、今天沒有、閏日 | 7 月 20 日、沒有大事的日子、年底到年初的下一則、2 月 29 日；不同城市的當地日期；週年數正確 | 日期容易錯 | unit |
| `history_page_lists_whole_year` | 整年、今天有大事           | 關閉 JavaScript 時有今天的說明與十二個月；月份連結可用；錨點捲到該則                       | 主要內容   | e2e  |

### Requirement: 內容可查證

| Test name                     | Scenario | Assertion                                                                                         | Why first | Tier |
| ----------------------------- | -------- | ------------------------------------------------------------------------------------------------- | --------- | ---- |
| `history_events_are_complete` | 來源     | 至少 120 則、每月至少 6 則、日期有效且不在未來、代碼不重複、中英文與 https 來源都有、站內連結存在 | 資料品質  | unit |

### Requirement: 首頁與查詢

| Test name                          | Scenario   | Assertion                                              | Why first | Tier |
| ---------------------------------- | ---------- | ------------------------------------------------------ | --------- | ---- |
| `home_shows_history_event`         | 從首頁進入 | 首頁一句話與連結，按下後到該則                         | 回訪入口  | e2e  |
| `history_resource_answers_by_date` | 代理查詢   | 指定月日、預設今天、沒有大事時附下一則；無效日期為 400 | 代理使用  | unit |

### Requirement: 可被找到

| Test name                 | Scenario | Assertion                                                     | Why first | Tier |
| ------------------------- | -------- | ------------------------------------------------------------- | --------- | ---- |
| `history_page_is_indexed` | 分享一則 | 網站地圖、`llms.txt`、標題、描述與分享圖；Markdown 含整年清單 | 流量來源  | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
