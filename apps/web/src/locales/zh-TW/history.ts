export default {
  meta: {
    title: "太空史上的今天｜歷史上的今天，太空發生過什麼事",
    description:
      "歷史上的今天，太空發生過什麼事？依你的城市的日期，看今天是哪一次登月、發射或天文發現的週年，也可以翻閱整年的太空大事，每則都附來源。",
  },
  name: "太空史上的今天",
  title: "太空史上的今天",
  cityLabel: "今天以哪個城市為準",
  link: "看歷史上的今天，太空發生過什麼事",
  answer: {
    // 同一天有多則時各自成句
    event_one: "{{year}} 年的今天，<event>{{title}}</event>，距今 {{count}} 年。",
    event_other: "{{year}} 年的今天，<event>{{title}}</event>，距今 {{count}} 年。",
    none: "{{date}}沒有收錄的大事，下一則在 {{days}} 天後，{{next}}：",
    noneUntilTomorrow: "{{date}}沒有收錄的大事，下一則就在明天，{{next}}：",
    previous: "上一則在 {{days}} 天前，{{previous}}：",
    yesterday: "上一則就在昨天，{{previous}}：",
    next: "{{year}} 年，<event>{{title}}</event>。",
  },
  list: {
    title: "整年的大事",
    note: "日期一律是世界時（UTC），和常見的日期不同時，會在說明裡寫出來。收錄的是探索太空的里程碑與重要的天文發現，不是每一次發射。",
    months: "月份",
    today: "今天",
    next: "下一則",
    source: "來源：",
    wikipedia: "維基百科",
    related: "站內：",
  },
};
