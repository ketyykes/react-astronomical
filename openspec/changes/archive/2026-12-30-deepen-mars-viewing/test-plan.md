# Test Plan: deepen-mars-viewing

## mars-guide

| Test name                        | Scenario                   | Assertion                              | Why first        | Tier |
| -------------------------------- | -------------------------- | -------------------------------------- | ---------------- | ---- |
| `mars_nights_follow_the_city`    | 火星衝那一晚、高緯度的城市 | 和行星頁相同；衝還很久時不列           | 答案的依據       | unit |
| `mars_page_answers_when_to_look` | 火星衝那一晚、已結束的任務 | 台北的句子、換城市、任務分組、來源連結 | 使用者看到的答案 | e2e  |
