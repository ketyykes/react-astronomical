import type { AuroraCountry, AuroraPlaceId } from "@/lib/aurora/places";

export default {
  meta: {
    title: "今晚看得到極光嗎？各地預報、最佳月份與 Kp 指數",
    description:
      "選黃刀鎮、費爾班克斯、冰島、特羅姆瑟等 18 個地點，看今晚看不看得到極光、幾月去最好、需要多高的 Kp，附即時地磁活動、機率地圖與 27 天展望。整理自 NOAA 等公開資料。",
  },
  name: "極光預報",
  title: "{{place}}今晚<wbr/>看得到極光嗎？",
  intro: "台灣看不到極光，要到高緯度的地方。選一個地點，看當地今晚的機會。",
  picker: "地點",
  answer: {
    headline: {
      good: "很有機會看到。",
      fair: "有機會看到。",
      low: "機會不大。",
      slim: "機會很小。",
      cloudy: "大概會被雲擋住。",
      unknown: "還不能判斷。",
      none: "看不到，整晚天色都不夠暗。",
    },
    // 哪一晚、天黑到幾點
    night: {
      coming: "當地 {{date}}晚上，{{period}} 天黑。",
      now: "當地天已經黑了，到 {{end}} 為止。",
      allDay: "當地整天的天色都夠暗。",
    },
    // Kp 從哪裡來
    kp: {
      forecast: "最高 Kp {{kp}}",
      nowcast: "現在的 Kp 已經到 {{kp}}",
      warning: "NOAA 預警 Kp 可能達到 {{kp}}",
      warningNow: "NOAA 預警 Kp 可能達到 {{kp}}（現在是 {{now}}）",
      warningReached: "NOAA 的 Kp {{kp}} 預警還有效（現在是 {{now}}）",
    },
    // 機會最好的一段，後面接極光帶的位置
    best: {
      whole: "整晚的機會差不多：{{kp}}，平均雲量 {{cloud}}%。",
      part: "{{window}} 最有機會：{{kp}}，平均雲量 {{cloud}}%。",
      wholeNoCloud: "整晚的機會差不多：{{kp}}。",
      partNoCloud: "{{window}} 最有機會：{{kp}}。",
      slim: "這一晚的預報：{{kp}}。",
      cloudy: {
        whole: "整晚都有雲，平均雲量 {{cloud}}%；{{kp}}。",
        known: "目前知道的時段都有雲，平均雲量 {{cloud}}%；{{kp}}。",
        part: "{{window}} 本來最有機會（{{kp}}），但那時的平均雲量是 {{cloud}}%。",
      },
    },
    // Kp 達到這個數字時，極光帶在哪裡
    reach: {
      overhead: "Kp {{kp}} 時，極光帶會延伸到{{place}}上空。",
      near: "Kp {{kp}} 時，極光帶的邊緣離{{place}}大約還有 {{km}} 公里，極光可能出現在{{direction}}方的天空。",
      distant:
        "Kp {{kp}} 時，極光帶的邊緣離{{place}}大約還有 {{km}} 公里，很亮的時候才會出現在{{direction}}方天邊。",
      beyond:
        "Kp {{kp}} 時，極光帶的邊緣離{{place}}大約還有 {{km}} 公里，太遠了。至少要 Kp {{needed}}，才可能在{{direction}}方天邊看到。",
    },
    poleward: { north: "北", south: "南" },
    dim: "不過 Kp 2 以下的極光通常很暗，也不太活動。",
    moon: {
      none: "沒有月光。",
      all: "月亮在天上，月面被照亮 {{percent}}%。",
      part: "部分時間有月亮，月面被照亮 {{percent}}%。",
      allBright: "月亮在天上，月面被照亮 {{percent}}%，可能蓋過比較暗的極光。",
      partBright: "部分時間有月亮，月面被照亮 {{percent}}%，可能蓋過比較暗的極光。",
    },
    unknownClouds: "現在取不到雲量預報，這個結論沒有算進雲，出門前請看當地的天氣預報。",
    partialKp: "Kp 預報還沒涵蓋整晚，目前只知道{{kp}}。",
    partialClouds: "雲量預報還沒涵蓋整晚，有預報的時段平均 {{cloud}}%。",
    futureClouds: "雲量預報還沒到這一晚。",
    kpMeaning: "Kp 是全球地磁活動的強度，從 0 到 9，愈高愈容易看到極光。",
    season: "{{place}}要到 {{start}}，夜裡才會夠暗。",
    missingKp:
      "現在暫時取不到 Kp 預報。過幾分鐘再回來看，或直接看 <forecast>NOAA 的三天預報</forecast>。",
    missing:
      "現在暫時取不到極光資料。過幾分鐘再回來看，或直接看 NOAA 的<map>機率地圖</map>和<forecast>三天預報</forecast>。各地幾點天黑由本站計算，下面照常列出。",
  },
  sky: {
    label: "從{{place}}抬頭看的天空，可以用方向鍵轉頭",
    slider: "Kp",
    kp: "Kp {{kp}}",
    kpTonight: "Kp {{kp}}（這一晚的預報）",
    // 取不到預報時先用這個數字畫
    kpExample: "Kp {{kp}}（舉例，不是預報）",
    facing: "面向{{direction}}方",
    caption:
      "肉眼看到的極光通常比這裡暗，顏色也比較淡。極光帶的位置和星空依{{place}}計算；極光的形狀、樹和湖面是示意，也沒有畫出雲和月亮。拉動 Kp 看極光帶怎麼移動，拖曳可以轉頭。",
    notDark: "這一晚的天色其實不夠暗，看不到這樣的畫面。",
    photo: {
      overhead: "示意圖：Kp {{kp}} 時，極光帶在{{place}}上空，天夠暗又沒有雲的樣子。",
      near: "示意圖：Kp {{kp}} 時，從{{place}}看，極光不在頭頂，而是在{{direction}}方的天空。",
      distant:
        "示意圖：Kp {{kp}} 時，從{{place}}看，極光很亮的時候才會像這樣出現在{{direction}}方天邊。",
      beyond: "示意圖：Kp {{kp}} 時，極光帶離{{place}}太遠，只看得到星空。",
    },
  },
  map: {
    title: "極光現在在哪裡",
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
    // 每一晚的結論
    chances: {
      good: "很有機會",
      fair: "有機會",
      low: "機會不大",
      slim: "機會很小",
      cloudy: "會被雲擋住",
      unknown: "還不能判斷",
    },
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
    // 不是整晚都一樣時，寫出最好的一段
    best: "{{window}} 最有機會：Kp {{kp}}，雲量 {{cloud}}%",
    bestNoCloud: "{{window}} 最有機會：Kp {{kp}}",
    bestCloudy: "{{window}} 本來最有機會（Kp {{kp}}），但雲量 {{cloud}}%",
    kp: "最高 Kp",
    kpStorm: "{{kp}}（{{scale}}）",
    kpWarning: "NOAA 預警",
    kpNowcast: "即時推估",
    partial: "預報還沒涵蓋整晚",
    kpNone: "還沒有預報",
    missing: "暫時取不到",
    cloud: "平均雲量",
    cloudNone: "還沒有預報",
    moon: "月亮",
    moonAll: "照亮 {{percent}}%，一直在天上",
    moonPart: "照亮 {{percent}}%，部分時間在天上",
    moonNone: "不在天上",
    rules:
      "天黑以太陽低於地平線 12 度為準，已經過去的時段不算。機會是每個小時的 Kp 和雲量一起比出來的：雲量不到 30% 算晴朗，70% 以上算被雲擋住，和<stargazing>觀星天氣</stargazing>的標準相同。好的時段不到 2 小時，或只有 NOAA 的預警支持時，最多寫有機會。月亮愈亮，愈難看見暗的極光，哪幾天沒有月光可以查<moon>月相</moon>。",
  },
  months: {
    title: "{{place}}幾月去最好",
    note: "上排是每個月中旬夜裡天黑幾小時，下排是夜間的平均雲量，標出來的是最好的月份。",
    best: "{{months}}最好：一晚看 8 小時的話，平均大約有 {{hours}} 小時天黑又沒有雲。",
    season: "{{start}}到 {{end}}，夜裡至少有 2 小時天黑，看得到極光。",
    allYear: "整年夜裡都會天黑，{{month}}的夜最長。",
    storms:
      "強一點的極光在春天和秋天比較多：<gfz>{{from}} 到 {{to}} 年的紀錄</gfz>裡，3、4 月和 9、10 月大約每六天就有一天達到磁暴，12 月大約十一天才有一天。<alaska>阿拉斯加大學也建議</alaska>，挑天空晴朗的地方，在 3 月或 9 月前後去。",
    source: "平均雲量是 <power>NASA POWER 在這個地點</power> 2001 到 2025 年的統計。",
    dark: "每晚天黑（小時）",
    cloud: "夜間平均雲量（%）",
    // 數字和「月」之間是不換行的空格，窄欄位才不會拆成兩行
    month: "{{month}}\u00a0月",
    range: "{{start}}到 {{end}}",
    and: "和 ",
    // 期間的起訖，例如 8 月中
    parts: {
      early: "{{month}}\u00a0月初",
      mid: "{{month}}\u00a0月中",
      late: "{{month}}\u00a0月底",
    },
  },
  compare: {
    title: "{{count}} 個熱門地點比較",
    note: "選一個地點，看當地今晚的機會。看得到的期間是一晚至少天黑 2 小時的日子，雲量是最好的月份夜間的平均。Kp 欄的兩個數字，是天空晴朗時有機會、很有機會看到需要的 Kp，0 代表地磁平靜時就有機會；這是平均，個別晚上會有出入。",
    place: "地點",
    season: "看得到的期間",
    best: "最好的月份",
    cloud: "雲量",
    kp: "有機會／很有機會",
    allYear: "整年",
  },
  kp: {
    title: "現在的地磁活動",
    note: "Kp 從 0 到 9，數字愈大，地磁活動愈強，5 以上就是磁暴。圖上每 3 小時一條，時刻是台灣時間。",
    noteWithoutChart:
      "Kp 從 0 到 9，數字愈大，地磁活動愈強，5 以上就是磁暴。三天預報暫時取不到，因此沒有圖。",
    activity: {
      quiet: "目前地磁活動平靜，Kp {{kp}}。",
      unsettled: "目前地磁略有擾動，Kp {{kp}}。",
      active: "目前地磁活躍，Kp {{kp}}。",
      storm: "目前正在發生{{storm}}（{{scale}}），Kp {{kp}}。",
    },
    recent: "過去 6 小時最高到 Kp {{kp}}。",
    recentStorm: "過去 6 小時最高到 Kp {{kp}}，也就是{{storm}}（{{scale}}）。",
    warning: "NOAA 有一則生效中的預警：{{until}}以前，Kp 可能達到 {{kp}}。",
    warningStorm:
      "NOAA 有一則生效中的預警：{{until}}以前，Kp 可能達到 {{kp}}，也就是{{storm}}（{{scale}}）。",
    // 現在的 Kp 已經到了預警的數字
    warningReached: "NOAA 的 Kp {{kp}} 預警到 {{until}}都還有效。",
    until: "{{date}} {{time}}（台灣時間）",
    warningsMissing: "NOAA 的預警現在取不到。",
    peak: "三天預報裡最高是 Kp {{kp}}，在 {{when}}。",
    peakStorm: "三天預報裡最高是 Kp {{kp}}，達到{{storm}}（{{scale}}），在 {{when}}。",
    peakQuiet: "接下來三天預報都平靜，最高 Kp {{kp}}。",
    peakSame: "三天預報裡最高也是 Kp {{kp}}。",
    // 預警或現在的 Kp 比較高時
    peakBehind: "三天預報還沒算進這些變化，裡面最高只有 Kp {{kp}}。",
    when: "{{date}} {{start}} 到 {{end}}（台灣時間）",
    whenNextDay: "{{date}} {{start}} 到隔天 {{end}}（台灣時間）",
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
    note: "每格是那一天預估最高的 Kp，日期以世界時為準。愈遠愈不準，太陽突然爆發也沒辦法提早這麼久知道。更近的日子看上面的三天預報。",
    answer: "NOAA 在 {{issued}}預估，{{start}}到 {{end}}最高是 Kp {{kp}}，在 {{days}}。",
    answerMany: "NOAA 在 {{issued}}預估，{{start}}到 {{end}}最高是 Kp {{kp}}，共有 {{count}} 天。",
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
        "台灣看不到極光。就算是最高等級的磁暴（G5），<scale>極光通常最低只到地磁緯度 40 度左右</scale>，台北只有大約 16 度。2024 年 5 月的極端磁暴，<may>墨西哥北部看得到，台灣沒有</may>。",
    },
    where: {
      question: "去哪裡最容易看到極光？",
      answer:
        "加拿大北部和阿拉斯加比較有利，例如黃刀鎮、邱吉爾和費爾班克斯：地磁平靜時極光帶就在頭頂附近，冬天夜裡的平均雲量是五到六成。北歐的極光帶一樣近，但<power>挪威海岸和冰島夜裡的平均雲量大約八成</power>，要多留幾晚。塔斯馬尼亞和紐西蘭離極光帶遠，<bom>澳洲氣象局的專家不建議專程為了極光去塔斯馬尼亞</bom>。",
    },
    stay: {
      question: "要待幾晚才看得到？",
      answer:
        "至少三晚。<fairbanks>費爾班克斯的旅遊局說，在極光季待三晚以上、深夜出門找，看到的機會超過九成</fairbanks>；<nwt>加拿大西北地區的旅遊局說三晚有 98%</nwt>。這是旅遊單位的說法，雲多的地方要再多留幾晚。",
    },
    kp: {
      question: "Kp 指數是什麼？要多少才看得到？",
      answer:
        "Kp 是全球地磁活動的指標，從 0 到 9。數字愈大，<tips>極光通常愈亮，也愈往低緯度移動</tips>，<scale>5 以上是磁暴</scale>。需要多少要看地點：在黃刀鎮，Kp 1 或 2 也可能看到，只是比較暗；在荷巴特，<limit>至少要 Kp 3 才可能在天邊看到</limit>；本站的表寫 5，是比較有把握的值。",
    },
    when: {
      question: "晚上幾點看最好？",
      answer:
        "當地晚上 10 點到凌晨 2 點最好，<midnight>極光在午夜前後一兩小時最活躍</midnight>。活動強的時候，傍晚和清晨也可能出現。",
    },
    cycle: {
      question: "太陽活動比較弱的年份，還看得到極光嗎？",
      answer:
        "看得到。太陽活動<met>大約每 11 年強弱變化一次，歷史上許多最重大的太空天氣事件，都發生在高峰過後的下降期</met>。在黃刀鎮這類極光帶下的地方，平靜的晚上也有機會；受影響比較大的是平常看不到的中緯度地區。現在在哪個階段，可以看<noaa>NOAA 每月更新的太陽週期圖</noaa>。",
    },
    color: {
      question: "肉眼看得到照片裡的顏色嗎？",
      answer:
        "極光夠亮時看得到，暗的時候看起來偏灰白。<eye>要夠亮，眼睛才分得出綠色和紅色</eye>，相機比較靈敏，所以照片常比現場鮮豔。<height>綠色來自大約 100 公里高的氧，紅色來自更高處的氧</height>。",
    },
  },
  sources: {
    title: "資料來源與限制",
    noaa: "本站整理自 NOAA 太空天氣預報中心的公開資料，不是官方預報。官方頁面有 <forecast>Kp 三天預報</forecast>、<now>即時的 Kp 推估</now>、<warnings>預警</warnings>、<map>極光機率</map>與 <outlook>27 天展望</outlook>。",
    method:
      "看不看得到是本站的判斷。NOAA 說 <tips>Kp 0 時極光帶靠赤道的邊緣大約在地磁緯度 66 度，Kp 每升一級往赤道移大約 2 度</tips>；離邊緣 7 度以內可能在天邊看到，和<limit>澳洲氣象局的對照表</limit>大致相近，本站較保守。Kp 2 以下的極光通常很暗，機會少算一級。各地的地磁緯度以 <aacgm>AACGM-v2</aacgm> 計算。",
    clouds:
      "逐時雲量來自<met>挪威氣象局（MET Norway）</met>（CC BY 4.0），每月的夜間平均雲量是 <power>NASA POWER</power> 2001 到 2025 年的統計，磁暴日數以<gfz>德國 GFZ 的 Kp 指數</gfz>（CC BY 4.0）最近 30 年的紀錄計算。",
    updatedKp: "Kp 預報在 {{date}} {{time}}（台灣時間）取得，頁面上依 NOAA 的分級寫成整數。",
    updatedMap: "機率模型採用 {{date}} {{time}}（台灣時間）的太陽風觀測。",
    updatedClouds: "雲量預報更新於 {{date}} {{time}}（台灣時間）。",
    computed:
      "天黑的時段與月亮由 <engine>Astronomy Engine</engine> 計算，海岸線取自公共領域的 <naturalEarth>Natural Earth</naturalEarth>。",
    limits:
      "極光帶的位置是平均，個別晚上會有出入。每月雲量是一大片地區的平均，看不出山谷之間的差別。這裡沒有考慮光害、地形與當地的交通。",
  },
  countries: {
    canada: "加拿大",
    usa: "美國",
    iceland: "冰島",
    norway: "挪威",
    sweden: "瑞典",
    finland: "芬蘭",
    greenland: "格陵蘭",
    newZealand: "紐西蘭",
    australia: "澳洲",
  } satisfies Record<AuroraCountry, string>,
  places: {
    yellowknife: "黃刀鎮",
    whitehorse: "白馬市",
    churchill: "邱吉爾",
    banff: "班夫",
    fairbanks: "費爾班克斯",
    reykjavik: "雷克雅維克",
    vik: "維克",
    tromso: "特羅姆瑟",
    lofoten: "羅弗敦群島",
    alta: "阿爾塔",
    abisko: "阿比斯庫",
    kiruna: "基律納",
    rovaniemi: "羅瓦涅米",
    ivalo: "伊瓦洛",
    kangerlussuaq: "康克魯斯瓦格",
    queenstown: "皇后鎮",
    "stewart-island": "斯圖爾特島",
    hobart: "荷巴特",
  } satisfies Record<AuroraPlaceId, string>,
  // NOAA 的磁暴等級
  stormScales: {
    G1: "輕微磁暴",
    G2: "中等磁暴",
    G3: "強烈磁暴",
    G4: "嚴重磁暴",
    G5: "極端磁暴",
  },
};
