# Test Plan: add-gravity-lab

## gravity-lab

### Requirement: 各星球的重量

| Test name                            | Scenario                     | Assertion                                                                        | Why first      | Tier |
| ------------------------------------ | ---------------------------- | -------------------------------------------------------------------------------- | -------------- | ---- |
| `weights_follow_nasa_gravity_ratios` | 輸入體重                     | 70 公斤 → 月球 11.6、木星 165.2；九個星球都有比值；公斤與磅互換不失真            | 核心計算       | unit |
| `weights_are_shown_before_input`     | 第一次造訪                   | 關閉 JavaScript 時以 60 公斤列出所有星球                                         | AEO 與基本可用 | e2e  |
| `weight_input_updates_every_world`   | 輸入體重、改用磅、輸入不合理 | 讀數同步更新；換單位後值換算；無效時有說明且結果不變；網址沒有體重、沒有送出請求 | 主要流程       | e2e  |

### Requirement: 同時起跳

| Test name                             | Scenario     | Assertion                                                                                               | Why first | Tier |
| ------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------- | --------- | ---- |
| `jump_height_and_time_follow_gravity` | 播放         | 地球 0.3 公尺；月球約 1.81 公尺、約 2.98 秒；冥王星約 4.2 公尺、約 7 秒；最高點在一半的時間，落地後為 0 | 物理正確  | unit |
| `jumpers_land_in_gravity_order`       | 播放         | 按下後位置改變；木星先落地而月球仍在空中；全部落地後按鈕可再按                                          | 主要體驗  | e2e  |
| `jump_is_static_with_reduced_motion`  | 偏好減少動態 | 沒有播放按鈕，高度與時間都看得到                                                                        | 無障礙    | e2e  |
| `jump_stops_when_leaving`             | 離開畫面     | 播放中換頁沒有錯誤，也沒有殘留的動畫                                                                    | 資源      | e2e  |

### Requirement: 說明與來源

| Test name                          | Scenario | Assertion                                      | Why first | Tier |
| ---------------------------------- | -------- | ---------------------------------------------- | --------- | ---- |
| `gravity_faq_answers_with_sources` | 常見問題 | 五題都有答案；來源連結為 https，含 NASA 比值表 | 可信度    | e2e  |

### Requirement: 可被找到

| Test name                            | Scenario               | Assertion                                                                           | Why first | Tier |
| ------------------------------------ | ---------------------- | ----------------------------------------------------------------------------------- | --------- | ---- |
| `gravity_page_is_linked_and_indexed` | 從實驗室進入、搜尋引擎 | 實驗室與首頁有連結；網站地圖、`llms.txt` 含兩種語言；標題、描述、麵包屑與分享圖存在 | 流量來源  | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
