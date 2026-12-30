# Test Plan: deepen-meteor-guide

## meteor-showers

| Test name                                        | Scenario               | Assertion                                         | Why first              | Tier |
| ------------------------------------------------ | ---------------------- | ------------------------------------------------- | ---------------------- | ---- |
| `rates_depend_on_the_sky`                        | 市區比暗空少、滿月     | 三種天空的比值等於 r 的次方；滿月時郊外與暗空相同 | 核心的數字             | unit |
| `nights_around_the_peak`                         | 高峰很短的流星雨       | 七晚、最多的是哪一晚；極大那晚和原本的計算相同    | 比較哪一晚             | unit |
| `tonight_adds_active_showers`                    | 今晚沒有、今晚就是極大 | 只算活動期間內的；跨年的象限儀座                  | 日期容易算錯           | unit |
| `tonight_is_answered_first`                      | 今晚沒有、今晚就是極大 | 第一句話；中英文                                  | 使用者看到的答案       | unit |
| `other_night_can_be_better`                      | 月光使前一晚較好       | 只標一晚；多出兩成以上才提醒                      | 答案不能和表格矛盾     | unit |
| `shower_page_stays_until_nearby_nights_are_over` | 極大已經過了           | 後三晚結束前仍是今年                              | 錯過極大時最需要這張表 | unit |
| `shower_page_compares_nights`                    | 前後幾晚               | 表格與標示                                        | 使用者看到的內容       | unit |
| `api_lists_rates_by_sky`                         | 查詢流星雨             | 和頁面相同                                        | 對外的契約             | unit |
