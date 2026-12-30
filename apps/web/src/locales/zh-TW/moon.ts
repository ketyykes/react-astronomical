export default {
  meta: {
    title: "月相｜今晚幾點看得到月亮、農曆月曆與月出月落",
    // 頁面標題另外帶上顯示中的月份
    monthTitle: "月相：今晚幾點看得到月亮、{{month}}月曆與月出月落",
    description:
      "今晚幾點看得到月亮、月面亮多少，以及下一次滿月和新月是哪一天。可以查 1900 到 2100 年任何一天的月相、農曆、月出與月落，時刻以你選的城市當地時間表示。",
  },
  name: "月相",
  sky: "看這一晚的星空",
  title: { tonight: "{{city}}<wbr/>今晚的月亮", other: "{{city}}<wbr/>{{date}}<wbr/>的月亮" },
  controls: {
    label: "選擇日期",
    date: "日期",
    previous: "前一天",
    next: "後一天",
    current: "今晚",
    submit: "查詢",
  },
  answer: {
    // 前後約半天內都算，因此不說「就是」
    near: "接近{{phase}}",
    // 晚上什麼時候看得到
    visibility: {
      all: "{{phase}}，整晚看得到。",
      afterRise: "{{phase}}，{{time}} 升起後看得到。",
      beforeSet: "{{phase}}，傍晚就看得到，{{time}} 落下。",
      // 很細的月亮，只在日出前或日落後的低空
      dawn: "{{phase}}，{{time}} 升起，日出前在東邊低空。",
      dusk: "{{phase}}，日落後在西邊低空，{{time}} 落下。",
      none: "{{phase}}，整晚看不到。",
    },
    nextDay: "隔天 {{time}}",
    onDate: "{{date}} {{time}}",
    now: {
      up: "現在（{{time}}）月亮在天上，月面有 {{percent}}% 被照亮。",
      down: "現在（{{time}}）月亮在地平線下，月面有 {{percent}}% 被照亮。",
    },
    lunar: "農曆{{lunar}}。",
    festival: "農曆{{lunar}}，{{festival}}。",
    next: "下一次{{phase}}是 {{date}} {{time}}，{{countdown}}。",
    today: "就在今天",
    tomorrow: "就是明天",
    days: "還有 {{days}} 天",
    // 選了其他日期時，從那一天算起
    following: "{{phase}}是 {{date}} {{time}}，{{countdown}}。",
    sameDay: "就在這一天",
    dayAfter: "也就是隔天",
    daysLater: "{{days}} 天後",
  },
  // 那天晚上月亮旁邊的行星與亮星
  neighbors: {
    closest: "離月亮最近的是{{name}}：{{time}} 最靠近，在月亮{{side}} {{separation}} 度。",
    hidden: "{{name}}會被月亮遮住一段時間，{{time}} 在月亮後面。",
    others: "附近還有{{list}}。",
    // 每一項各自最靠近的時刻
    item: "{{name}}（{{time}} 在{{side}} {{separation}} 度）",
    itemHidden: "{{name}}（{{time}} 被月亮遮住）",
    scale: "伸直手臂，一個拳頭大約 10 度。",
    none: "這一晚月亮旁邊 10 度內，沒有肉眼看得到的行星，也沒有一等星。太靠近地平線的不算。",
    chart: "看那一刻的星圖",
  },
  disc: {
    label: "{{city}}看到的月面：{{phase}}，照亮 {{percent}}%",
    southern: "這是南半球看到的方向，和北半球相比，上下左右都相反。",
  },
  facts: {
    illumination: "照亮比例",
    rise: "月出",
    transit: "升到最高",
    altitude: "仰角 {{altitude}}°",
    set: "月落",
    distance: "與地球的距離",
    kilometers: "{{distance}} 公里",
  },
  calendar: {
    title: "{{month}}的月相",
    note: "月面是{{city}}每天晚上 9 點的樣子，數字下方是農曆；新月、上弦月、滿月與下弦月另外標出當地時刻。點日期可以看那一天的月亮。",
    navigation: "切換月份",
    previous: "上個月",
    current: "本月",
    next: "下個月",
    jump: "跳到月份",
    submit: "前往",
    day: "{{phase}}，照亮 {{percent}}%",
    quarterDay: "照亮 {{percent}}%",
  },
  times: {
    title: "{{month}}的月出與月落",
    note: "以{{city}}的當地日期排列，照亮比例是晚上 9 點的數字。月亮平均每天晚大約 50 分鐘升起，所以每個月大約有一天沒有月出、一天沒有月落。",
    date: "日期",
    rise: "月出",
    set: "月落",
    illumination: "照亮",
    none: "沒有",
  },
  quarters: {
    title: "接下來的新月與滿月",
    note: "包含上弦月與下弦月，以{{city}}當地時間表示。",
    phase: "月相",
    date: "日期",
    time: "時刻",
    years: "一整年的滿月、中秋與超級月亮",
    year: "{{year}} 年",
  },
  faq: {
    title: "常見問題",
    delay: {
      question: "月亮為什麼每天晚一點升起？",
      answer:
        "月亮每天大約晚 50 分鐘升起，因為它繞著地球往東走，地球自轉一圈之後，還要多轉一會兒才追得上。所以同一個時間看月亮，每天的位置都不同：新月和太陽一起升落，整晚看不到；滿月大約日落時升起、日出時落下；再過幾天，就要等到半夜才升起。在台灣每天大約差 30 到 70 分鐘，緯度愈高，變化愈大。",
    },
    daytime: {
      question: "白天為什麼也看得到月亮？",
      answer:
        "白天看得到月亮很正常：平均起來，白天有一半的時間月亮也在天上，而且亮到在藍天裡看得出來。上弦月前後在下午，下弦月前後在上午，最容易看到。滿月要到日落前後才升起，新月離太陽太近，這兩種時候白天看不到。",
    },
    neighbor: {
      question: "月亮旁邊那顆很亮的星是什麼？",
      answer:
        "通常是行星。月亮和行星在天上走的路線幾乎相同，月亮每個月都會經過每一顆行星旁邊；最亮的多半是金星或木星，其次是火星和土星。也可能是畢宿五、北河三、軒轅十四、角宿一或心宿二這幾顆亮星。這一頁的開頭會列出你選的那一晚有哪幾顆，各在月亮的哪一邊。它們只是看起來靠近：月亮離我們大約 38 萬公里，金星最近的時候也有大約 100 倍遠。",
    },
    phases: {
      question: "為什麼月亮有圓缺？",
      answer:
        "月亮有圓缺，是因為月亮繞著地球轉，從地球看到的受光面大小一直在變。月亮自己不發光，但永遠有半面被太陽照亮：月亮和太陽在同一個方向時，受光面背對我們，就是新月；在相反方向時，整個受光面朝向我們，就是滿月。從一次新月到下一次新月平均約 29.5 天。圓缺和地球的影子無關，月亮進入地球影子時叫做月食。",
    },
    quarters: {
      question: "上弦月和下弦月怎麼分？",
      answer:
        "分辨上弦月和下弦月，最簡單的方法是看時間：上弦月在傍晚高掛天空，大約半夜落下；下弦月大約半夜升起，清晨高掛天空。看形狀則要注意南北半球：在北半球面向南方看，上弦月亮在右半邊，下弦月亮在左半邊；在南半球面向北方看，左右剛好相反。",
    },
    illusion: {
      question: "月亮剛升起時，為什麼看起來特別大？",
      answer:
        "月亮剛升起時看起來特別大，是眼睛的錯覺，月亮並沒有變大。用手機以相同的倍率，在低空和高空各拍一張，兩張照片裡的月亮一樣寬。這種錯覺已經被討論了幾千年，原因<illusion>到現在還沒有公認的解釋</illusion>。",
    },
    eclipses: {
      question: "為什麼不是每次滿月都有月食？",
      answer:
        "不是每次滿月都有月食，因為月球軌道相對地球軌道傾斜約 5 度，大多數滿月時，月亮會從地球影子的上方或下方經過。滿月剛好落在兩個軌道面的交點附近時，月亮才會進入影子，這樣的時機大約每半年一次。下一次看得到的月食是哪一天，可以查<eclipses>日食與月食時間表</eclipses>。",
    },
  },
  sources: {
    title: "資料來源與限制",
    engine:
      "朔弦望的時刻由 <engine>Astronomy Engine</engine> 算出；每天的月相、月出與月落用 Jean Meeus《Astronomical Algorithms》的公式計算。2027 年的朔弦望和<almanac>臺北市立天文科學教育館的天文年鑑</almanac>完全相同，台北的月出與月落相差不超過 1 分鐘。",
    lunar:
      "農曆依照<hko>香港天文台的公曆與農曆日期對照表</hko>，1901 到 2100 年每一天都核對過，全世界的城市都使用同一份農曆。",
    limits:
      "月出與月落以月亮的上緣碰到平坦的地平線為準；有山或大樓時，會晚一點升起、早一點落下。這裡沒有算進天氣，雲多不多可以看<stargazing>觀星天氣</stargazing>。",
  },
};
