# Test Plan: skip-brief-planets

## tonight-sky

### Requirement: 今晚可見的行星

| Test name                            | Scenario                     | Assertion                                                                       | Why first                      | Tier |
| ------------------------------------ | ---------------------------- | ------------------------------------------------------------------------------- | ------------------------------ | ---- |
| `lists_planets_visible_from_taipei`  | 列出符合條件的行星           | 既有測試維持通過                                                                | 既有行為                       | unit |
| `excludes_planets_below_ten_degrees` | 排除看不到的行星             | 既有測試維持通過                                                                | 既有行為                       | unit |
| `outlook_splits_planets_by_state`    | 天色夠暗後的狀態、時段剛結束 | 既有測試維持通過                                                                | 既有行為                       | unit |
| `brief_planets_are_hidden`           | 只在天上幾分鐘的行星         | 台北 2027-11-08 的金星（4.66 分鐘）不在 `getTonight()`，11-09 的（5.84 分鐘）在 | 門檻的兩側，數值由獨立計算取得 | unit |
| `birth_night_skips_brief_planets`    | 只在天上幾分鐘的行星         | 台北 1995-01-14 的水星（3.71 分鐘）不在生日星空的清單                           | 生日星空使用同一個標準         | unit |

## planet-guide

### Requirement: 今晚的行星

| Test name                              | Scenario         | Assertion                                                                                             | Why first                                  | Tier |
| -------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------ | ---- |
| `planet_nights_match_tonight`          | 與首頁一致       | 5 個城市加上 2027-11-09，兩個函式的名單相同                                                           | 兩種計算要相同                             | unit |
| `opposition_night_is_all_night`        | 衝的當晚整夜可見 | 既有測試維持通過                                                                                      | 既有行為                                   | unit |
| `hidden_planet_has_reason`             | 整夜看不到       | 台北 2027-11-08 的金星 → `tooBrief`；其他原因不變                                                     | 原因要正確                                 | unit |
| `planet_windows_meet_visibility_rules` | 整夜看不到       | 列出的時段至少 5 分鐘；看不到的行星，每 5 分鐘取樣最多一次高於 10 度，而且原因是 `tooBrief`           | 以獨立取樣確認名單沒有多也沒有少           | unit |
| `planets_page_answers_tonight`         | 整夜看不到       | 頁面上看不到的行星都寫出原因，包含「不到 5 分鐘」；另以平移的時鐘在台北 2027-11-08 與 2028-10-22 跑過 | 這種夜晚約占一成，測試不能只在其他日子通過 | e2e  |
| `planet_cloud_range_covers_its_window` | 在天上時是陰天   | 既有測試維持通過                                                                                      | 既有行為                                   | unit |

### Requirement: 行星大事

| Test name                                 | Scenario           | Assertion                                                    | Why first            | Tier |
| ----------------------------------------- | ------------------ | ------------------------------------------------------------ | -------------------- | ---- |
| `planet_events_match_reference`           | 日期與參考資料相符 | 既有測試維持通過                                             | 既有行為             | unit |
| `conjunction_separations_match_reference` | 相合的角距         | 既有測試維持通過                                             | 既有行為             | unit |
| `conjunction_near_sun_is_not_visible`     | 看不到的相合       | 既有測試維持通過                                             | 既有行為             | unit |
| `conjunction_view_is_local`               | 短暫的相合仍然列出 | 既有測試維持通過：台北 2027-05-08 清晨約 04:50、東方約 11 度 | 確認沒有被新標準影響 | unit |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
