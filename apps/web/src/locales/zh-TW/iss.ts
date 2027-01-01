export default {
  meta: {
    title: "國際太空站過境預報：今晚看得到太空站嗎",
    description:
      "下一次用肉眼看得到國際太空站是哪一天、幾點、往哪個方向看、會升到多高，以及未來 7 天的過境時刻與星圖路徑，並用世界地圖標出太空站現在在哪裡上空。可選台北、高雄、香港、東京、倫敦、紐約等城市。",
  },
  name: "國際太空站過境預報",
  // <wbr/> 是可以換行的位置，避免把「太空站」拆成兩行
  title: "{{city}}的<wbr/>國際太空站<wbr/>過境預報",
  // 兩座太空站共用以下的文字，以 station 帶入名稱；天宮專屬的在 tiangong.ts
  station: { iss: "國際太空站", tiangong: "天宮太空站" },
  switchTo: { iss: "看國際太空站的時刻", tiangong: "看天宮太空站的時刻" },
  // 依當地日期與時段選用
  when: {
    today: {
      lateNight: "今天凌晨（{{date}}）{{time}}",
      morning: "今天清晨（{{date}}）{{time}}",
      evening: "今天傍晚（{{date}}）{{time}}",
      night: "今晚（{{date}}）{{time}}",
    },
    tomorrow: {
      lateNight: "明天凌晨（{{date}}）{{time}}",
      morning: "明天清晨（{{date}}）{{time}}",
      evening: "明天傍晚（{{date}}）{{time}}",
      night: "明晚（{{date}}）{{time}}",
    },
    later: {
      lateNight: "{{date}}凌晨 {{time}}",
      morning: "{{date}}清晨 {{time}}",
      evening: "{{date}}傍晚 {{time}}",
      night: "{{date}}晚上 {{time}}",
    },
  },
  duration: {
    underMinute: "不到 1 分鐘",
    minutes_one: "約 {{count}} 分鐘",
    minutes_other: "約 {{count}} 分鐘",
  },
  answer: {
    next: "下一次在{{city}}看得到{{station}}，是{{when}}，持續{{duration}}。",
    inProgress: "{{station}}正在飛過{{city}}的天空，現在抬頭就看得到。",
    // 放在星圖旁，與開頭「下一次」的答案區別
    selected:
      "這是你選的過境，不是下一次：{{when}} 在{{city}}看得到{{station}}，持續{{duration}}。",
    // 接在上面的句子之後，依最高點落在途中、起點或終點選用
    peakBetween: "{{start}}，{{time}} 在{{direction}}方升到最高，仰角 {{altitude}} 度，{{end}}。",
    peakAtStart: "{{start}}，那時就是最高點，接著越飛越低，{{end}}。",
    peakAtStartInProgress: "{{start}}，那時就是最高點，現在越飛越低，{{end}}。",
    peakAtEnd: "{{start}}，接著越飛越高，{{end}}，那裡也是最高點。",
    // 接在下一次過境的說明之後；只比高度，不考慮天氣
    highest: "這 7 天升得最高的一次是{{when}}，仰角 {{altitude}} 度。",
    start: {
      horizon: "它會從{{direction}}方升起",
      shadow: "它會在{{direction}}方仰角 {{altitude}} 度的地方從地球影子中出現",
      twilight: "天色夠暗時，它已經在{{direction}}方仰角 {{altitude}} 度的地方",
      inProgress: "這次 {{time}} 從{{direction}}方仰角 {{altitude}} 度開始",
    },
    end: {
      horizon: "{{time}} 在{{direction}}方落下",
      shadow: "{{time}} 在{{direction}}方仰角 {{altitude}} 度的地方進入地球影子後消失",
      twilight: "{{time}} 在{{direction}}方仰角 {{altitude}} 度的地方因天色變亮而看不見",
    },
    none: "未來 7 天在{{city}}看不到{{station}}。它要升到仰角 10 度以上、當時天色已暗，而且還照得到陽光才看得見，這幾天飛過的時候都不符合。過幾天再回來看，預報會跟著更新。",
    missing:
      "現在暫時無法預報太空站過境，因為沒有 7 天內的軌道資料，用更舊的資料算出來的時刻不準。請過一陣子再回來看，或改用 NASA 的手機 App <nasa>Spot the Station</nasa>。",
  },
  chart: {
    label: "{{city}} {{date}} {{time}} 的星圖，畫出{{station}}從{{start}}方到{{end}}方的路徑",
    caption: "{{date}} {{time}} 的星空，箭頭是太空站飛行的方向。",
    next: "下一次過境",
    selected: "你選的過境",
    backToNext: "回到下一次過境",
  },
  passes: {
    link: "看未來 7 天的過境",
    title: "未來 7 天的過境",
    note: "點選日期，最上方的星圖會換成那一次的路徑。時刻是{{city}}當地時間。仰角是離地平線的高度：手臂伸直，一個拳頭約 10 度，頭頂正上方是 90 度。",
    date: "日期",
    start: "開始",
    peak: "最高",
    end: "結束",
    duration: "持續",
    best: "最值得看",
    show: "{{time}} 的星圖",
    current: "星圖顯示中",
    startReasons: { shadow: "離開影子", twilight: "天色變暗" },
    endReasons: { shadow: "進入影子", twilight: "天色變亮" },
    minutes: "{{count}} 分鐘",
    cloud: "雲量 {{percent}}%",
    cloudMissing: "尚無預報",
    underMinute: "不到 1 分鐘",
    legend:
      "「最值得看」是這 7 天升得最高的一次。「離開影子」與「進入影子」表示太空站在半空中突然出現或消失，沒有標示的是從低空升起或落下。「最高」是看得見的期間裡最高的位置。",
    cloudNote:
      "雲量是最高點那個小時的預報，愈低愈容易看到。「尚無預報」是還沒有那個時刻的雲量，預報只到大約兩天半後，資料整理自 <met>MET Norway</met>（<license>CC BY 4.0</license>）。每個小時的雲量在<stargazing>觀星天氣</stargazing>。",
  },
  now: {
    link: "看太空站現在飛到哪裡",
    title: "太空站現在在哪裡",
    note: "太空站的軌道是一個傾斜的圓圈，攤在平面地圖上就成了波浪。繞完一圈時，地球也自轉了約 23 度，所以下一圈的軌跡會往西移。",
    answer:
      "{{city}}時間 {{time}}，{{station}}在{{region}}上空，高度約 {{altitude}} 公里，時速約 {{speed}} 公里。",
    // 地圖上方看得到的句子，每秒更新
    liveAnswer: "{{city}}時間 {{time}}，{{station}}正在{{region}}上空",
    outdated: "手上的軌跡已經過期，正在重新取得太空站的位置。連上網路後會自動更新。",
    map: {
      label:
        "世界地圖，標出{{station}}與{{city}}的位置、太空站前後各一圈的軌跡，以及正在夜晚的地方",
      labelWithoutStation: "世界地圖，標出{{city}}的位置與正在夜晚的地方",
      legend: "圖例",
      station: "{{station}}",
      past: "過去一圈",
      next: "未來一圈",
      day: "白天",
      night: "夜晚",
    },
    globe: {
      label: "可以轉動的立體地球，拖曳或用方向鍵轉動",
      play: "播放接下來一圈",
      stop: "回到現在",
      return: "回到太空站",
      playing: "播放中：{{answer}}",
      caption:
        "拖曳可以轉動地球。實線是接下來一圈，虛線是剛飛過的一圈，變暗的一段在地球影子裡。離地高度依真實比例，所以斜著看時，軌跡會和正下方的地點錯開。太空站的光點放大了，播放時約 30 秒走完一圈。晝夜是當時的樣子，海上的亮斑是反射的陽光；雲沒有畫出來，城市燈光、海的顏色與大氣的光暈都調整過。",
    },
    facts: {
      region: "所在地區",
      coordinates: "經緯度",
      north: "北緯 {{degrees}}°",
      south: "南緯 {{degrees}}°",
      east: "東經 {{degrees}}°",
      west: "西經 {{degrees}}°",
      altitude: "高度",
      speed: "速度",
      distance: "與{{city}}的直線距離",
      sunlight: "陽光",
      sunlit: "照得到",
      shadow: "在地球影子裡",
      km: "{{value}} 公里",
      kmPerHour: "時速 {{value}} 公里",
    },
  },
  faq: {
    title: "常見問題",
    look: {
      question: "國際太空站看起來像什麼？",
      answer:
        "國際太空站看起來像一顆很亮的星星，幾分鐘內就橫越天空。NASA 說它在晴朗的夜裡<brightness>和金星差不多亮</brightness>，用肉眼就看得到，不需要望遠鏡。",
    },
    train: {
      question: "天上一排整齊的光點是什麼？",
      answer:
        "那不是太空站，是剛發射不久的星鏈（Starlink）衛星。<earthsky>發射後一兩天，幾十顆衛星排成一列，像一串移動的光點</earthsky>；臺北市立天文館說，<cna>它們慢慢分散、展開遮陽板後，亮度會降到肉眼看不見，大約要一週</cna>。太空站只有一個光點，而且亮得多。",
    },
    crew: {
      question: "現在太空站上有誰？",
      answer:
        "太空人每隔幾個月輪替一次。現在是哪些人，請看 <nasa>NASA 的遠征隊清單</nasa>（英文），點目前的那一隊就有名單。",
    },
    tiangong: {
      question: "天宮太空站也看得到嗎？",
      answer:
        "看得到。中國的天宮太空站<space>肉眼也看得到</space>，看起來和國際太空站很像，也是不會閃爍、穩定移動的亮點，只是比較小，通常也比較暗。這一頁只算國際太空站，時刻和方向都對不上時，請到<passes>天宮太空站過境預報</passes>查同一座城市。",
    },
    plane: {
      question: "怎麼分辨太空站和飛機？",
      answer:
        "太空站的光是穩定的，<spot>不會閃燈，也不會轉彎</spot>，飛機則有一閃一閃的燈。太空站看起來也比一般飛機快得多，它的時速約 2 萬 8 千公里，飛機大約只有 1,000 公里。",
    },
    vanish: {
      question: "太空站為什麼會飛到一半突然消失？",
      answer:
        "太空站飛到一半消失，是因為它<faq>進入了地球的影子</faq>。我們看到的是太空站反射的陽光，照不到陽光就看不見，但它還在繼續飛。反過來，它離開影子時會在半空中突然出現。",
    },
    gaps: {
      question: "為什麼有時好幾天都看不到太空站？",
      answer:
        "好幾天看不到，是因為太空站只有在地面天色已暗、高空的它還照得到陽光時才看得見，通常是日落後或日出前的幾小時內。它每次飛過同一個地方的時刻都不一樣，有一段時間會剛好都落在白天，或落在它也進入影子的深夜。NASA 說，同一個地方看得到的次數<faq>從一個月一次到一週好幾次都有</faq>。",
    },
    orbit: {
      question: "太空站多久繞地球一圈？",
      answer:
        "太空站大約 93 分鐘繞地球一圈，一天繞 15 到 16 圈。它每繞一圈就穿過一次白天和黑夜，所以太空人<sunrises>一天會看到約 16 次日出和日落</sunrises>。",
    },
    retirement: {
      question: "太空站會用到什麼時候？",
      answer: "除役的時間還可能改，最新的計畫請看 <nasa>NASA 的說明</nasa>（英文）。",
    },
  },
  sources: {
    title: "資料來源與限制",
    data: "過境時刻與太空站現在的位置依 <issData>Where the ISS at?</issData> 提供的軌道資料計算，這份軌道資料的時間是 {{date}} {{time}}（{{city}}時間）。",
    changes: "太空站不時會調整軌道，調整後過境的時刻會跟著改變，出門前請再看一次這一頁。",
    map: "世界地圖與所在地區取自公共領域的 <naturalEarth>Natural Earth</naturalEarth>；立體地球的表面與夜間燈光取自 <textures>Solar System Scope</textures>（<license>CC BY 4.0</license>，依 NASA 的影像製作，本站縮小並調整顏色）。地區以約 200 公里見方的格子判定，靠近海岸或邊界時可能是隔壁的地區。",
    limits:
      "這裡只列出仰角 10 度以上、天色已暗、太空站又照得到陽光的過境，不預報亮度，除了清單上的雲量預報，也沒有考慮其他天氣、地形與大樓遮擋。",
  },
};
