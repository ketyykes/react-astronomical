# Test Plan: add-iss-live-map

## iss-live-map

### Requirement: 目前位置

| Test name                                   | Scenario       | Assertion                                                                   | Why first      | Tier |
| ------------------------------------------- | -------------- | --------------------------------------------------------------------------- | -------------- | ---- |
| `iss_position_matches_reference`            | 與獨立資料相符 | 固定根數與時刻，與外部來源記錄的經緯度、高度比對在容許範圍內                | 正確性基礎     | unit |
| `region_lookup_names_known_places`          | 直接回答在哪裡 | 台灣、巴西內陸、太平洋中央、撒哈拉、南冰洋等座標 → 正確地區；每一格都有名稱 | 查表最容易錯位 | unit |
| `distance_is_a_straight_line_through_earth` | 直接回答在哪裡 | 與所選城市的距離為穿過地球的直線距離                                        | 定義容易混淆   | unit |
| `iss_page_says_where_it_is`                 | 直接回答在哪裡 | HTML 含地區或海洋名稱、高度、速度與時刻                                     | AEO 承諾       | e2e  |
| `live_map_is_hidden_without_orbit`          | 沒有軌道資料   | 來源失效 → 200 且沒有地圖                                                   | 降級           | e2e  |

### Requirement: 公開 API 的目前位置

| Test name                               | Scenario     | Assertion                     | Why first | Tier |
| --------------------------------------- | ------------ | ----------------------------- | --------- | ---- |
| `iss_endpoint_returns_current_position` | 取得目前位置 | 數值與頁面函式相同，含 `asOf` | 出口一致  | unit |

### Requirement: 世界地圖

| Test name                         | Scenario         | Assertion                                                      | Why first        | Tier |
| --------------------------------- | ---------------- | -------------------------------------------------------------- | ---------------- | ---- |
| `track_splits_at_date_line`       | 軌跡跨過換日線   | 每一段內相鄰兩點的水平距離不超過半張地圖                       | 最常見的繪圖錯誤 | unit |
| `night_area_matches_sun_altitude` | 過去與未來可分辨 | 抽樣格點：在夜側多邊形內 ⇔ 太陽低於地平線                      | 晝夜方向容易顛倒 | unit |
| `night_side_is_clearly_darker`    | 白天與夜晚可分辨 | 三種主題截圖取樣：日側與夜側海面對比 ≥ 1.5:1，圖例有白天與夜晚 | 容易讀反         | e2e  |
| `map_has_legend_and_text`         | 過去與未來可分辨 | 圖有名稱與圖例，數值有文字清單                                 | 無障礙           | e2e  |

### Requirement: 即時更新

| Test name                                          | Scenario                     | Assertion                                            | Why first             | Tier |
| -------------------------------------------------- | ---------------------------- | ---------------------------------------------------- | --------------------- | ---- |
| `interpolated_position_stays_close`                | 位置隨時間移動               | 內插位置與直接計算相差小於 2 公里                    | 內插正確性            | unit |
| `live_region_follows_station`                      | 位置隨時間移動               | 跨到另一地區後名稱與句子改變                         | 主要答案              | e2e  |
| `failed_reload_keeps_page_and_retries`             | 重新取得失敗                 | 斷線後頁面保留、之後恢復更新                         | 長時間開啟            | e2e  |
| `back_navigation_shows_current_position`           | 按上一頁返回                 | 離開再返回 → 重新取得，位置為當下                    | 舊資料冒充即時        | e2e  |
| `position_text_matches_between_server_and_browser` | 位置隨時間移動               | 末位為 5 的座標四捨五入結果固定                      | 避免 hydration 不一致 | unit |
| `iss_marker_moves_silently`                        | 位置隨時間移動、不干擾報讀器 | 2 秒內位置改變；變動元素 `aria-hidden`，另有靜態文字 | 即時感與無障礙        | e2e  |
| `track_is_reloaded_before_it_ends`                 | 長時間開啟                   | 時鐘前進兩小時 → 重新請求資料且標記仍在地圖內        | 長時間開啟的頁面      | e2e  |

## site-shell

### Requirement: 網頁快取

| Test name                                         | Scenario                 | Assertion                                                | Why first          | Tier |
| ------------------------------------------------- | ------------------------ | -------------------------------------------------------- | ------------------ | ---- |
| `pages_are_not_stored_but_resources_keep_caching` | 網頁不快取、資源保留快取 | 網頁與 404 為 `no-store`，API 與行事曆維持原本的快取時間 | 防止舊頁面冒充現在 | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
