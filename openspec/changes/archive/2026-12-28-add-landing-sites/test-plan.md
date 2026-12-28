# Test Plan: add-landing-sites

## landing-sites

### Requirement: 登陸地點

| Test name                                 | Scenario           | Assertion                                                                                  | Why first      | Tier |
| ----------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------ | -------------- | ---- |
| `landing_data_is_complete_and_consistent` | 查看月球、查看火星 | 每筆有日期、座標、來源與中英文說明；依日期排序；六次阿波羅的座標與 NSSDCA 相同；編號不重複 | 資料正確       | unit |
| `landings_are_listed_without_javascript`  | 查看月球、查看火星 | 關閉 JavaScript 時有數量、最近一次、地圖與清單                                             | AEO 與基本可用 | e2e  |
| `selecting_mission_updates_page_and_url`  | 選擇任務           | 從清單選取後說明改變、網址有任務；直接開啟相同；無效的任務使用預設                         | 主要流程       | e2e  |

### Requirement: 可以轉動的球體

| Test name                                   | Scenario       | Assertion                                                                            | Why first  | Tier |
| ------------------------------------------- | -------------- | ------------------------------------------------------------------------------------ | ---------- | ---- |
| `globe_projection_round_trips`              | 拖曳           | 經緯度與畫面座標互換；選取的地點在正中央；背面為不可見；接近兩極與換日線             | 投影容易錯 | unit |
| `globe_turns_by_pointer_touch_and_keyboard` | 拖曳、點選標記 | 滑鼠、橫向觸控與方向鍵都會轉；直向觸控捲動頁面；標記隨地形移動、背面隱藏、點選後選取 | 主要互動   | e2e  |
| `globe_falls_back_to_flat_map`              | 無法繪製       | 沒有 WebGL、貼圖 404、環境遺失時都有平面地圖與標記                                   | 不可空白   | e2e  |
| `globe_respects_reduced_motion`             | 偏好減少動態   | 選擇後立即到位                                                                       | 無障礙     | e2e  |

### Requirement: 此刻的日照

| Test name                            | Scenario | Assertion                                                                                  | Why first  | Tier |
| ------------------------------------ | -------- | ------------------------------------------------------------------------------------------ | ---------- | ---- |
| `subsolar_point_matches_lunar_phase` | 滿月前後 | 滿月時直射點在正面中央附近、新月在背面中央、上弦在東經 90 度；火星與已知的任務當地時間相符 | 方向容易反 | unit |

### Requirement: 說明與來源

| Test name                          | Scenario | Assertion                                       | Why first | Tier |
| ---------------------------------- | -------- | ----------------------------------------------- | --------- | ---- |
| `landing_faq_answers_with_sources` | 常見問題 | 兩頁的題目都有答案與 https 來源，並標明影像來源 | 可信度    | e2e  |

### Requirement: 可被找到

| Test name                              | Scenario               | Assertion                                                                 | Why first | Tier |
| -------------------------------------- | ---------------------- | ------------------------------------------------------------------------- | --------- | ---- |
| `landing_pages_are_linked_and_indexed` | 從火星頁進入、搜尋引擎 | 三個頁面有連結；網站地圖、`llms.txt`、標題、描述、分享圖；Markdown 含座標 | 流量來源  | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
