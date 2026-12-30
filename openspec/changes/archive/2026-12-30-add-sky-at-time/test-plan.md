# Test Plan: add-sky-at-time

## sky-at-time

### Requirement: 任選時刻的星圖

| Test name                       | Scenario          | Assertion                                      | Why first    | Tier |
| ------------------------------- | ----------------- | ---------------------------------------------- | ------------ | ---- |
| `sky_answers_first`             | 晚上、白天        | 夠暗、曙暮光、白天三種結論；行星與月光；中英文 | 第一句話     | unit |
| `sky_time_is_resolved`          | 沒有這個時刻      | 日光節約時間跳過的時刻、無效的參數、沒有參數   | 容易差一小時 | unit |
| `sky_page_works_without_script` | 不執行 JavaScript | HTML 有結論、星圖與清單，表單能換日期與時刻    | 爬蟲與慢網路 | e2e  |

### Requirement: 拖曳時間

| Test name                                   | Scenario           | Assertion                                                                                           | Why first        | Tier |
| ------------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------- | ---------------- | ---- |
| `browser_sky_matches_server`                | 和伺服器的結果相同 | 四個城市、1900 到 2100 年，從基準時刻往前後推 24 小時，恆星、行星與月亮的位置和伺服器直接計算的相同 | 兩套算法不能分歧 | unit |
| `slider_turns_the_sky`                      | 拖到半夜           | 拖曳後星圖、結論與日期改變，網址更新，重新整理後相同                                                | 主要操作         | e2e  |
| `sky_can_be_played`                         | 拖曳時間           | 播放與暫停；減少動態時不自動播放                                                                    | 動畫             | e2e  |
| `slow_network_keeps_the_chosen_moment`      | 網路慢時換日期     | 邊打字邊換頁、連按後一天、換城市途中換日期                                                          | 會選到別的日期   | e2e  |
| `now_link_and_back_stop_playback`           | 播放中按現在       | 停止播放、以現在為準、網址沒有參數                                                                  | 按了沒反應       | e2e  |
| `playback_stops_at_the_end_of_the_day`      | 播放到終點         | 停在 11:55，再按從頭開始                                                                            | 會一直播下去     | e2e  |
| `dragging_while_loading_keeps_the_new_date` | 拖曳時間           | 新的一天還沒載入時拖曳，日期不變                                                                    | 剛選的日期會消失 | e2e  |
| `dragging_stays_inside_the_supported_dates` | 拖曳時間           | 1900 與 2100 年兩端                                                                                 | 會變成今天的星空 | e2e  |
| `city_can_change_while_playing`             | 拖曳時間           | 慢的裝置播放中換城市                                                                                | 換頁一直完成不了 | e2e  |

### Requirement: 朝哪邊看

| Test name                    | Scenario   | Assertion                                                     | Why first        | Tier |
| ---------------------------- | ---------- | ------------------------------------------------------------- | ---------------- | ---- |
| `directions_list_what_is_up` | 冬季的晚上 | 2027 年 1 月 1 日 21:00，獵戶座與天狼星在東方；仰角太低的不列 | 方位錯了就找不到 | unit |

### Requirement: 可被找到與引用

| Test name                        | Scenario   | Assertion                             | Why first  | Tier |
| -------------------------------- | ---------- | ------------------------------------- | ---------- | ---- |
| `sky_api_matches_the_page`       | 由首頁過來 | 公開 API 的天色、行星與星座和頁面相同 | 對外的契約 | unit |
| `sky_page_is_linked_and_indexed` | 由首頁過來 | 首頁連結、選單、網站地圖、分享圖      | 要能被找到 | e2e  |

## planet-guide

### Requirement: 其他日期的行星

| Test name                  | Scenario             | Assertion                                  | Why first    | Tier |
| -------------------------- | -------------------- | ------------------------------------------ | ------------ | ---- |
| `planets_of_another_night` | 選擇日期、和今晚一致 | 標題與結論寫出日期，不出現今晚、雲量與現在 | 文字容易漏改 | unit |
| `planet_date_is_shareable` | 選擇日期             | 換日期後網址與內容改變                     | 主要操作     | e2e  |
