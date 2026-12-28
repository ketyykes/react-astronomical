# Test Plan: add-solar-system-map

## solar-system-map

### Requirement: 行星位置計算

| Test name                          | Scenario   | Assertion                                                              | Why first      | Tier |
| ---------------------------------- | ---------- | ---------------------------------------------------------------------- | -------------- | ---- |
| `planet_positions_match_ephemeris` | 與星曆一致 | 1900–2100 年抽樣，與 `astronomy-engine` 的黃經差 < 0.5 度、距離差 < 1% | 其他數值的基礎 | unit |
| `mars_opposition_is_aligned`       | 火星衝     | 2027-02-19 火星與地球的日心黃經幾乎相同，距離約 1.01 億公里            | 與火星頁一致   | unit |

### Requirement: 太陽系俯瞰圖

| Test name                                 | Scenario                  | Assertion                                       | Why first  | Tier |
| ----------------------------------------- | ------------------------- | ----------------------------------------------- | ---------- | ---- |
| `solar_system_html_has_map_and_answer`    | 開啟頁面、沒有 JavaScript | HTML 有 SVG、八顆行星名稱、最近與最遠的句子     | 供引用     | e2e  |
| `true_scale_places_orbits_proportionally` | 切換真實距離              | 切換後海王星與地球軌道半徑比約 30；說明文字出現 | 比例是重點 | e2e  |

### Requirement: 移動時間

| Test name                                   | Scenario           | Assertion                                               | Why first      | Tier |
| ------------------------------------------- | ------------------ | ------------------------------------------------------- | -------------- | ---- |
| `date_slider_moves_planets_and_updates_url` | 改變日期           | 鍵盤移動滑桿 → 位置、日期、距離與網址更新；重新載入相同 | 主要互動       | e2e  |
| `solar_system_play_advances_and_stops`      | 播放、偏好減少動態 | 播放後日期前進，再按停止；減少動態時逐格更新            | 計時器行為     | e2e  |
| `typing_a_date_stops_playing`               | 改變日期、播放     | 播放中在日期欄位輸入 → 停止播放，輸入不被蓋掉           | 複審發現       | e2e  |
| `date_entered_before_hydration_is_kept`     | 改變日期           | 延後載入 JavaScript 時輸入的日期會保留                  | 慢速網路       | e2e  |
| `invalid_solar_system_date_falls_back`      | 日期無效           | 無效日期 → 200、顯示今天                                | 網址可能被改壞 | e2e  |

### Requirement: 行星距離表

| Test name                            | Scenario | Assertion                | Why first | Tier |
| ------------------------------------ | -------- | ------------------------ | --------- | ---- |
| `distance_table_lists_seven_planets` | 距離表   | 七列都有三種數值與列標題 | 可讀性    | e2e  |

### Requirement: 太陽系位置資料

| Test name                            | Scenario | Assertion                    | Why first    | Tier |
| ------------------------------------ | -------- | ---------------------------- | ------------ | ---- |
| `solar_system_resource_matches_page` | 代理查詢 | API 與 HTML 同日期的距離一致 | 人與代理一致 | e2e  |

### Requirement: 太陽系常見問題

| Test name                                  | Scenario       | Assertion            | Why first      | Tier |
| ------------------------------------------ | -------------- | -------------------- | -------------- | ---- |
| `solar_system_faq_has_answers_and_sources` | 常見問題附來源 | 每題有答案段落與連結 | 供答案引擎引用 | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
