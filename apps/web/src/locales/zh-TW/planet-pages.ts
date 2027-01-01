export default {
  // 網頁的標題與描述，不含日期與城市
  meta: {
    mercury: {
      title: "今晚看得到水星嗎？幾點、哪個方向，望遠鏡裡的樣子",
      description:
        "水星今晚在你的城市看不看得到、幾點往哪裡找，望遠鏡裡是圓是彎，以及接下來幾次大距：一年裡最容易找到水星的日子。",
    },
    venus: {
      title: "今晚看得到金星嗎？幾點、哪個方向，望遠鏡裡的樣子",
      description:
        "金星今晚在你的城市看不看得到、幾點往哪裡找，望遠鏡裡是圓是彎，以及接下來幾年什麼時候當昏星、什麼時候當晨星。",
    },
    jupiter: {
      title: "今晚看得到木星嗎？幾點、哪個方向，四顆衛星的位置",
      description:
        "木星今晚在你的城市看不看得到、幾點往哪裡找，四顆大衛星排在哪一邊，要用什麼器材看，以及接下來幾年最近、最亮的日子。",
    },
    saturn: {
      title: "今晚看得到土星嗎？幾點、哪個方向，土星環張開多少",
      description:
        "土星今晚在你的城市看不看得到、幾點往哪裡找，環現在張開多少，要多大的望遠鏡才看得到，以及接下來幾年最好看的日子。",
    },
    uranus: {
      title: "今晚看得到天王星嗎？在哪幾顆星之間、怎麼找",
      description:
        "天王星今晚在你的城市看不看得到，附近的亮星與尋星圖，用雙筒望遠鏡怎麼找，以及接下來幾年最近、最亮的日子。",
    },
    neptune: {
      title: "今晚看得到海王星嗎？在哪幾顆星之間、怎麼找",
      description:
        "海王星今晚在你的城市看不看得到，附近的亮星與尋星圖，要用什麼器材找，以及接下來幾年最近、最亮的日子。",
    },
  },
  title: {
    tonight: "今晚在{{city}}<wbr/>看得到{{planet}}嗎？",
    other: "{{date}}在{{city}}<wbr/>看得到{{planet}}嗎？",
  },
  verdict: {
    // 接在句首；天王星與海王星不用器材看不到
    can: { nakedEye: "看得到", uranus: "用雙筒望遠鏡看得到", neptune: "用望遠鏡看得到" },
    // 天黑以前；window 與 best 用 sky 的 nightWindows，best 是雲最少的一段
    before: {
      clear: "{{can}}。{{window}} 在天上，預報雲不多。",
      partly: "{{can}}。{{window}} 在天上，其中 {{best}} 雲最少。",
      mixed: "{{window}} 在天上，看不看得到要看雲。",
      cloudy: "{{window}} 在天上，但多半被雲遮住。",
      unknown: "{{can}}。{{window}} 在天上，沒有算進雲量。",
    },
    // 正在天上
    now: {
      clear: "{{can}}，現在就在天上，雲不多。",
      mixed: "現在就在天上，看不看得到要看雲。",
      cloudy: "現在就在天上，但雲很多，多半看不到。",
      unknown: "現在就在天上，沒有算進雲量。",
    },
    // 天已經黑了，但還沒升得夠高
    later: {
      clear: "還沒到時候。{{window}} 在天上，預報雲不多。",
      partly: "還沒到時候。{{window}} 在天上，其中 {{best}} 雲最少。",
      mixed: "還沒到時候。{{window}} 在天上，看不看得到要看雲。",
      cloudy: "還沒到時候。{{window}} 在天上，但多半被雲遮住。",
      unknown: "還沒到時候。{{window}} 在天上，沒有算進雲量。",
    },
    // window 用 sky 的 windows，含日期
    over: "這一晚的時段過了，{{window}} 在天上。",
    // 其他日期
    other: "{{can}}。{{window}} 在天上。",
    hidden: "看不到。{{reason}}",
  },
  detail: {
    now: "現在{{position}}，{{end}} 以後就太低或天色太亮。",
    best: "{{time}} 位置最高，{{position}}。",
    looks: "亮度 {{magnitude}} 等，在{{constellation}}。",
    hints: {
      mercury: "它貼近地平線，天色也還有點亮，要找沒有遮擋的方向。",
      venus: "除了月亮，夜空中最亮的就是它。",
      jupiter: "比任何一顆恆星都亮，不用器材就看得到。",
      saturn: "像一顆偏黃、不太閃的亮星，不用器材就看得到，但要看到環得用天文望遠鏡。",
      uranus: "要用雙筒望遠鏡以上的器材，對照星圖找。",
      neptune: "肉眼看不到，要用雙筒望遠鏡或天文望遠鏡，對照星圖找。",
    },
    cloud: "這段時間的雲量預報是 {{range}}。",
    clearLater: "接下來 {{best}} 雲最少。",
  },
  sky: "看這時候的整片星空",
  nextNight: "看下一晚",
  figure: {
    titles: {
      mercury: "望遠鏡裡的水星",
      venus: "望遠鏡裡的金星",
      jupiter: "木星和四顆大衛星",
      saturn: "望遠鏡裡的土星",
      uranus: "天王星在哪幾顆星之間",
      neptune: "海王星在哪幾顆星之間",
    },
    // 看不到的那一晚，畫下一次看得到的那一晚
    next: "這是下一次看得到的那一晚。",
    time: "{{date}} {{time}}，從{{city}}看出去的方向，上面是頭頂那一側。",
    scale: {
      disc: "整個圓的寬度是 {{arcsec}} 角秒。",
      moons: "整個圓的寬度是木星的 {{times}} 倍。",
      saturn: "行星和環的大小照比例畫。",
      finder: "整個圓的寬度約 {{degrees}} 度，畫到約 5 等的星。",
    },
    flipped: "天文望遠鏡裡的畫面可能上下顛倒或左右相反。",
    moonNames: { io: "木衛一", europa: "木衛二", ganymede: "木衛三", callisto: "木衛四" },
    moons: {
      horizontal: "由左到右是{{names}}。",
      vertical: "由上到下是{{names}}。",
      transit: "{{names}}正在木星前面，不容易看到。",
      hidden: "{{names}}被木星擋住，看不到。",
      eclipsed: "{{names}}在木星的影子裡，看不到。",
    },
    rings: {
      edge: "環幾乎側面對著地球，只張開 {{tilt}} 度，看起來像一條細線。",
      narrow: "環張開 {{tilt}} 度，看起來扁扁的。",
      wide: "環張開 {{tilt}} 度，張得很開。最多可以到 27 度左右。",
    },
    sides: {
      above: "上方",
      aboveRight: "右上方",
      right: "右方",
      belowRight: "右下方",
      below: "下方",
      belowLeft: "左下方",
      left: "左方",
      aboveLeft: "左上方",
    },
    phase: {
      crescent: "照亮 {{percent}}%，像彎彎的月牙，亮的一側朝{{side}}。",
      thin: "照亮 {{percent}}%，比半個月亮再瘦一點，亮的一側朝{{side}}。",
      half: "照亮 {{percent}}%，像半個月亮，亮的一側朝{{side}}。",
      gibbous: "照亮 {{percent}}%，比半個月亮再圓一點，亮的一側朝{{side}}。",
      nearlyFull: "照亮 {{percent}}%，快要是圓的，亮的一側朝{{side}}。",
      full: "照亮 {{percent}}%，看起來幾乎是圓的。",
    },
    finder: {
      near: "{{planet}}在{{constellation}}，從{{star}}（{{magnitude}} 等）往{{side}}約 {{degrees}} 度。",
      none: "{{planet}}在{{constellation}}，附近沒有夠亮、容易認的星，要用更詳細的星圖找。",
    },
    label: "{{title}}的示意圖，{{date}} {{time}}從{{city}}看出去的方向。內容寫在圖的下方。",
    live: {
      label: "立體的{{planet}}，可以用方向鍵繞著看",
      close: "靠近看木星",
      moons: "回到四顆衛星",
      reset: "回到從地球看的角度",
      hints: {
        mercury:
          "拖曳可以繞到背面看。朝向、大小和盈虧依這個時刻計算；表面是太空船拍到的樣子，從地球用望遠鏡看不到這麼清楚。",
        venus:
          "拖曳可以繞到背面看。大小和盈虧依這個時刻計算；雲的紋路是示意，用望遠鏡看通常是一片白。",
        jupiter:
          "靠近之後可以拖曳繞著看，這時不照上面的比例，也不畫衛星。傾斜依這個時刻計算；自轉加快了，雲帶和大紅斑的位置是示意。",
        saturn:
          "拖曳可以繞著看。環的角度，以及環和土星落在彼此身上的影子，依這個時刻計算；自轉加快了，雲帶的紋路是示意。",
      },
    },
  },
  tools: {
    title: "用什麼看得到什麼？",
    names: { nakedEye: "肉眼", binoculars: "雙筒望遠鏡", telescope: "天文望遠鏡" },
    mercury: {
      nakedEye: "像一顆貼近地平線的星星，只在<guide>日落後或日出前不久</guide>看得到。",
      binoculars: "天色還有點亮的時候，用來把它找出來。",
      telescope:
        "<guide>口徑 7.5 公分左右</guide>開始看得出像月亮一樣的盈虧。圓面很小，看不到表面的坑洞。",
    },
    venus: {
      nakedEye: "<nasa>太陽和月亮以外，天上最亮的就是它</nasa>，天還沒全黑就看得到。",
      binoculars:
        "快走到地球和太陽中間的那幾週，金星又大又彎，<nasa>雙筒望遠鏡</nasa>也有機會看出月牙的形狀。",
      telescope:
        "看得到像月亮一樣的盈虧。看不到表面，因為<clouds>厚厚的雲蓋住了整顆行星</clouds>。",
    },
    jupiter: {
      nakedEye: "很亮的白色光點，市區也看得到。",
      binoculars:
        "<nasa>普通的雙筒望遠鏡</nasa>就看得到四顆大衛星，像排在木星兩旁的小光點，隔幾個小時位置就不一樣。",
      telescope: "口徑 7.5 公分左右就看得到<baa>略扁的圓面和兩條深色的雲帶</baa>。",
    },
    saturn: {
      nakedEye: "像一顆偏黃、不太閃的亮星，看不到環。",
      binoculars: "<guide>看得出形狀和星星不一樣</guide>，但還分不出環。",
      telescope:
        "<size>口徑至少 5 公分</size>就看得到環。<titan>口徑 10 公分</titan>時，在市區也看得到最大的衛星土衛六。",
    },
    uranus: {
      nakedEye: "只有<guide>沒有月光和光害、也知道確切位置</guide>時，才勉強看得到。",
      binoculars:
        "<guide>7×50 或 10×50 的雙筒望遠鏡</guide>就夠用，但看起來只像一顆暗淡的星，要對照星圖才認得出來。",
      telescope: "看得出是很小的圓面，視直徑不到 4 角秒，只有木星的十分之一左右。",
    },
    neptune: {
      nakedEye: "看不到，它是<nasa>太陽系裡唯一肉眼看不到的行星</nasa>。",
      binoculars:
        "約 7.8 到 8 等，在沒有光害的地方<guide>找得到</guide>，但旁邊有很多一樣暗的星，要更詳細的星圖才分得出來。",
      telescope:
        "NASA 的說法是<parade>一定要用天文望遠鏡</parade>。圓面只有 2 角秒多，看起來幾乎還是一個點。",
    },
  },
  highlights: {
    opposition: {
      title: "接下來哪幾天最好看？",
      note: "「衝」是行星在太陽的正對面，這時離地球最近、最亮，整夜都在天上。前後一兩個月都差不多好看，不必非等那一天。{{planet}}大約每 {{days}} 天衝一次。",
    },
    elongation: {
      title: "接下來哪幾天最好找？",
      note: {
        mercury:
          "「大距」是水星看起來離太陽最遠的時候，前後一兩週最好找。東大距在傍晚看，西大距在清晨看。",
        venus:
          "「大距」是金星看起來離太陽最遠的時候。金星很亮，前後幾個月都好找，不必非等那一天。東大距在傍晚看，西大距在清晨看。",
      },
    },
    local: "仰角是在{{city}}看到的最高位置，10 度以上才算看得到；點日期看那一晚。",
    morning: "清晨的日期是當天早上，連結會打開前一天開始的那一晚。",
    date: "日期",
    magnitude: "亮度",
    diameter: "視直徑",
    ringTilt: "環張開",
    altitude: "最高仰角",
    session: "時段",
    separation: "離太陽",
    sessions: { east: "傍晚", west: "清晨" },
    degrees: "{{value}} 度",
    arcsec: "{{value}}″",
    hidden: "看不到",
  },
  facts: {
    title: { now: "現在離地球多遠？", other: "那一晚離地球多遠？" },
    distance: "距離",
    distanceValue: "{{hundredMillionKm}} 億公里",
    light: "光走過來要",
    lightMinutes: "{{minutes}} 分鐘",
    lightHours: "{{hours}} 小時 {{minutes}} 分",
    diameter: "視直徑",
    diameterValue: "{{arcsec}} 角秒",
    diameterNote: "滿月的 {{ratio}} 分之一",
    size: "實際的直徑",
    sizeValue: "地球的 {{ratio}} 倍",
    day: "自轉一圈",
    year: "繞太陽一圈",
    days: {
      mercury: "59 天",
      venus: "243 天",
      jupiter: "9.9 小時",
      saturn: "10.7 小時",
      uranus: "約 17 小時",
      neptune: "約 16 小時",
    },
    years: {
      mercury: "88 天",
      venus: "225 天",
      jupiter: "約 12 年",
      saturn: "約 29 年",
      uranus: "約 84 年",
      neptune: "約 165 年",
    },
  },
  faq: {
    title: "常見問題",
    mercury: {
      hard: {
        question: "為什麼很少人看過水星？",
        answer:
          "因為它離太陽最近。從地球看過去，水星離太陽最遠也只有 18 到 28 度左右，天色一暗就快落下，或是剛升起來天就亮了。大距前後、西邊或東邊沒有遮擋的時候最容易看到。",
      },
      hot: {
        question: "水星是最熱的行星嗎？",
        answer:
          "不是，最熱的是金星。水星<nasa>白天可以到攝氏 430 度，晚上會降到零下 180 度</nasa>，因為沒有大氣留住熱。金星有厚厚的大氣，<venus>表面大約 467 度</venus>。",
      },
    },
    venus: {
      bright: {
        question: "金星為什麼這麼亮？",
        answer:
          "因為<clouds>厚厚的雲把大約 70% 的陽光反射出去，而且它離地球很近</clouds>。金星是彎的時候反而常常更亮，因為那時離地球更近，看起來更大。",
      },
      star: {
        question: "晨星和昏星是同一顆嗎？",
        answer:
          "是，都是金星。它的軌道在地球內側，從地球看過去離太陽最遠也只有 47 度左右，所以只在日落後或日出前的幾個小時看得到，半夜看不到。<nasa>古人曾經以為傍晚和清晨的是兩顆不同的星</nasa>。",
      },
    },
    jupiter: {
      redSpot: {
        question: "看得到大紅斑嗎？",
        answer:
          "要用天文望遠鏡。英國天文協會的觀測者用<baa>口徑 10 公分的望遠鏡</baa>看過，口徑更大會更清楚。木星<nasa>不到 10 小時就轉一圈</nasa>，大紅斑有一半的時間在背面，這時候看不到，過幾個小時或隔天再看。",
      },
      moons: {
        question: "木星有幾顆衛星？",
        answer:
          "已經確認的超過 100 顆，而且還在增加，最新的數字看 <moons>NASA 的木星衛星頁</moons>。雙筒望遠鏡看得到的是最大的四顆，<nasa>伽利略在 1610 年用望遠鏡發現</nasa>，所以叫伽利略衛星。其中木衛三比水星還大。",
      },
    },
    saturn: {
      rings: {
        question: "土星環會消失嗎？",
        answer:
          "環不會不見，但它很薄，剛好側面對著地球時幾乎看不到。<nasa>上一次是 2025 年 3 月，下一次是 2038 到 2039 年</nasa>。這中間會先愈張愈開，到 2032 年前後最開，再慢慢合起來。",
      },
      moons: {
        question: "土星有幾顆衛星？",
        answer:
          "已經確認的超過 200 顆，是太陽系最多的，而且還在增加，最新的數字看 <moons>NASA 的土星衛星頁</moons>。最大的是土衛六，比水星還大。",
      },
    },
    uranus: {
      tilt: {
        question: "天王星為什麼躺著轉？",
        answer:
          "它的自轉軸傾斜 97.77 度，幾乎是橫躺著繞太陽。<nasa>可能是很久以前被一個地球大小的天體撞歪的</nasa>，不過還沒有定論。",
      },
      discovery: {
        question: "天王星是怎麼發現的？",
        answer:
          "它是<nasa>第一顆用望遠鏡發現的行星</nasa>，1781 年由威廉．赫雪爾找到，起初還以為是彗星或恆星。它比土星暗得多，移動又慢，所以沒有像其他行星那樣自古就被認出來。",
      },
    },
    neptune: {
      discovery: {
        question: "海王星是怎麼發現的？",
        answer:
          "是先算出來，才找到的。天王星走的位置和預測不合，法國數學家勒維耶推算外面還有一顆行星。1846 年，<nasa>柏林天文台的伽勒第一個晚上就找到了</nasa>。",
      },
    },
  },
  sources: {
    title: "資料來源與限制",
    engine:
      "位置、亮度、視直徑、盈虧、環的角度和木星衛星的位置，由 <engine>Astronomy Engine</engine> 計算，並和 <horizons>JPL Horizons</horizons> 核對過。",
    nasa: "大小、自轉與公轉的時間取自 <nasa>NASA</nasa>。",
    rules:
      "「看得到」是指天色夠暗、仰角 10 度以上，而且至少 5 分鐘，標準和<planets>行星</planets>頁相同。沒有考慮光害、地形與大樓。",
    // 只有今晚的結論用到雲量
    weather:
      "雲量依<met>挪威氣象局（MET Norway）</met>的預報，以 <license>CC BY 4.0</license> 授權，預報可能不準。",
    textures:
      "立體畫面的行星表面取自 <textures>Solar System Scope</textures>（<license>CC BY 4.0</license>，依 NASA 的影像製作，本站縮小使用）。",
    moons: "木星衛星進出影子或經過木星邊緣的時刻，可能差幾分鐘。",
    finder:
      "星圖的星來自 <hyg>HYG 星表</hyg>，以 <license>CC BY-SA 4.0</license> 授權，連線取自 <celestial>d3-celestial</celestial>。圖上只畫到約 5 等，望遠鏡裡會看到更多星。",
  },
};
