# Test Plan: add-future-missions

## future-missions

| Test name                                  | Scenario                   | Assertion                                                | Why first        | Tier |
| ------------------------------------------ | -------------------------- | -------------------------------------------------------- | ---------------- | ---- |
| `missions_are_complete`                    | 接下來的任務               | 來源網址、每頁都有、發射頁的重點也在其他頁或只屬於發射頁 | 資料不能缺       | unit |
| `past_missions_are_hidden`                 | 時間已過                   | 2028 年 1 月只剩之後的                                   | 避免說錯         | unit |
| `future_missions_are_listed_on_four_pages` | 阿提米絲三號、由發射頁過去 | 四頁的標題、來源連結與站內連結                           | 使用者看到的內容 | e2e  |
