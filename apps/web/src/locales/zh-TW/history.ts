export default {
  meta: {
    title: "太空史上的今天｜歷史上的今天，太空發生過什麼事",
    description:
      "歷史上的今天，太空發生過什麼事？依你的城市的日期，看今天是哪一次登月、發射或天文發現的週年，也可以翻閱整年的太空大事，每則都附來源。",
  },
  name: "太空史上的今天",
  title: "太空史上的今天",
  // 選了其他日期時的標題
  dayTitle: "太空史上的 {{date}}",
  controls: {
    label: "選擇日期",
    date: "查哪一天",
    previous: "前一天",
    next: "後一天",
    current: "今天",
    submit: "查詢",
  },
  cityLabel: "今天以哪個城市為準",
  link: "看歷史上的今天，太空發生過什麼事",
  answer: {
    // 同一天有多則時各自成句
    event_one: "{{year}} 年的今天，<event>{{title}}</event>，距今 {{count}} 年。",
    event_other: "{{year}} 年的今天，<event>{{title}}</event>，距今 {{count}} 年。",
    today: "今天",
    // 那一天沒有收錄的大事時，近的先說
    nearest: {
      after_one: "離{{day}}最近的太空大事在 {{count}} 天後，{{date}}：",
      after_other: "離{{day}}最近的太空大事在 {{count}} 天後，{{date}}：",
      before_one: "離{{day}}最近的太空大事在 {{count}} 天前，{{date}}：",
      before_other: "離{{day}}最近的太空大事在 {{count}} 天前，{{date}}：",
    },
    other: {
      after_one: "往後最近的一則在 {{count}} 天後，{{date}}：",
      after_other: "往後最近的一則在 {{count}} 天後，{{date}}：",
      before_one: "往前最近的一則在 {{count}} 天前，{{date}}：",
      before_other: "往前最近的一則在 {{count}} 天前，{{date}}：",
    },
    next: "{{year}} 年，<event>{{title}}</event>。",
  },
  list: {
    title: "整年的大事",
    note: "日期一律是世界時（UTC），和常見的日期不同時，會在說明裡寫出來。收錄的是探索太空的里程碑與重要的天文發現，不是每一次發射。",
    months: "月份",
    count_one: "{{count}} 則",
    count_other: "{{count}} 則",
    today: "今天",
    selected: "這一天",
    nearest: "最近的一則",
    source: "來源：",
    wikipedia: "維基百科",
    related: "站內：",
  },
};
