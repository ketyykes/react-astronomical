# Test Plan: add-eclipse-map

## eclipse-map

### Requirement: 日食路徑

| Test name                                | Scenario             | Assertion                                                                        | Why first      | Tier |
| ---------------------------------------- | -------------------- | -------------------------------------------------------------------------------- | -------------- | ---- |
| `paths_match_nasa_center_lines`          | 日全食               | 至少 5 次日食（含環食、極區與全環食）的中心線與界線，和 NASA 路徑表相差 5 公里內 | 最重要的正確性 | unit |
| `every_solar_eclipse_has_a_map`          | 日全食、日偏食       | 目錄中每一次日食都有資料；偏食沒有帶；資料大小在上限內                           | 完整性         | unit |
| `eclipse_page_shows_path_without_script` | 日全食、日偏食、月食 | 關閉 JavaScript 時有圖與地區說明；偏食有說明；月食沒有圖                         | 可索引         | e2e  |

### Requirement: 月影移動

| Test name                 | Scenario | Assertion                                                                  | Why first | Tier |
| ------------------------- | -------- | -------------------------------------------------------------------------- | --------- | ---- |
| `shadow_moves_along_path` | 播放     | 滑桿與播放改變月影位置與時刻，食甚時月影在最長的地點；減少動態時不自動播放 | 互動      | e2e  |

### Requirement: 任意地點查詢

| Test name                              | Scenario                     | Assertion                                                                                    | Why first | Tier |
| -------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------- | --------- | ---- |
| `local_circumstances_match_references` | 帶內、帶外與看不到、日出日落 | 與站內城市資料及 NASA 數值比對：時刻 5 秒內、遮蔽 0.5% 內、持續 5 秒內；包含日出日落與看不到 | 計算核心  | unit |
| `clicking_map_shows_local_view`        | 帶內、帶外與看不到           | 點選與方向鍵移動標記，文字更新；換城市時標記回到城市；螢幕閱讀器得到結果                     | 主要功能  | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
