import type { SunCrossings } from "@/lib/astronomy/sun-times";

type Moments = Record<keyof SunCrossings, { name: string; text: string }>;

export default {
  meta: {
    title: "日出日落時間：今天幾點日出、幾點天黑",
    description:
      "查任何一天的日出與日落時刻，附白天長度、黃金時刻、藍調時刻、第一道曙光與太陽升起的方向。台灣各地、香港、東京等 14 個城市，1900 到 2100 年都查得到。",
  },
  name: "日出日落",
  title: {
    // 只在 <wbr/> 與空格斷行，日期才不會被拆開
    today: "{{city}}今天<wbr/>幾點日出日落？",
    other: "{{city}} {{date}}<wbr/>幾點日出日落？",
  },
  controls: {
    label: "選擇日期",
    date: "查哪一天（1900 到 2100 年）",
    previous: "前一天",
    next: "後一天",
    today: "今天",
    submit: "查詢",
  },
  answer: {
    sunrise: "日出",
    sunset: "日落",
    direction: "{{direction}}方 {{azimuth}} 度",
    // 只有看今天時才有
    now: {
      beforeSunrise: "離日出還有 {{duration}}",
      daytime: "離日落還有 {{duration}}",
      afterSunset: "今天已經日落，明天 {{time}} 日出",
    },
    daylight: {
      longer: "白天有 {{length}}，比前一天長 {{difference}}。",
      shorter: "白天有 {{length}}，比前一天短 {{difference}}。",
      same: "白天有 {{length}}，和前一天一樣長。",
    },
    evening:
      "傍晚 {{golden}} 到 {{blue}} 是黃金時刻，接著到 {{civil}} 是藍調時刻。{{dusk}} 天黑，{{dark}} 天色全黑。",
    eveningWithoutDarkness:
      "傍晚 {{golden}} 到 {{blue}} 是黃金時刻，接著到 {{civil}} 是藍調時刻。{{dusk}} 天黑，但整夜都不會全黑。",
  },
  spots: "台灣看日出、日落的地點，幾點看得到太陽",
  streets: "下一次懸日是哪天",
  duration: {
    both: "{{hours}} 小時 {{minutes}} 分",
    hours: "{{hours}} 小時",
    minutes: "{{minutes}} 分鐘",
  },
  // 和前一天相差的長度
  difference: {
    both: "{{minutes}} 分 {{seconds}} 秒",
    minutes: "{{minutes}} 分",
    seconds: "{{seconds}} 秒",
  },
  nextDay: "隔天 {{time}}",
  path: {
    label:
      "{{city}} {{date}}太陽走過天空的路徑圖。{{sunrise}} 從{{sunriseDirection}}方升起，{{noon}} 在{{noonDirection}}方最高，仰角 {{altitude}} 度，{{sunset}} 從{{sunsetDirection}}方落下。",
    caption: "{{noon}} 最高，在{{direction}}方，仰角 {{altitude}} 度。",
    dots: "小點每小時一個。",
    dotsWithSun: "小點每小時一個，大圓點是太陽現在的位置。",
    // 圖上有畫出來的至日路徑；和當天幾乎重疊的不畫
    references: {
      both: "細線是白天最長的 {{longest}}和最短的 {{shortest}}。",
      longest: "細線是白天最長的 {{longest}}。",
      shortest: "細線是白天最短的 {{shortest}}。",
    },
  },
  sky: {
    title: "這一天的天空",
    label: "時刻",
    play: "播放",
    pause: "暫停",
    stops: { dawn: "曙光", sunrise: "日出", noon: "正午", sunset: "日落", dark: "天黑" },
    phases: {
      night: "天色全黑",
      astronomical: "天文曙暮光",
      nautical: "航海曙暮光",
      blue: "藍調時刻",
      golden: "黃金時刻",
      day: "白天",
    },
    above: "{{phase}}，太陽在地平線上 {{altitude}} 度",
    below: "{{phase}}，太陽在地平線下 {{altitude}} 度",
    still: "台北日落前 10 分鐘，在海邊朝太陽看到的天空。",
    live: "在{{city}}的海邊朝太陽看。拖曳滑桿或按上面的時刻，看天色怎麼變。",
    note: "天空和晚霞的顏色依<atmosphere>大氣散射</atmosphere>計算，太陽與星星的位置依當地的時刻計算。雲和海浪是示意，沒有畫出月亮和行星；對比、色彩和銀河都比肉眼看到的濃，實際的天色也會隨雲量和空氣改變。",
  },
  light: {
    title: "一天的光線",
    note: "時刻是{{city}}當地時間。曙光和暮光以太陽在地平線下幾度來分；黃金時刻和藍調時刻沒有官方定義，這裡用攝影 App 常用的範圍。",
    morning: "清晨",
    evening: "傍晚",
    now: "現在 {{time}}",
    never: "這一晚不會全黑",
    moments: {
      morning: {
        astronomical: {
          name: "天文曙光",
          text: "太陽在地平線下 18 度。天空開始轉亮，最暗的星先看不見。",
        },
        nautical: { name: "航海曙光", text: "太陽在地平線下 12 度。開始看得出海平線。" },
        civil: {
          name: "第一道曙光",
          text: "也叫民用曙光，太陽在地平線下 6 度。地面的東西開始看得清楚，藍調時刻從這時開始。",
        },
        blue: { name: "黃金時刻開始", text: "太陽在地平線下 4 度。藍調時刻結束，天邊轉成橘黃。" },
        horizon: { name: "日出", text: "太陽的上緣碰到地平線。" },
        golden: { name: "黃金時刻結束", text: "太陽在地平線上 6 度。光線轉白。" },
      } satisfies Moments,
      evening: {
        golden: { name: "黃金時刻開始", text: "太陽在地平線上 6 度。光線轉黃。" },
        horizon: { name: "日落", text: "太陽的上緣沒入地平線。" },
        blue: { name: "藍調時刻開始", text: "太陽在地平線下 4 度。黃金時刻結束，天空轉成深藍。" },
        civil: {
          name: "民用暮光結束",
          text: "太陽在地平線下 6 度。藍調時刻結束，戶外活動通常要開燈。",
        },
        nautical: {
          name: "天黑",
          text: "航海暮光結束，太陽在地平線下 12 度。看不清楚海平線，可以開始觀星。",
        },
        astronomical: {
          name: "天色全黑",
          text: "天文暮光結束，太陽在地平線下 18 度。適合看銀河和暗的星。",
        },
      } satisfies Moments,
    },
  },
  noon: {
    title: "正午的太陽有多高？",
    note: "正午是太陽升到最高的時刻。時鐘用的是整個時區共用的時間，有些地方夏天還會調快一小時；地軸傾斜、地球繞太陽的快慢也會變，所以正午多半不是 12:00。南北回歸線之間的地方，每年有兩天太陽會經過頭頂，影子縮到幾乎看不見，這就是「立竿無影」，前後幾天也差不多。",
    summary:
      "{{time}} 太陽升到最高，仰角\u00a0{{altitude}}\u00a0度。1\u00a0公尺高的竿子，影子長 {{shadow}}，指向{{direction}}方。",
    overhead:
      "{{time}} 太陽幾乎在頭頂，仰角\u00a0{{altitude}}\u00a0度。1\u00a0公尺高的竿子，影子{{shadow}}。",
    length: "{{centimeters}}\u00a0公分",
    none: "不到\u00a01\u00a0公分",
    shortest: "{{year}} 年正午影子最短",
    longest: "{{year}} 年正午影子最長",
    altitude: "仰角 {{altitude}} 度",
  },
  year: {
    title: "{{year}} 年的日出日落",
    note: "上下是一天的時刻，左右是一年的日期。亮的部分是白天，愈外側愈暗。",
    hint: "點圖上任何一天，或用方向鍵換日期。",
    slider: "選擇日期",
    label: "{{city}} {{year}} 年每一天的日出、日落與天色全黑時刻。",
    day: "白天",
    extremes: {
      earliestSunrise: "最早的日出",
      latestSunrise: "最晚的日出",
      earliestSunset: "最早的日落",
      latestSunset: "最晚的日落",
      longestDay: "白天最長",
      shortestDay: "白天最短",
    },
    clock: "有日光節約時間的日子，以當時的時鐘表示，因此日出和日落會突然差一小時。",
  },
  month: {
    title: "{{month}}的日出日落時刻表",
    note: "時刻是{{city}}當地時間，四捨五入到分。白天長度以取整前的時刻計算，和表上的時刻相減可能差 1 分鐘。",
    navigation: "切換月份",
    previous: "上個月",
    next: "下個月",
    date: "日期",
    sunrise: "日出",
    sunset: "日落",
    daylight: "白天長度",
  },
  faq: {
    title: "常見問題",
    firstLight: {
      question: "「第一道曙光」和日出有什麼不同？",
      answer:
        "「第一道曙光」比日出早。它<museum>通常是指民用曙光</museum>，也就是太陽中心還在地平線下 6 度的時候，天空已經亮到看得清楚地面。在台北，再過 23 到 26 分鐘，太陽才會露出來。",
    },
    definition: {
      question: "為什麼我看到的日出比較晚？",
      answer:
        "多半是山或大樓擋住了太陽。日出和日落指的是<usno>太陽上緣碰到地平線的時刻</usno>，計算時假設地平線是平的，沒有東西遮擋。阿里山、日月潭這些地方，可以查<spots>算進山之後的時刻</spots>。反過來說，站在高處看得比較遠，會早一點看到日出。大氣也會把光線折彎，所以日出那一刻，<hko>太陽中心其實還在地平線下大約 0.8 度</hko>。",
    },
    golden: {
      question: "黃金時刻和藍調時刻是什麼時候？",
      answer:
        "黃金時刻是日出後和日落前後、光線又低又黃的時候；藍調時刻是太陽在地平線下不深、天空變成深藍的時候。<golden>黃金時刻</golden>和<blue>藍調時刻</blue>都沒有官方定義，這裡用<photopills>攝影 App 常用的範圍</photopills>：太陽在地平線上 6 度到地平線下 4 度是黃金時刻，地平線下 4 到 6 度是藍調時刻。雲量和空氣品質會影響實際的顏色。",
    },
    dark: {
      question: "日落之後多久才會天黑？",
      answer:
        "在台北，日落後 23 到 26 分鐘，<usno>戶外活動通常就要開燈</usno>；49 到 57 分鐘後天黑，可以開始觀星；1 小時 16 分到 1 小時 29 分後，天色才會全黑。緯度愈高，天黑得愈慢：倫敦從 5 月下旬到 7 月下旬，整夜都不會全黑。",
    },
    solstice: {
      question: "為什麼日落最早的那天不是冬至？",
      answer:
        "因為時鐘和太陽走得不一樣快。從 11 月中到 2 月初，<usno>太陽每天到達正南方的時刻，都比前一天晚幾秒到半分鐘</usno>，日出和日落也跟著往後延。所以台北的日落在 11 月底最早，日出在 1 月中旬最晚，白天最短的才是冬至那天。冬至和其他節氣是哪一天，可以查<terms>二十四節氣</terms>。",
    },
  },
  sources: {
    title: "資料來源與限制",
    engine:
      "時刻由本站以天文公式計算，並和 <engine>Astronomy Engine</engine>、<usno>美國海軍天文台</usno>與臺北天文館的<almanac>天文年鑑</almanac>核對。以天文館的位置計算 2027 年的三千多個時刻，99% 和年鑑的分鐘數相同，其餘差 1 分鐘。這裡的城市以市區的一個點為準，和年鑑、<cwa>中央氣象署</cwa>公布的時刻可能差 1 分鐘左右。太陽經過香港頭頂的日期，也和<hko>香港天文台</hko> 2025 到 2028 年公布的核對過；計算的位置不同，可能差 1 天。",
    limits:
      "這裡沒有考慮山、建築與海拔。大氣折射也會隨天氣改變，<accuracy>就算地平線沒有遮擋，實際時刻也可能差 1 分鐘以上</accuracy>。",
    links:
      "天黑之後能看什麼，可以查<tonight>今晚的星空</tonight>、<stargazing>今晚適不適合觀星</stargazing>和<moon>月亮幾點升起</moon>。",
  },
};
