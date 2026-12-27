export default {
  meta: {
    title: "月相｜今晚的月亮、滿月時間與每月月曆",
    // 頁面標題另外帶上顯示中的月份
    monthTitle: "月相：今晚的月亮、{{month}}月曆與滿月時間",
    description:
      "今天的月相、照亮比例與月出月落時刻，以及下一次滿月和新月是哪一天、幾點。附 1900 到 2100 年每個月的月相月曆，時刻以你選的城市當地時間表示。",
  },
  name: "月相",
  title: "{{city}}今晚的月亮",
  answer: {
    now: "{{city}}時間 {{date}} {{time}}，月相是{{phase}}，月面有 {{percent}}% 被照亮。",
    // 前後約半天內都算，因此不說「就是」
    near: "{{city}}時間 {{date}} {{time}}，月亮接近{{phase}}，月面有 {{percent}}% 被照亮。",
    next: "下一次{{phase}}是 {{date}} {{time}}，{{countdown}}。",
    today: "就在今天",
    tomorrow: "就是明天",
    days: "還有 {{days}} 天",
  },
  disc: {
    label: "{{city}}看到的月面：{{phase}}，照亮 {{percent}}%",
    southern: "這是南半球看到的方向，和北半球相比，上下左右都相反。",
  },
  facts: {
    illumination: "照亮比例",
    distance: "與地球的距離",
    kilometers: "{{distance}} 公里",
    moonrise: "今晚月出",
    moonset: "今晚月落",
    none: "今晚沒有",
  },
  calendar: {
    title: "{{month}}的月相",
    note: "月面是{{city}}每天晚上 9 點的樣子；新月、上弦月、滿月與下弦月另外標出當地時刻。",
    navigation: "切換月份",
    previous: "上個月",
    current: "本月",
    next: "下個月",
    jump: "跳到月份",
    submit: "前往",
    day: "{{phase}}，照亮 {{percent}}%",
    quarterDay: "照亮 {{percent}}%",
  },
  quarters: {
    title: "接下來的新月與滿月",
    note: "包含上弦月與下弦月，以{{city}}當地時間表示。",
    phase: "月相",
    date: "日期",
    time: "時刻",
  },
  faq: {
    title: "常見問題",
    phases: {
      question: "為什麼月亮有圓缺？",
      answer:
        "月亮有圓缺，是因為月亮繞著地球轉，從地球看到的受光面大小一直在變。月亮自己不發光，但永遠有半面被太陽照亮：月亮和太陽在同一個方向時，受光面背對我們，就是新月；在相反方向時，整個受光面朝向我們，就是滿月。從一次新月到下一次新月平均約 29.5 天。圓缺和地球的影子無關，月亮進入地球影子時叫做月食。",
    },
    eclipses: {
      question: "為什麼不是每次滿月都有月食？",
      answer:
        "不是每次滿月都有月食，因為月球軌道相對地球軌道傾斜約 5 度，大多數滿月時，月亮會從地球影子的上方或下方經過。滿月剛好落在兩個軌道面的交點附近時，月亮才會進入影子，這樣的時機大約每半年一次。下一次看得到的月食是哪一天，可以查<eclipses>日食與月食時間表</eclipses>。",
    },
    quarters: {
      question: "上弦月和下弦月怎麼分？",
      answer:
        "分辨上弦月和下弦月，最簡單的方法是看時間：上弦月在傍晚高掛天空，大約半夜落下；下弦月大約半夜升起，清晨高掛天空。看形狀則要注意南北半球：在北半球面向南方看，上弦月亮在右半邊，下弦月亮在左半邊；在南半球面向北方看，左右剛好相反。",
    },
  },
};
