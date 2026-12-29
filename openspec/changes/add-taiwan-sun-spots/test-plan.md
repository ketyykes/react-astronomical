# Test Plan: add-taiwan-sun-spots

## sun-spots

### Requirement: 看得到太陽的時刻

| Test name                                         | Scenario             | Assertion                                                      | Why first                    | Tier |
| ------------------------------------------------- | -------------------- | -------------------------------------------------------------- | ---------------------------- | ---- |
| `sighting_matches_alishan_timetable`              | 和祝山的時刻表相符   | 72 筆取每段的中間那天，八成以上差 2 分鐘以內，最多 5 分鐘      | 唯一有官方全年數字的地點     | unit |
| `sighting_matches_museum_at_the_coast`            | 前方是海             | 三仙台、太麻里、龍磐公園、三貂角和天文館相差 1 分鐘內          | 沒有遮擋時要和官方相同       | unit |
| `horizon_matches_known_peaks`                     | 稜線和山峰的位置相符 | 四座山的仰角和天際線相差不到 0.3 度                            | 獨立於太陽的核對             | unit |
| `summit_sees_the_sun_earlier`                     | 站得高看得早         | 玉山比海平面早 5 分鐘以上，另以 Astronomy Engine 計算俯角核對  | 折射與曲率的方向容易寫反     | unit |
| `refraction_matches_ray_tracing`                  | 站得高看得早         | 從 0 到 3,952 公尺往上與往下看，和標準大氣的光線追蹤差 7% 以內 | 平地的公式在水平線以下會變小 | unit |
| `horizon_data_is_generated_for_the_current_spots` | 稜線和山峰的位置相符 | 資料裡的座標和地點清單相同                                     | 移動地點後容易忘了重新產生   | unit |

### Requirement: 地點列表

| Test name                               | Scenario           | Assertion                                                      | Why first          | Tier |
| --------------------------------------- | ------------------ | -------------------------------------------------------------- | ------------------ | ---- |
| `list_answers_who_sees_it_first`        | 元旦               | 山上玉山、平地蘭嶼；阿里山 07:05                               | 第一個畫面的結論   | unit |
| `list_uses_the_next_sunrise_and_sunset` | 傍晚造訪、日期無效 | 16:00 時日出是 12/30、日落是 12/29；凌晨與日出後各一例         | 預設日期決定實用性 | unit |
| `new_year_link_points_to_the_next_one`  | 元旦               | 捷徑是今天或之後的第一個元旦；地點的連結保留選擇的日期         | 捷徑每年都要對     | unit |
| `list_is_sorted_by_the_exact_time`      | 同一分鐘           | 2027 年每一天都依沒有取整的時刻排列                            | 「最早」會寫錯地點 | unit |
| `day_names_change_after_midnight`       | 傍晚造訪           | 開著頁面過了一天，明天變成今天                                 | 跨年夜最容易遇到   | e2e  |
| `list_changes_date`                     | 元旦               | 日期欄位、元旦捷徑與沒有 JavaScript 的表單；320px 不可水平捲動 | 主要操作           | e2e  |

### Requirement: 地點專頁

| Test name                                     | Scenario                             | Assertion                                                             | Why first                | Tier |
| --------------------------------------------- | ------------------------------------ | --------------------------------------------------------------------- | ------------------------ | ---- |
| `spot_explains_the_delay`                     | 阿里山的元旦、海邊的地點、日落的地點 | 三種說法的文字與數字，中英文                                          | 頁面的核心               | unit |
| `spot_defaults_to_the_next_time`              | 沒有指定日期                         | 12/29 16:00 是明天；05:00 是今天                                      | 結論要跟著時間           | unit |
| `skyline_shows_where_the_sun_appears`         | 阿里山的元旦                         | 圖上的太陽落在天際線上、玉山南峰的標示在旁邊；替代文字完整            | 圖與文字要一致           | unit |
| `skyline_is_described_in_text`                | 阿里山的元旦、海邊的地點             | 替代文字有時刻、方向、仰角與山名；沒被擋住時不提虛線                  | 圖上的資訊要有文字       | unit |
| `skyline_of_the_sea_has_nothing_hidden`       | 海邊的地點、日落的地點               | 沒有被擋住的路徑；日落往右下走                                        | 兩種方向容易畫反         | unit |
| `spot_lists_the_whole_year`                   | 阿里山的元旦                         | 36 筆時刻，1 月 1 日和答案相同                                        | 常查的時刻表             | unit |
| `links_keep_the_selected_date`                | 換地點                               | 前後一個地點、麵包屑與所有地點都帶著日期；沒有選擇時不帶              | 換了地點就變成明天       | unit |
| `place_warns_about_nearby_spots`              | 阿里山的元旦                         | 武嶺寫出停車場兩端的差別，其他地點是一般的說明                        | 照著時刻去會錯過         | unit |
| `names_never_cover_times_paths_or_each_other` | 太陽從山旁邊出來                     | 每個地點每 5 天、中英文、288 到 640px，山名不碰到時刻、虛線與其他山名 | 只看一兩天看不出來       | unit |
| `skyline_texts_do_not_overlap`                | 太陽從山旁邊出來                     | 在瀏覽器裡量五個出過問題的日子                                        | 文字寬度要以實際字型為準 | e2e  |
| `unknown_spot_is_not_found`                   | 不存在的地點                         | 404                                                                   | 網址可能打錯             | e2e  |
| `spot_page_works`                             | 阿里山的元旦                         | 由列表進入、換日期、上一個與下一個地點                                | 主要操作                 | e2e  |

### Requirement: 那時候的雲量

| Test name                                             | Scenario               | Assertion                                            | Why first                | Tier |
| ----------------------------------------------------- | ---------------------- | ---------------------------------------------------- | ------------------------ | ---- |
| `clouds_use_the_same_levels_as_stargazing`            | 山上起霧               | 30% 與 70% 是分界，和觀星天氣相同                    | 同一個預報不該有兩種說法 | unit |
| `loader_requests_the_forecast_only_when_it_can_exist` | 山上起霧、超出預報範圍 | 三天內才請求；低雲 97% 時是可能看不到                | 從來源到結論的整段流程   | unit |
| `clouds_only_for_forecast_days`                       | 超出預報範圍           | 沒有逐時資料或來源失效時沒有判斷                     | 不可猜測                 | unit |
| `requests_have_at_most_four_decimals`                 | 山上起霧               | 所有城市與地點的請求都在四位小數以內                 | 來源的條款               | unit |
| `spot_shows_the_cloud_forecast`                       | 山上起霧、超出預報範圍 | 高山與平地都看總雲量，以及過去的日子與來源失效時不寫 | 判斷要寫對               | unit |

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
