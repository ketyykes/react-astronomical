# Test Plan: add-eclipse-map

## eclipse-map

### Requirement: 日食路徑

| Test name                                  | Scenario             | Assertion                                                                        | Why first      | Tier |
| ------------------------------------------ | -------------------- | -------------------------------------------------------------------------------- | -------------- | ---- |
| `paths_match_nasa_center_lines`            | 日全食               | 至少 5 次日食（含環食、極區與全環食）的中心線與界線，和 NASA 路徑表相差 5 公里內 | 最重要的正確性 | unit |
| `every_solar_eclipse_has_a_map`            | 日全食、日偏食       | 目錄中每一次日食都有資料；偏食沒有帶；資料大小在上限內                           | 完整性         | unit |
| `eclipse_page_shows_path_without_script`   | 日全食、日偏食、月食 | 關閉 JavaScript 時有圖與地區說明；偏食有說明；月食沒有圖                         | 可索引         | e2e  |
| `center_line_stays_inside_its_own_band`    | 日全食               | 每一筆資料的中心線都落在自己的帶內                                               | 資料一致       | unit |
| `path_regions_name_key_places`             | 日全食               | 抽查 3 次的關鍵國名；有最久的地點就有地名                                        | 說明正確       | unit |
| `solar_eclipse_duration_covers_whole_path` | 日全食               | 整年天象與專頁都用整條路徑的最大值                                               | 數字一致       | unit |

### Requirement: 月影移動

| Test name                 | Scenario | Assertion                                                                  | Why first | Tier |
| ------------------------- | -------- | -------------------------------------------------------------------------- | --------- | ---- |
| `shadow_moves_along_path` | 播放     | 滑桿與播放改變月影位置與時刻，食甚時月影在最長的地點；減少動態時不自動播放 | 互動      | e2e  |

### Requirement: 任意地點查詢

| Test name                                      | Scenario                     | Assertion                                                                                    | Why first | Tier |
| ---------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------- | --------- | ---- |
| `local_circumstances_match_references`         | 帶內、帶外與看不到、日出日落 | 與站內城市資料及 NASA 數值比對：時刻 5 秒內、遮蔽 0.5% 內、持續 5 秒內；包含日出日落與看不到 | 計算核心  | unit |
| `clicking_map_shows_local_view`                | 帶內、帶外與看不到           | 點選與方向鍵移動標記，文字更新；換城市時標記回到城市；螢幕閱讀器得到結果                     | 主要功能  | e2e  |
| `local_circumstances_stop_at_horizon`          | 日出日落                     | 全食途中日出或日落時以看得到的時段為準；全食都在地平線下時只算偏食                           | 邊界情形  | unit |
| `map_result_is_visible_after_tapping_on_phone` | 帶內                         | 手機上點選地圖後，結果在畫面內                                                               | 手機可用  | e2e  |

## public-api

### Requirement: 日食路徑經過的地區

| Test name                              | Scenario           | Assertion                                     | Why first | Tier |
| -------------------------------------- | ------------------ | --------------------------------------------- | --------- | ---- |
| `eclipses_endpoint_lists_path_regions` | 日全食、沒有全食帶 | 2027-08-02 含埃及／Egypt；日偏食與月食為 null | 新欄位    | unit |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
