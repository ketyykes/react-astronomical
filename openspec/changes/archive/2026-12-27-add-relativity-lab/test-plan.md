# Test Plan: add-relativity-lab

## wormhole-lab

### Requirement: 光線路徑計算

| Test name                            | Scenario                 | Assertion                            | Why first        | Tier |
| ------------------------------------ | ------------------------ | ------------------------------------ | ---------------- | ---- |
| `critical_angle_matches_theory`      | 蟲洞口的視角大小         | l = 5b：11.2° → 另一側，11.4° → 本側 | 物理核心         | unit |
| `rays_facing_away_are_not_deflected` | 背向蟲洞的光線幾乎不偏折 | 180° → 本側、偏折 0                  | 基準             | unit |
| `throat_splits_view_in_half`         | 位於喉部時兩側各半       | l = 0：89° → 另一側，91° → 本側      | 奇異點附近穩定性 | unit |

### Requirement: 蟲洞互動畫面

| Test name                                | Scenario          | Assertion                                             | Why first | Tier |
| ---------------------------------------- | ----------------- | ----------------------------------------------------- | --------- | ---- |
| `distance_slider_updates_view_and_text`  | 調整距離          | 鍵盤移動 → 說明與 `aria-valuetext` 改變，畫布內容不同 | 主要互動  | e2e  |
| `travel_button_moves_to_other_side`      | 穿越蟲洞          | 減少動態下按下 → 說明為另一端                         | 主要互動  | e2e  |
| `wormhole_falls_back_without_webgl`      | 不支援 WebGL 2    | 模擬 `getContext` 回傳 null → 靜態圖可見、無錯誤      | 降級      | e2e  |
| `wormhole_html_has_definition_and_image` | 不執行 JavaScript | HTML 含靜態圖與定義                                   | AEO 承諾  | e2e  |

### Requirement: 已知與假設的區分

| Test name                         | Scenario         | Assertion                        | Why first | Tier |
| --------------------------------- | ---------------- | -------------------------------- | --------- | ---- |
| `wormhole_faq_states_no_evidence` | 直接回答是否存在 | 答案第一句含「沒有任何觀測證據」 | 科學誠信  | e2e  |

### Requirement: 實驗室索引

| Test name                           | Scenario | Assertion                                            | Why first | Tier |
| ----------------------------------- | -------- | ---------------------------------------------------- | --------- | ---- |
| `lab_lists_experiments`             | 列出實驗 | 兩個連結與說明                                       | 入口      | e2e  |
| `lab_navigation_covers_experiments` | 導覽標示 | `/wormhole` → 「宇宙實驗室」有 `aria-current="page"` | 導覽一致  | e2e  |

## time-dilation-lab

### Requirement: 高速飛行的時間差

| Test name                      | Scenario   | Assertion                             | Why first | Tier |
| ------------------------------ | ---------- | ------------------------------------- | --------- | ---- |
| `lorentz_factor_at_99_percent` | 接近光速   | β = 0.99 → 7.09                       | 公式      | unit |
| `trip_to_proxima_centauri`     | 目的地旅程 | 4.246 光年、β = 0.9 → 4.7 年與 2.1 年 | 組合計算  | unit |

### Requirement: 黑洞附近的時間差

| Test name                              | Scenario                | Assertion                  | Why first | Tier |
| -------------------------------------- | ----------------------- | -------------------------- | --------- | ---- |
| `gravity_factor_at_one_and_half_radii` | 距離為 1.5 倍史瓦西半徑 | 1.5 → 1.732                | 公式      | unit |
| `radius_cannot_reach_horizon`          | 不可進入視界            | 滑桿最小值 > 1，頁面有說明 | 邊界      | e2e  |

### Requirement: 計算結果可分享

| Test name                              | Scenario       | Assertion                                       | Why first  | Tier |
| -------------------------------------- | -------------- | ----------------------------------------------- | ---------- | ---- |
| `time_dilation_url_reproduces_result`  | 以網址重現結果 | `mode=speed&beta=0.99` 的 HTML 含 99% 與 7.09   | 分享與引用 | e2e  |
| `invalid_dilation_params_use_defaults` | 無效參數       | `beta=2`、`radius=0`、`mode=x` → 200 與預設結果 | 輸入驗證   | e2e  |

### Requirement: 真實案例說明

| Test name                                   | Scenario     | Assertion                 | Why first | Tier |
| ------------------------------------------- | ------------ | ------------------------- | --------- | ---- |
| `time_dilation_cites_navigation_satellites` | 說明實際應用 | HTML 含 38 微秒與來源連結 | 可信度    | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
