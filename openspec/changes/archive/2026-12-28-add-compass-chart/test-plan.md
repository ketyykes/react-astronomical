# Test Plan: add-compass-chart

## tonight-sky

### Requirement: 星圖依手機方向轉動

| Test name                                   | Scenario                           | Assertion                                                                                | Why first          | Tier |
| ------------------------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------- | ------------------ | ---- |
| `heading_is_read_from_both_platforms`       | 開啟後面向南方                     | iOS 與 Android 的事件格式、直拿、平放、橫向螢幕都換算成相同方位；沒有絕對方位時為 null   | 兩個平台定義相反   | unit |
| `heading_smoothing_crosses_north`           | 轉身面向東方                       | 359 度到 1 度不倒轉一圈；雜訊小於 1 度不更新；平滑程度與頻率無關                         | 最常見的錯誤       | unit |
| `chart_turns_with_device`                   | 開啟後面向南方、轉身面向東方、關閉 | 模擬事件：面向的方位在圖下方、名稱正立、連結與名稱仍對齊、斜角時沒有橫向溢出；關閉後恢復 | 主要流程           | e2e  |
| `compass_permission_denied_is_explained`    | 需要授權                           | 模擬拒絕 → 說明出現、星圖不變                                                            | iOS 必經流程       | e2e  |
| `compass_is_hidden_without_sensor`          | 沒有指南針                         | 沒有事件介面時沒有按鈕；開啟後沒有方位時說明並恢復                                       | 桌機               | e2e  |
| `compass_respects_reduced_motion`           | 報讀與減少動態                     | 減少動態時角度為 15 度的倍數；狀態文字只在八方位改變時更新                               | 無障礙             | e2e  |
| `ios_compass_is_trusted_only_when_reliable` | 開啟時手機已舉過頭頂               | 舉過頭頂時不採用羅盤，放低後正確；轉身時以陀螺儀為準                                     | 會差 180 度        | unit |
| `compass_asks_to_lower_raised_phone`        | 開啟時手機已舉過頭頂               | 顯示說明且不會誤判為沒有感測器；放低後開始轉動                                           | 會差 180 度        | e2e  |
| `compass_can_be_stopped_while_asking`       | 關閉                               | 詢問時停止，之後同意也不會開始                                                           | 競態               | e2e  |
| `turning_labels_never_overlap`              | 轉身面向東方                       | 任何角度名稱都不重疊、不蓋住天體                                                         | 轉動後相對位置改變 | unit |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
