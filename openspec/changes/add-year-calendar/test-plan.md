# Test Plan: add-year-calendar

## year-calendar

### Requirement: 整年天象

| Test name                           | Scenario                   | Assertion                                                                                                                 | Why first      | Tier |
| ----------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------- | ---- |
| `year_events_cover_every_kind_once` | 查看一年、當地看不到       | 2027 年台北：滿月 12 或 13 次、所有日月食、流星雨、衝、相合、大距與四季各一次，與既有各頁的日期相同；看不到的日月食有標記 | 主要內容       | unit |
| `year_events_belong_to_local_year`  | 年初與年末、跨日           | 相鄰兩年合起來與連續計算相同，沒有重複或遺漏；包含紐約與雪梨                                                              | 時區邊界       | unit |
| `year_page_lists_twelve_months`     | 查看一年、當地看不到、跨日 | 關閉 JavaScript 時十二個月都在；連結開得到；看不到的有說明                                                                | 主要流程       | e2e  |
| `year_outside_range_is_not_found`   | 超出範圍                   | 2025、2036、abc、02027 都是 404                                                                                           | 避免空頁被收錄 | e2e  |

### Requirement: 年度重點

| Test name                 | Scenario                | Assertion                                                                             | Why first | Tier |
| ------------------------- | ----------------------- | ------------------------------------------------------------------------------------- | --------- | ---- |
| `highlights_follow_rules` | 2027 年的台北、月光影響 | 每年一到六項；2027 年含日全食（台北看不到）、火星衝與最近的滿月；月光強的流星雨不在內 | 規則正確  | unit |

### Requirement: 切換與回訪

| Test name                               | Scenario | Assertion                                                | Why first    | Tier |
| --------------------------------------- | -------- | -------------------------------------------------------- | ------------ | ---- |
| `year_navigation_keeps_city_and_locale` | 切換年份 | 前後年保留城市與語言，頭尾沒有多餘的連結；訂閱連結含城市 | 主要互動     | e2e  |
| `year_page_prints_cleanly`              | 列印     | 列印媒體下沒有導覽、頁尾與按鈕，內容都在                 | 年曆常被列印 | e2e  |

### Requirement: 可被找到

| Test name                           | Scenario             | Assertion                                                          | Why first | Tier |
| ----------------------------------- | -------------------- | ------------------------------------------------------------------ | --------- | ---- |
| `year_pages_are_indexed_and_linked` | 搜尋引擎、從首頁進入 | 網站地圖有十年、兩種語言；標題含年份；首頁連結依日期指向今年或明年 | 流量來源  | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
