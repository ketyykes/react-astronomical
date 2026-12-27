# Test Plan: add-launches-and-probes

## launch-schedule

### Requirement: 發射資料取得與快取

| Test name                                   | Scenario             | Assertion                                                  | Why first              | Tier |
| ------------------------------------------- | -------------------- | ---------------------------------------------------------- | ---------------------- | ---- |
| `launches_are_fetched_once_within_ttl`      | 快取期間不重複請求   | 30 分鐘內呼叫三次 → 假 fetch 只被呼叫一次；31 分鐘後第二次 | 超過上限會整站失去資料 | unit |
| `stale_launches_are_used_when_source_fails` | 來源失效時使用舊資料 | 成功後回傳 429、逾時 → 舊資料與原更新時間；5 分鐘內不重試  | 最常見的失效           | unit |
| `launches_are_null_without_any_data`        | 完全沒有資料         | 首次即失敗 → `null`                                        | 降級路徑               | unit |
| `launch_page_explains_missing_data`         | 完全沒有資料         | 來源失效時 `/launches` 狀態 200、有說明與來源連結          | 使用者看到的降級       | e2e  |
| `invalid_launch_records_are_skipped`        | 略過格式不符的項目   | 三筆中一筆缺 `net` → 回傳兩筆                              | 外部資料防護           | unit |

### Requirement: 發射時程頁

| Test name                              | Scenario   | Assertion                                          | Why first                | Tier |
| -------------------------------------- | ---------- | -------------------------------------------------- | ------------------------ | ---- |
| `next_launch_skips_completed_launches` | 下一次發射 | 清單含已成功項目 → 下一次為第一筆未來項目          | 來源會附帶剛發射完的項目 | unit |
| `launch_page_answers_next_launch`      | 下一次發射 | HTML 開頭句含火箭、任務、發射場與台北時間          | AEO 承諾                 | e2e  |
| `launch_list_items_are_complete`       | 發射清單   | 每項有時間、火箭、任務、營運單位、發射場、狀態文字 | 主要路徑                 | e2e  |

### Requirement: 時間確定程度

| Test name                             | Scenario           | Assertion                                                       | Why first                | Tier |
| ------------------------------------- | ------------------ | --------------------------------------------------------------- | ------------------------ | ---- |
| `launch_time_precision_is_classified` | 只確定月份         | SEC/MIN → exact；HR → hour；DAY → date；M、Q1、Y → month 或更粗 | 誤導風險最高             | unit |
| `countdown_updates_every_second`      | 精確時間顯示倒數   | 秒數在 2 秒內改變；伺服器 HTML 已有初始值                       | 互動                     | e2e  |
| `countdown_requires_exact_time`       | 未定或暫停時不倒數 | exact＋TBD、exact＋Hold → 無倒數；exact＋Go、exact＋TBC → 有    | 防止倒數一個不成立的時間 | unit |
| `imprecise_launch_shows_no_countdown` | 只確定月份         | 該項只有年月與「時間未定」                                      | 防止誤導                 | e2e  |

### Requirement: 資料來源標示

| Test name                    | Scenario | Assertion                        | Why first | Tier |
| ---------------------------- | -------- | -------------------------------- | --------- | ---- |
| `launch_page_credits_source` | 顯示來源 | 有 The Space Devs 連結與更新時間 | 授權禮儀  | e2e  |

### Requirement: 發射常見問題

| Test name                            | Scenario       | Assertion                 | Why first    | Tier |
| ------------------------------------ | -------------- | ------------------------- | ------------ | ---- |
| `launch_faq_has_answers_and_sources` | 常見問題附來源 | HTML 每題有答案與來源連結 | AEO 與可信度 | e2e  |

## deep-space-tracker

### Requirement: 探測器此刻位置

| Test name                            | Scenario                   | Assertion                                               | Why first          | Tier |
| ------------------------------------ | -------------------------- | ------------------------------------------------------- | ------------------ | ---- |
| `probe_distance_matches_horizons`    | 與 JPL 資料相符            | 2029-07-01 航海家一號日心距離與 Horizons 相差 < 0.01 AU | 計算正確性         | unit |
| `earth_distance_varies_through_year` | 與地球的距離隨地球公轉變化 | 12 個月的最大差 > 1 AU                                  | 確認有納入地球位置 | unit |

### Requirement: 探測器頁

| Test name                                    | Scenario       | Assertion                                            | Why first      | Tier |
| -------------------------------------------- | -------------- | ---------------------------------------------------- | -------------- | ---- |
| `probe_page_answers_farthest_object`         | 開頭直接回答   | HTML 含航海家一號、公里數與光行時間                  | AEO 承諾       | e2e  |
| `probe_distance_ticks_without_announcements` | 數字即時更新   | 2 秒內數字改變；變動元素 `aria-hidden`，另有靜態文字 | 即時感與無障礙 | e2e  |
| `probe_map_has_text_equivalent`              | 探測器方向圖   | 圖有名稱，五艘探測器都出現在表格                     | 無障礙         | e2e  |
| `message_round_trip_is_twice_one_way`        | 訊號往返時間   | 時間軸的回覆時間為抵達時間的兩倍（容許進位 1 分鐘）  | 防止換算錯誤   | e2e  |
| `probe_faq_has_answers_and_sources`          | 常見問題附來源 | HTML 每題有答案，且有 NASA 來源連結                  | AEO 與可信度   | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
