export default {
  meta: {
    title: "極光預報：Kp 指數、機率地圖與未來三晚",
    description:
      "現在的地磁活動、接下來三天每 3 小時的 Kp 指數、南北半球的極光機率地圖，以及黃刀鎮、費爾班克斯、冰島、特羅姆瑟等地未來三晚的天黑時段與月光，並附 27 天展望。整理自 NOAA 的資料。",
  },
  name: "極光預報",
  answer: {
    now: {
      quiet: "目前地磁活動平靜，Kp {{kp}}。",
      unsettled: "目前地磁略有擾動，Kp {{kp}}。",
      active: "目前地磁活躍，Kp {{kp}}。",
      storm: "目前正在發生{{storm}}（{{scale}}），Kp {{kp}}。",
    },
    peak: "接下來三天最高是 Kp {{kp}}，在 {{when}}。",
    peakStorm: "接下來三天最高是 Kp {{kp}}，達到{{storm}}（{{scale}}），在 {{when}}。",
    peakQuiet: "接下來三天預報都平靜，最高 Kp {{kp}}。",
    peakSame: "接下來三天最高也是 Kp {{kp}}。",
    when: "{{date}} {{start}} 到 {{end}}（台灣時間）",
    whenNextDay: "{{date}} {{start}} 到隔天 {{end}}（台灣時間）",
    missingKp:
      "現在暫時取不到 Kp 預報。過幾分鐘再回來看，或直接看 <forecast>NOAA 的三天預報</forecast>。",
    missing:
      "現在暫時取不到極光資料。過幾分鐘再回來看，或直接看 NOAA 的<map>機率地圖</map>和<forecast>三天預報</forecast>。各地幾點天黑由本站計算，下面照常列出。",
  },
  map: {
    navigation: "地圖的半球",
    hemispheres: { north: "北半球", south: "南半球" },
    label: {
      north: "以北極為中心的地圖，畫出 {{time}} 的極光機率、天已經黑的地方，以及{{places}}的位置。",
      south: "以南極為中心的地圖，畫出 {{time}} 的極光機率、天已經黑的地方，以及{{places}}的位置。",
    },
    caption: "{{date}} {{time}}（台灣時間）的極光機率。模型只能算到大約一小時後。",
    highest: "機率最高的地方達到 {{percent}}%。",
    low: "這個半球的機率都不到 5%。",
    probability: "極光機率（%）",
    dark: "天已經黑",
    missing: "極光機率地圖暫時取不到，可以先看 <map>NOAA 的機率地圖</map>。",
  },
  nights: {
    title: "{{place}}接下來三晚",
    note: {
      behind: "時刻是{{place}}當地時間，比台灣慢 {{hours}} 小時。",
      ahead: "時刻是{{place}}當地時間，比台灣快 {{hours}} 小時。",
    },
    noteWithChange: {
      behind: "時刻是{{place}}當地時間，比台灣慢 {{hours}} 小時，{{date}}起慢 {{nextHours}} 小時。",
      ahead: "時刻是{{place}}當地時間，比台灣快 {{hours}} 小時，{{date}}起快 {{nextHours}} 小時。",
    },
    picker: "極光地點",
    chance: {
      north:
        "模型算出{{place}}上空 {{time}} 的極光機率是 {{overhead}}%，往北 5 個緯度內最高 {{poleward}}%。",
      south:
        "模型算出{{place}}上空 {{time}} 的極光機率是 {{overhead}}%，往南 5 個緯度內最高 {{poleward}}%。",
    },
    chanceSame: {
      north:
        "模型算出{{place}}上空 {{time}} 的極光機率是 {{overhead}}%，往北 5 個緯度內也不會更高。",
      south:
        "模型算出{{place}}上空 {{time}} 的極光機率是 {{overhead}}%，往南 5 個緯度內也不會更高。",
    },
    distant: "極光離得遠時，會出現在靠近地平線的天邊。",
    daylight: "那裡現在天色不夠暗，有極光也看不到。",
    now: "進行中",
    dark: "天黑",
    range: "{{start}} 到 {{end}}",
    rangeNextDay: "{{start}} 到隔天 {{end}}",
    rangeAfterMidnight: "隔天 {{start}} 到 {{end}}",
    until: "到 {{end}}",
    allDay: "整天都夠暗",
    none: "整晚天色都不夠暗，看不到極光",
    allNone: "接下來三晚天色都不夠暗，看不到極光。",
    kp: "最高 Kp",
    kpStorm: "{{kp}}（{{scale}}）",
    kpPartial: "預報還沒涵蓋整晚",
    kpNone: "還沒有預報",
    kpMissing: "暫時取不到",
    moon: "月亮",
    moonAll: "亮 {{percent}}%，一直在天上",
    moonPart: "亮 {{percent}}%，部分時間在天上",
    moonNone: "不在天上",
    rules:
      "天黑以太陽低於地平線 12 度為準。最高 Kp 只看天黑的時段，已經過去的不算。月亮愈亮，愈難看見暗的極光。",
  },
  kp: {
    title: "每 3 小時的 Kp 指數",
    note: "時刻是台灣時間。Kp 從 0 到 9，數字愈大，地磁活動愈強，5 以上就是磁暴。",
    label:
      "Kp 長條圖，{{from}} 到 {{to}}，每 3 小時一條，分成已觀測與預報。每天最高的數值列在圖的下方。",
    bar: "{{date}} {{start}} 到 {{end}}，Kp {{kp}}（{{status}}）",
    now: "現在",
    observed: "已觀測",
    forecast: "預報，含今天的推估",
    stormLine: "Kp 5，磁暴",
    daily: "每天最高的 Kp",
    dailyPeriod: "{{start}} 到 {{end}}",
    dailyStatus: { observed: "已觀測", forecast: "預報" },
    dailyUntil: "預報只到 {{time}}",
  },
  outlook: {
    title: "接下來幾週的展望",
    note: "每格是那一天預估最高的 Kp，日期以世界時為準。愈遠愈不準，太陽突然爆發也沒辦法提早這麼久知道。",
    answer: "NOAA 在 {{issued}}預估，到 {{end}}為止最高是 Kp {{kp}}，在 {{days}}。",
    answerMany: "NOAA 在 {{issued}}預估，到 {{end}}為止最高是 Kp {{kp}}，共有 {{count}} 天。",
    range: "{{start}}到 {{end}}",
    highest: "預估最高的日子",
    rotation:
      "展望每週更新。太陽大約 27 天自轉一圈，造成擾動的區域<rotation>有時能維持好幾圈</rotation>，轉回來時地磁可能再次活躍。",
    missing: "展望暫時取不到，可以先看 <outlook>NOAA 的 27 天展望</outlook>。",
  },
  faq: {
    title: "常見問題",
    taiwan: {
      question: "台灣看得到極光嗎？",
      answer:
        "台灣看不到極光。就算是最高等級的磁暴（G5），<scale>極光通常最低只到地磁緯度 40 度左右</scale>，台北只有大約 16 度。2024 年 5 月的強烈磁暴，<may>墨西哥北部看得到，台灣沒有</may>。",
    },
    kp: {
      question: "Kp 指數是什麼？",
      answer:
        "Kp 是全球地磁活動的指標，從 0 到 9。數字愈大，<tips>極光通常愈亮，也愈往低緯度移動</tips>。<scale>Kp 5 以上是磁暴</scale>，分成 G1 到 G5。不過在極光帶正下方，<low>Kp 3 或 4 就可能很漂亮</low>。",
    },
    when: {
      question: "幾月、幾點看極光最好？",
      answer:
        "9 月和 3 月前後、當地晚上 10 點到凌晨 2 點最好。<equinox>春分和秋分前後，太陽風比較容易影響地球磁場</equinox>；一晚之中則是<midnight>午夜前後最活躍</midnight>。冬天夜長，但雲通常也比較多。高緯度地區夏天不會天黑，看不到極光。",
    },
    color: {
      question: "肉眼看得到照片裡的顏色嗎？",
      answer:
        "極光夠亮時看得到，暗的時候看起來偏灰白。<eye>要夠亮，眼睛才分得出綠色和紅色</eye>，相機比較靈敏，所以照片常比現場鮮豔。<height>綠色來自大約 100 公里高的氧，紅色來自更高處的氧</height>。",
    },
  },
  sources: {
    title: "資料來源與限制",
    noaa: "本站整理自 NOAA 太空天氣預報中心的公開資料，不是官方預報。官方頁面有 <forecast>Kp 三天預報</forecast>、<map>極光機率</map>與 <outlook>27 天展望</outlook>。",
    updatedKp: "Kp 預報在 {{date}} {{time}}（台灣時間）取得，頁面上依 NOAA 的分級寫成整數。",
    updatedMap: "機率模型採用 {{date}} {{time}}（台灣時間）的太陽風觀測。",
    computed:
      "天黑的時段與月亮由 <engine>Astronomy Engine</engine> 計算，海岸線取自公共領域的 <naturalEarth>Natural Earth</naturalEarth>。",
    limits: "這裡沒有考慮天氣、光害與地形。有雲就看不到極光，出門前請再看當地的天氣預報。",
  },
  places: {
    yellowknife: "黃刀鎮",
    fairbanks: "費爾班克斯",
    reykjavik: "雷克雅維克",
    tromso: "特羅姆瑟",
    abisko: "阿比斯庫",
    rovaniemi: "羅瓦涅米",
    queenstown: "皇后鎮",
    hobart: "荷巴特",
  },
  // NOAA 的磁暴等級
  stormScales: {
    G1: "輕微磁暴",
    G2: "中等磁暴",
    G3: "強烈磁暴",
    G4: "嚴重磁暴",
    G5: "極端磁暴",
  },
};
