# Tasks: add-iss-passes

## 1. 軌道資料與過境計算

- [x] 1.1 RED: write tests `orbit_elements_are_fetched_once_within_ttl`, `old_orbit_elements_disable_predictions`, `corrupted_orbit_elements_keep_last_good_data`
- [x] 1.2 GREEN: 抽出共用的來源快取，新增軌道根數擷取
- [x] 1.3 RED: write tests `passes_meet_visibility_rules`, `passes_match_dense_reference`, `pass_ends_at_earth_shadow`
- [x] 1.4 GREEN: 新增可見過境計算

## 2. 共用星圖與路徑

- [ ] 2.1 RED: write test `pass_track_stays_inside_chart`
- [ ] 2.2 GREEN: 將星圖元件移到共用層並加入路徑圖層

## 3. 太空站頁

Depends on: §1, §2

- [ ] 3.1 RED: write tests `iss_page_answers_next_pass`, `iss_passes_follow_selected_city`, `iss_page_explains_missing_orbit`
- [ ] 3.2 GREEN: 新增 `/iss` 頁面，登錄導覽與公開頁面
- [ ] 3.3 RED: write test `selecting_pass_updates_chart_and_url`
- [ ] 3.4 GREEN: 過境清單可選取並更新星圖
