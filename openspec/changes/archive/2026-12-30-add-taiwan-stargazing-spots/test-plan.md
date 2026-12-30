# Test Plan: add-taiwan-stargazing-spots

## taiwan-stargazing-spots

| Test name                          | Scenario                   | Assertion                                        | Why first            | Tier |
| ---------------------------------- | -------------------------- | ------------------------------------------------ | -------------------- | ---- |
| `spots_have_official_sources`      | 地點清單                   | 座標在台灣、來源網址、中英文的名稱與注意事項齊全 | 資料不能缺           | unit |
| `tonight_picks_an_open_spot`       | 有地點放晴、全部多雲       | 只從可以直接進入的挑；都不適合時找接下來兩晚     | 第一句話             | unit |
| `alerts_expire`                    | 合歡山的雪季               | 雪季中要先確認，過期後恢復                       | 首選不能是封路的地方 | unit |
| `missing_forecasts_are_listed`     | 部分沒有預報、沒有天氣資料 | 不丟錯，其他照常                                 | 外部來源會失敗       | unit |
| `spots_page_answers_first`         | 三種情境                   | 有、都不適合、沒有資料的句子；中英文             | 使用者看到的答案     | unit |
| `spots_page_lists_access`          | 塔塔加                     | 兩組分開、封閉時間、查證日期                     | 最容易撲空           | unit |
| `spots_api_matches_the_page`       | 查詢                       | 和頁面相同                                       | 對外的契約           | unit |
| `spots_page_is_linked_and_indexed` | 由流星雨頁過來             | 連結、網站地圖、分享圖                           | 要能被找到           | e2e  |
