# Test Plan: add-iss-passes

## iss-passes

### Requirement: 軌道資料

| Test name                                      | Scenario           | Assertion                                         | Why first    | Tier |
| ---------------------------------------------- | ------------------ | ------------------------------------------------- | ------------ | ---- |
| `orbit_elements_are_fetched_once_within_ttl`   | 快取期間不重複請求 | 6 小時內多次呼叫 → 假 fetch 一次                  | 尊重免費來源 | unit |
| `old_orbit_elements_disable_predictions`       | 資料過舊           | 根數時間為 8 天前且來源失效 → `null`              | 防止錯誤時刻 | unit |
| `corrupted_orbit_elements_keep_last_good_data` | 來源回傳損壞的根數 | 先成功、後收到亂碼或時間錯誤的根數 → 仍回傳舊根數 | 避免錯誤答案 | unit |
| `iss_page_explains_missing_orbit`              | 資料過舊           | 來源失效 → 200、說明與 NASA 連結                  | 降級畫面     | e2e  |

### Requirement: 可見過境計算

| Test name                      | Scenario         | Assertion                                                     | Why first      | Tier |
| ------------------------------ | ---------------- | ------------------------------------------------------------- | -------------- | ---- |
| `passes_meet_visibility_rules` | 過境符合可見條件 | 固定根數、台北 7 天 → 每次皆符合仰角、太陽、受光與持續時間    | 核心規則       | unit |
| `passes_match_dense_reference` | 與獨立計算相符   | 與每秒取樣的參考結果比對：時刻 ≤ 10 秒、仰角 ≤ 1 度           | 驗證細化演算法 | unit |
| `pass_ends_at_earth_shadow`    | 進入地球影子     | 找一次途中入影的過境 → 結束時刻受光、下一秒不受光，並標示原因 | 最容易出錯     | unit |

### Requirement: 太空站頁

| Test name                         | Scenario     | Assertion                               | Why first | Tier |
| --------------------------------- | ------------ | --------------------------------------- | --------- | ---- |
| `iss_page_answers_next_pass`      | 開頭直接回答 | HTML 含日期、時刻、方向，或明確說明沒有 | AEO 承諾  | e2e  |
| `iss_passes_follow_selected_city` | 切換城市     | 改選東京 → 標題與清單改變               | 城市差異  | e2e  |

### Requirement: 過境路徑星圖

| Test name                              | Scenario     | Assertion                                      | Why first  | Tier |
| -------------------------------------- | ------------ | ---------------------------------------------- | ---------- | ---- |
| `pass_track_stays_inside_chart`        | 路徑在星圖上 | 所有座標距圓心 ≤ 100，且包含起點、最高點、終點 | 投影正確性 | unit |
| `selecting_pass_updates_chart_and_url` | 選擇其他過境 | 點第二次過境 → 網址含 `pass`、星圖名稱改變     | 主要互動   | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
