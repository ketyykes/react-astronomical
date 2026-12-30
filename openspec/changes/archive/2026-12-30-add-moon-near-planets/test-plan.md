# Test Plan: add-moon-near-planets

## moon-near-planets

| Test name                       | Scenario             | Assertion                                            | Why first        | Tier |
| ------------------------------- | -------------------- | ---------------------------------------------------- | ---------------- | ---- |
| `conjunctions_match_almanac`    | 和年鑑比較           | 2027 年 42 次的時刻差不到 1 分鐘、角距差不到 0.02 度 | 其他都依賴它     | unit |
| `neighbors_of_a_night`          | 木星在旁邊、旁邊沒有 | 名稱、方向、角距、時刻；時刻落在看得到的時候         | 核心的判斷       | unit |
| `moon_page_names_the_neighbor`  | 三種情境             | 有、沒有、看不到月亮的句子；中英文                   | 使用者看到的答案 | unit |
| `planets_page_lists_approaches` | 接下來的靠近         | 日期、時刻與角距和月相頁相同                         | 兩頁不能不一致   | unit |
| `api_lists_moon_neighbors`      | 查詢某一晚           | 和頁面相同                                           | 對外的契約       | unit |
| `approach_opens_the_sky`        | 連到星圖             | `/sky` 的日期、時刻與城市相同                        | 連結容易差一天   | e2e  |

## event-calendar、year-calendar

| Test name                          | Scenario                 | Assertion                                  | Why first        | Tier |
| ---------------------------------- | ------------------------ | ------------------------------------------ | ---------------- | ---- |
| `close_approaches_join_the_events` | 很近才列入、清晨才看得到 | 3 度以內才列入；日期、清晨與晚上的寫法正確 | 避免擠掉其他天象 | unit |
