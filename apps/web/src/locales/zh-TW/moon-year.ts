export default {
  meta: {
    title: "{{year}} 年滿月時間表｜中秋、超級月亮與月食",
    description:
      "{{year}} 年每一次滿月與新月的日期、時刻與農曆，標出中秋節、超級月亮、最大與最小的滿月，以及哪一次有月食。可以換成不同城市的當地時間。",
  },
  title: "{{year}} 年的滿月",
  navigation: { switch: "切換年份", label: "其他年份", previous: "前一年", next: "後一年" },
  summary: {
    total: "{{year}} 年有 {{number}} 次滿月，最大的是 {{date}}。",
    midAutumn: {
      same: "中秋節是 {{festival}}，月亮在當天 {{time}} 最圓。",
      next: "中秋節是 {{festival}}，月亮在隔天 {{time}} 最圓。",
      other: "中秋節是 {{festival}}，月亮在 {{date}} {{time}} 最圓。",
    },
    super: "超級月亮有 {{number}} 次：{{dates}}。",
  },
  compare: {
    note: "兩個月亮依實際看到的比例畫出，最大的比最小的寬 {{percent}}%。它們相隔好幾個月，分開看幾乎分辨不出來。",
    largest: "最大的滿月",
    smallest: "最小的滿月",
    distance: "{{distance}} 公里",
  },
  eclipse: {
    visible: "{{kind}}，{{city}}看得到",
    faint: "{{kind}}，肉眼很難察覺",
    hidden: "{{kind}}，{{city}}看不到",
  },
  lunar: "農曆{{lunar}}",
  full: {
    title: "每一次滿月",
    note: "以{{city}}當地時間表示，距離從地球中心算起。點日期可以看那一天的月出與月落。",
    date: "日期",
    time: "時刻",
    distance: "距離（公里）",
    tags: {
      largest: "年度最大",
      smallest: "年度最小",
      super: "超級月亮",
      blue: "藍月",
      midAutumn: "離中秋節（{{date}}）最近",
    },
  },
  new: {
    title: "每一次新月",
    note: "新月前後整晚沒有月光，最適合看星星與銀河。在台灣，新月那一天就是農曆初一。",
  },
  faq: {
    title: "常見問題",
    midAutumn: {
      question: "中秋節的月亮最圓嗎？",
      answer:
        "不一定，最常見的是隔天才最圓。1900 到 2100 年的 201 次中秋裡，月亮在農曆八月十五最圓的有 76 次，十六有 97 次，十七有 28 次，所以「十五的月亮十六圓」大約一半的年份成立。這是因為農曆初一是新月那一天，而從新月到滿月要 13.9 到 15.6 天，不是固定的。不過中秋節晚上 9 點，月面至少有 96% 被照亮，肉眼看起來都是圓的。",
    },
    super: {
      question: "什麼是超級月亮？",
      answer:
        "超級月亮是離地球特別近的滿月，看起來稍大、稍亮。它<nasa>不是正式的天文名詞</nasa>，也沒有統一的標準；這裡和 <list>Fred Espenak 的清單</list>相同：月球繞地球一圈，距離有近有遠，滿月時落在最近的一成範圍內才算。和一年裡最小的滿月相比，最多寬 14%、亮 30%，但沒有兩個月亮可以並排比較，很難用肉眼看出來。",
    },
    blue: {
      question: "為什麼有的年份有 13 次滿月？什麼是藍月？",
      answer:
        "因為 12 次滿月只要 354 天左右，比一年少 11 天，每隔兩三年就會多出一次。多出來的時候，某個月份會有兩次滿月，第二次俗稱藍月，<blue>和顏色無關</blue>。另一種說法是一季有四次滿月時的第三次；這裡標示的是同一個月的第二次。",
    },
  },
  sources: {
    title: "資料來源",
    engine:
      "滿月與新月的時刻、距離由 <engine>Astronomy Engine</engine> 算出，四捨五入到分。2027 年的時刻和<almanac>臺北市立天文科學教育館的天文年鑑</almanac>完全相同，最大與最小滿月的距離相差約 10 公里。",
    lunar: "農曆依照<hko>香港天文台的公曆與農曆日期對照表</hko>。",
    links:
      "某一天幾點看得到月亮，可以查<moon>月相</moon>；月食在哪裡看得到、幾點開始，可以查<eclipses>日食與月食</eclipses>。",
    calendar: "這一年的流星雨與行星，都列在<calendar>{{year}} 年的天象</calendar>。",
  },
};
