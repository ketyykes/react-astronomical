# Tasks: add-relativity-lab

## 1. 蟲洞物理

- [x] 1.1 RED: write tests `critical_angle_matches_theory`, `rays_facing_away_are_not_deflected`, `throat_splits_view_in_half`
- [x] 1.2 GREEN: 新增 `physics/wormhole.ts` 的光線積分與查表

## 2. 時間膨脹頁

- [x] 2.1 RED: write tests `lorentz_factor_at_99_percent`, `trip_to_proxima_centauri`, `gravity_factor_at_one_and_half_radii`
- [x] 2.2 GREEN: 新增 `physics/time-dilation.ts`
- [x] 2.3 RED: write tests `time_dilation_url_reproduces_result`, `invalid_dilation_params_use_defaults`, `radius_cannot_reach_horizon`, `time_dilation_cites_navigation_satellites`
- [x] 2.4 GREEN: 新增 `/time-dilation` 頁面，登錄公開頁面

## 3. 蟲洞頁與實驗室索引

Depends on: §1, §2

- [x] 3.1 RED: write tests `wormhole_html_has_definition_and_image`, `wormhole_faq_states_no_evidence`, `lab_lists_experiments`, `lab_navigation_covers_experiments`
- [x] 3.2 GREEN: 新增 `/wormhole` 說明內容、`/lab` 索引與導覽項目
- [x] 3.3 RED: write tests `distance_slider_updates_view_and_text`, `travel_button_moves_to_other_side`, `wormhole_falls_back_without_webgl`
- [x] 3.4 GREEN: 新增蟲洞 WebGL 畫面元件與靜態圖
