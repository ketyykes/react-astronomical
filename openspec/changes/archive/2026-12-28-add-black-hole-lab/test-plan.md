# Test Plan: add-black-hole-lab

## black-hole-lab

### Requirement: 黑洞光線計算

| Test name                             | Scenario         | Assertion                                          | Why first        | Tier |
| ------------------------------------- | ---------------- | -------------------------------------------------- | ---------------- | ---- |
| `shadow_matches_analytic_angle`       | 陰影的視角大小   | 多個距離下，表中臨界角與解析式誤差小於 0.1 度      | 畫面最顯眼的尺寸 | unit |
| `weak_deflection_approaches_einstein` | 遠處光線的偏折   | 撞擊參數 100 rs 時偏折為 2rs／b，誤差 5% 內        | 獨立對照         | unit |
| `rays_hit_disk_behind_black_hole`     | 看見吸積盤的背面 | 略高於盤面時，中心上方與下方的視線都與背面盤面相交 | 辨識度的來源     | unit |

### Requirement: 黑洞互動畫面

| Test name                              | Scenario       | Assertion                                          | Why first      | Tier |
| -------------------------------------- | -------------- | -------------------------------------------------- | -------------- | ---- |
| `black_hole_view_responds_to_controls` | 調整視角與距離 | 鍵盤操作滑桿 → 畫布像素改變、`aria-valuetext` 更新 | 主要互動       | e2e  |
| `doppler_toggle_brightens_one_side`    | 都卜勒效應     | 開啟時左右亮度比明顯大於關閉時                     | 開關要真的有效 | e2e  |
| `disk_stops_for_reduced_motion`        | 偏好減少動態   | 減少動態時連續兩張畫面相同；一般情況可暫停         | 無障礙         | e2e  |
| `black_hole_page_works_without_webgl`  | 沒有即時畫面   | 停用 WebGL 2 與停用 JavaScript 都有靜態圖與說明    | 替代內容       | e2e  |

### Requirement: 墜入黑洞的計算

| Test name                       | Scenario                   | Assertion                                                    | Why first  | Tier |
| ------------------------------- | -------------------------- | ------------------------------------------------------------ | ---------- | ---- |
| `fall_facts_match_known_values` | 恆星質量黑洞、超大質量黑洞 | 10 太陽質量視界 29.5 公里；M87* 潮汐差與抵達中心時間符合手算 | 數值正確性 | unit |
| `fall_result_is_in_html`        | 不執行 JavaScript          | 帶參數的 HTML 有大小、潮汐與時間；切換選項更新網址           | 可引用     | e2e  |

### Requirement: 黑洞的已知與未知

| Test name                         | Scenario                     | Assertion                                  | Why first      | Tier |
| --------------------------------- | ---------------------------- | ------------------------------------------ | -------------- | ---- |
| `black_hole_faq_answers_directly` | 直接回答是否存在、畫面的簡化 | 第一句的內容、每題有來源；畫面說明提到簡化 | 供答案引擎引用 | e2e  |

## wormhole-lab

### Requirement: 實驗室索引

| Test name                           | Scenario | Assertion                | Why first    | Tier |
| ----------------------------------- | -------- | ------------------------ | ------------ | ---- |
| `lab_lists_experiments`             | 列出實驗 | 三個實驗都有連結與說明   | 既有測試擴充 | e2e  |
| `lab_navigation_covers_experiments` | 導覽標示 | 兩個頁面都標示為目前單元 | 既有測試擴充 | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
