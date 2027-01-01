export default {
  meta: {
    title: "太陽今天在哪個星座？13 個星座的日期，和占星的差別",
    description:
      "查今天或任何一天太陽在哪個星座。太陽一年會經過 13 個星座，包含蛇夫座，這裡列出每一個的日期與天數，並和占星的日期對照。",
  },
  name: "太陽在哪個星座",
  title: "太陽今天在{{name}}",
  // 選了其他日期時的標題
  dayTitle: "{{date}}，太陽在{{name}}",
  controls: {
    label: "選擇日期",
    date: "查哪一天",
    previous: "前一天",
    next: "後一天",
    current: "今天",
    submit: "查詢",
  },
  cityLabel: "日期以哪個城市為準",
  period: "{{from}}到 {{to}}",
  answer: {
    period_one:
      "{{from}}到 {{to}}這 {{count}} 天，從地球看過去，太陽都在<constellation>{{name}}</constellation>的前面。",
    period_other:
      "{{from}}到 {{to}}這 {{count}} 天，從地球看過去，太陽都在<constellation>{{name}}</constellation>的前面。",
    sign: "占星說的是{{sign}}。占星從春分算起，每 30 度換一個星座，但春分時太陽的位置兩千多年來已經移了大約一個星座。",
    sameSign: "占星說的也是{{sign}}，這一天兩邊剛好相同。",
    ophiuchus: "蛇夫座是 {{from}}到 {{to}}，占星沒有這個星座。",
    inOphiuchus: "占星的 12 個星座裡沒有蛇夫座。",
  },
  // 占星的星座，名稱採用台灣常見的說法，和天文學的名稱不完全相同
  signs: {
    ari: "牡羊座",
    tau: "金牛座",
    gem: "雙子座",
    cnc: "巨蟹座",
    leo: "獅子座",
    vir: "處女座",
    lib: "天秤座",
    sco: "天蠍座",
    sgr: "射手座",
    cap: "摩羯座",
    aqr: "水瓶座",
    psc: "雙魚座",
  },
  ring: {
    label: "從地球看出去的方向：太陽在{{name}}，占星是{{sign}}",
    caption:
      "中央是地球，旁邊的圓點是太陽，方向是實際的，距離不照比例。外圈是天文學的 13 個星座，有大有小；內圈是占星的 12 個星座，一樣大。反白的是太陽這一天所在的那一格。",
  },
  table: {
    title: "一年經過的 13 個星座",
    note: "從太陽這一天所在的星座開始，往後排一圈。日期以{{city}}中午太陽的位置為準，每年可能差一天。",
    constellation: "星座",
    dates: "太陽經過的日期",
    sign: "占星的日期",
    days_one: "{{count}} 天",
    days_other: "{{count}} 天",
    now: "現在",
    selected: "這一天",
    noSign: "占星沒有",
  },
  faq: {
    title: "常見問題",
    difference: {
      question: "為什麼和占星的日期差了快一個月？",
      answer:
        "占星的日期從春分算起，每 30 度換一個星座。地球的自轉軸會<precession>慢慢擺動，約 26,000 年一圈</precession>，春分時太陽的位置也跟著移動，兩千多年下來已經移了大約一個星座。占星沒有跟著改，所以占星說太陽在射手座的時候，天上的太陽大多還在天秤座、天蠍座或蛇夫座。",
    },
    ophiuchus: {
      question: "NASA 改了星座，加上蛇夫座嗎？",
      answer:
        "沒有。NASA 在 2016 年說明過：<nasa>他們沒有更改星座，只是做了計算</nasa>。太陽本來就會經過蛇夫座，是古代的巴比倫人把太陽走的路分成 12 份時，沒有把它算進去。",
    },
    visible: {
      question: "太陽所在的星座，晚上看得到嗎？",
      answer:
        "看不到。它和太陽在同一個方向，白天和太陽一起在天上，被陽光蓋過去了。大約再過半年，它會在半夜升到最高，那時最好找。今晚看得到哪些，可以看<constellations>星座頁</constellations>。",
    },
    change: {
      question: "這些日期每年都一樣嗎？",
      answer:
        "幾乎一樣，相近的幾年最多差一天，因為一年不是剛好 365 天。時間拉長就會慢慢往後移：自轉軸約 26,000 年擺動一圈，換算下來大約每 70 年晚一天。",
    },
  },
  sources: {
    title: "資料來源與限制",
    method:
      "太陽的位置與所在的星座由 <engine>Astronomy Engine</engine> 計算，星座的範圍是國際天文學聯合會定的界線。<earthsky>EarthSky 也列出了 2018 年的日期</earthsky>，因為年份、時區與算法不同，會差一兩天。",
    signs:
      "占星的日期是把太陽從春分點起走過的路，每 30 度分成一份算出來的。太陽換星座的那一天，以中午在哪一邊為準，所以可能和別處寫的差一天。",
  },
};
