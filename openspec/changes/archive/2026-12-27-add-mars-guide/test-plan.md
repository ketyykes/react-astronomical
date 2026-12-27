# Test Plan: add-mars-guide

## mars-guide

### Requirement: 火星此刻資訊

| Test name                              | Scenario           | Assertion                                   | Why first    | Tier |
| -------------------------------------- | ------------------ | ------------------------------------------- | ------------ | ---- |
| `next_opposition_matches_reference`    | 下一次火星衝       | 自 2026-12-28 → 2027-02-19，1.01 億公里 ±1% | 正確性基礎   | unit |
| `mars_lists_next_five_oppositions`     | 比較接下來的火星衝 | 表格五列，日期遞增，每列四項數值            | 說明遠近差異 | e2e  |
| `mars_page_answers_distance_and_delay` | 開頭直接回答       | HTML 含公里數、分鐘數與下一次火星衝日期     | AEO 承諾     | e2e  |

### Requirement: 發射窗口

| Test name                               | Scenario     | Assertion                                                                                                           | Why first | Tier |
| --------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------- | --------- | ---- |
| `launch_windows_repeat_every_26_months` | 接下來的窗口 | 自 2027-02-01 → 首個為 2028-12-07 ±3 天；間隔 24–28 個月；飛行 235–285 天；抵達時火星與出發點日心黃經相差 180 ±1 度 | 計算核心  | unit |
| `launch_window_is_marked_as_estimate`   | 標示估計性質 | 頁面含「霍曼轉移」與估計說明                                                                                        | 避免誤導  | e2e  |

### Requirement: 地球與火星軌道圖

| Test name                                    | Scenario     | Assertion                                            | Why first  | Tier |
| -------------------------------------------- | ------------ | ---------------------------------------------------- | ---------- | ---- |
| `orbit_samples_match_distance_at_opposition` | 拖曳日期     | 衝當日內插距離與天文計算相差 < 1%                    | 內插正確性 | unit |
| `orbit_slider_updates_date_and_distance`     | 拖曳日期     | 鍵盤移動 → 日期、距離、`aria-valuetext` 改變         | 主要互動   | e2e  |
| `orbit_shortcuts_jump_to_key_dates`          | 跳到關鍵日期 | 按「下一次火星衝」→ 日期為 2027 年 2 月衝前後 5 天內 | 快速操作   | e2e  |

### Requirement: 你在火星上

| Test name                               | Scenario               | Assertion                                                        | Why first | Tier |
| --------------------------------------- | ---------------------- | ---------------------------------------------------------------- | --------- | ---- |
| `mars_weight_uses_gravity_ratio`        | 計算體重               | 60 → 22.7                                                        | 公式      | unit |
| `mars_age_counts_martian_years`         | 計算火星年齡           | 1990-01-01 至 2026-12-28 → 19.7，下一個火星生日晚於今天          | 日期計算  | unit |
| `mars_calculator_shows_results`         | 計算體重、計算火星年齡 | 輸入後顯示結果，網址不變                                         | 主要互動  | e2e  |
| `mars_calculator_rejects_invalid_input` | 無效輸入               | 負數、非數字、五位數年份、1900 年以前與未來生日 → 訊息且沒有結果 | 邊界      | e2e  |

### Requirement: 火星時間

| Test name                         | Scenario       | Assertion                          | Why first | Tier |
| --------------------------------- | -------------- | ---------------------------------- | --------- | ---- |
| `mars_time_matches_known_instant` | 與已知時刻相符 | 2000-01-06T00:00Z → 23:59:39 ±5 秒 | 公式      | unit |
| `mars_clock_ticks_silently`       | 不干擾報讀器   | 2 秒內改變；變動元素 `aria-hidden` | 無障礙    | e2e  |

### Requirement: 上火星的難題

| Test name                          | Scenario   | Assertion                         | Why first    | Tier |
| ---------------------------------- | ---------- | --------------------------------- | ------------ | ---- |
| `mars_faq_has_answers_and_sources` | 問答附來源 | HTML 每題有答案與至少一個外部連結 | AEO 與可信度 | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
