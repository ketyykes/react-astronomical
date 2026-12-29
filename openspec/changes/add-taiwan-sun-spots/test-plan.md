# Test Plan: add-taiwan-sun-spots

## sun-spots

### Requirement: 看得到太陽的時刻

| Test name                              | Scenario             | Assertion                                                     | Why first                | Tier |
| -------------------------------------- | -------------------- | ------------------------------------------------------------- | ------------------------ | ---- |
| `sighting_matches_alishan_timetable`   | 和祝山的時刻表相符   | 72 筆的中位數差小於 1.5 分鐘，最多 6 分鐘                     | 唯一有官方全年數字的地點 | unit |
| `sighting_matches_museum_at_the_coast` | 前方是海             | 三仙台、太麻里、龍磐公園、三貂角和天文館相差 1 分鐘內         | 沒有遮擋時要和官方相同   | unit |
| `horizon_matches_known_peaks`          | 稜線和山峰的位置相符 | 四座山的仰角和天際線相差不到 0.3 度                           | 獨立於太陽的核對         | unit |
| `summit_sees_the_sun_earlier`          | 站得高看得早         | 玉山比海平面早 5 分鐘以上，另以 Astronomy Engine 計算俯角核對 | 折射與曲率的方向容易寫反 | unit |

### Requirement: 地點列表

| Test name                               | Scenario           | Assertion                                                      | Why first          | Tier |
| --------------------------------------- | ------------------ | -------------------------------------------------------------- | ------------------ | ---- |
| `list_answers_who_sees_it_first`        | 元旦               | 高山玉山、平地蘭嶼；阿里山 07:04                               | 第一個畫面的結論   | unit |
| `list_uses_the_next_sunrise_and_sunset` | 傍晚造訪、日期無效 | 16:00 時日出是 12/30、日落是 12/29；凌晨與日出後各一例         | 預設日期決定實用性 | unit |
| `new_year_link_points_to_the_next_one`  | 元旦               | 捷徑是今天或之後的第一個元旦；地點的連結保留選擇的日期         | 捷徑每年都要對     | unit |
| `list_changes_date`                     | 元旦               | 日期欄位、元旦捷徑與沒有 JavaScript 的表單；320px 不可水平捲動 | 主要操作           | e2e  |

### Requirement: 地點專頁

| Test name                               | Scenario                             | Assertion                                                  | Why first          | Tier |
| --------------------------------------- | ------------------------------------ | ---------------------------------------------------------- | ------------------ | ---- |
| `spot_explains_the_delay`               | 阿里山的元旦、海邊的地點、日落的地點 | 三種說法的文字與數字，中英文                               | 頁面的核心         | unit |
| `spot_defaults_to_the_next_time`        | 沒有指定日期                         | 12/29 16:00 是明天；05:00 是今天                           | 結論要跟著時間     | unit |
| `skyline_shows_where_the_sun_appears`   | 阿里山的元旦                         | 圖上的太陽落在天際線上、玉山南峰的標示在旁邊；替代文字完整 | 圖與文字要一致     | unit |
| `skyline_is_described_in_text`          | 阿里山的元旦、海邊的地點             | 替代文字有時刻、方向、仰角與山名；沒被擋住時不提虛線       | 圖上的資訊要有文字 | unit |
| `skyline_of_the_sea_has_nothing_hidden` | 海邊的地點、日落的地點               | 沒有被擋住的路徑；日落往右下走                             | 兩種方向容易畫反   | unit |
| `spot_lists_the_whole_year`             | 阿里山的元旦                         | 36 筆時刻，1 月 1 日和答案相同                             | 常查的時刻表       | unit |
| `unknown_spot_is_not_found`             | 不存在的地點                         | 404                                                        | 網址可能打錯       | e2e  |
| `spot_page_works`                       | 阿里山的元旦                         | 由列表進入、換日期、上一個與下一個地點                     | 主要操作           | e2e  |

### Requirement: 那時候的雲量

| Test name                                    | Scenario           | Assertion                                                                  | Why first              | Tier |
| -------------------------------------------- | ------------------ | -------------------------------------------------------------------------- | ---------------------- | ---- |
| `clouds_below_the_summit_are_not_in_the_way` | 雲海               | 低雲 90%、中高雲 5% 時不寫看不到，說明低雲在腳下；海邊同樣的雲量則寫機會小 | 總雲量會得到相反的結論 | unit |
| `clouds_only_for_forecast_days`              | 超出預報範圍       | 沒有逐時資料或來源失效時沒有判斷                                           | 不可猜測               | unit |
| `layered_forecast_is_parsed`                 | 雲海               | 三層的整數百分比；缺欄位的項目略過                                         | 來源格式               | unit |
| `spot_shows_the_cloud_forecast`              | 雲海、超出預報範圍 | 頁面上的四種說法，以及過去的日子與來源失效時不寫                           | 判斷要寫對             | unit |

### Requirement: 可被找到與引用

| Test name                        | Scenario         | Assertion                          | Why first  | Tier |
| -------------------------------- | ---------------- | ---------------------------------- | ---------- | ---- |
| `sun_spots_api_matches_the_page` | 公開 API         | 全部地點與單一地點；日期無效回 400 | 對外的契約 | unit |
| `sun_page_links_to_spots`        | 從日出日落頁過來 | 台灣城市有連結並保留日期，倫敦沒有 | 互連       | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
