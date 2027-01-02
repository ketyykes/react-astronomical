import type { LunarEclipse } from "@/lib/astronomy/eclipse-catalog-builder";

import eventNames from "./event-names";

export default {
  meta: {
    title: "日食與月食時間表｜下一次看得到的日食、月食",
    description:
      "未來 10 年每一次日食與月食的日期、類型與可見情形。選擇台北、香港、東京、倫敦、紐約等城市，直接查到下一次看得到的是哪一天、會遮住多少，以及下一次血月是什麼時候。",
  },
  title: "日食與月食",
  solar: eventNames.solar,
  lunar: eventNames.lunar,
  contacts: {
    penumbralBegin: "半影食始",
    partialBegin: "初虧",
    totalBegin: "食既",
    peak: "食甚",
    totalEnd: "生光",
    partialEnd: "復圓",
    penumbralEnd: "半影食終",
  },
  answer: {
    solar: "{{city}}下一次看得到的日食是 <event>{{date}}的{{kind}}</event>，{{detail}}。",
    solarNone: "到 2050 年為止，{{city}}都看不到日食。",
    solarDetail: {
      total: "食甚在 {{time}}，太陽會完全被遮住約 {{duration}}",
      annular: "食甚在 {{time}}，環食持續約 {{duration}}，太陽約有 {{percent}}% 被遮住",
      partial: "食甚在 {{time}}，太陽約有 {{percent}}% 被遮住",
      atSunrise: "{{time}} 日出時遮得最多，太陽約有 {{percent}}% 被遮住",
      atSunset: "{{time}} 日落時遮得最多，太陽約有 {{percent}}% 被遮住",
    },
    solarElsewhere: {
      total: "同一次日食，其他地區看得到日全食。",
      annular: "同一次日食，其他地區看得到日環食。",
      hybrid: "這次是全環食，其他地區看得到日全食或日環食。",
    },
    lunar: "{{city}}下一次看得到的月食是 <event>{{date}}的{{kind}}</event>，{{detail}}。",
    isBloodMoon: "全食時月亮會變成暗紅色，就是常說的「血月」。",
    bloodMoon:
      "下一次看得到「血月」（月全食）要等 <event>{{date}}</event>，看得到暗紅色的月亮約 {{duration}}。",
    noBloodMoon: "到 2050 年為止都看不到「血月」（月全食）。",
    lunarNone: "到 2050 年為止，{{city}}都看不到月全食或月偏食。",
    lunarDetail: {
      total: "食甚在 {{time}}，月亮會完全進入地球本影約 {{duration}}",
      totalCut: "看得到的時段是 {{begin}} 到 {{end}}，其中約 {{duration}} 是全食",
      totalMissed:
        "但全食時月亮在地平線下，只看得到 {{begin}} 到 {{end}} 的偏食，月面最多約 {{percent}}% 進入地球本影",
      partial: "食甚在 {{time}}，月面約有 {{percent}}% 進入地球本影",
      partialCut:
        "但食甚時月亮在地平線下，看得到的時段是 {{begin}} 到 {{end}}，月面最多約 {{percent}}% 進入地球本影",
    },
    nextTotal:
      "全球下一次日全食是 <event>{{date}}</event>，在{{place}}最久，約 {{duration}}。點進去可以用地圖查哪裡看得到。",
    penumbralNote: "半影月食只讓月面稍微變暗，肉眼幾乎看不出來，因此不算在看得到的月食裡。",
    minutes: "{{minutes}} 分鐘",
    minutesSeconds: "{{minutes}} 分 {{seconds}} 秒",
    seconds: "{{seconds}} 秒",
  },
  list: {
    title: "未來 10 年的日食與月食",
    note: "以{{city}}當地日期表示。遮住的比例是指面積，只計算太陽在地平線上的時候。",
    filterLabel: "篩選列表",
    showAll: "全部顯示",
    showVisible: "只顯示看得到的",
    hidden_one: "另外 {{count}} 次在{{city}}看不到，或肉眼難以察覺，選「全部顯示」就會列出。",
    hidden_other: "另外 {{count}} 次在{{city}}看不到，或肉眼難以察覺，選「全部顯示」就會列出。",
    visibility: {
      total: "看得到全食",
      annular: "看得到環食",
      partial: "看得到偏食，遮住 {{percent}}%",
      all: "看得到全程",
      part: "看得到一部分",
      faint: "肉眼難以察覺",
      none: "看不到",
    },
  },
  // 接下來十次日全食的路徑
  tour: {
    title: "接下來的日全食，影子走過哪裡",
    intro:
      "日全食時，月亮的影子多半只有一兩百公里寬，卻常在三小時左右掃過上萬公里。只有站在影子走過的那條帶子上，才看得到太陽完全被遮住。",
    map: "世界地圖，畫出接下來 {{number}} 次日全食的全食帶",
    still: "每條橘線是一次日全食的影子走過的地方，旁邊是年份。影子大多由西往東走。",
    label: "從太空看月影掃過地球，可以拖曳或按方向鍵轉動",
    previous: "上一次",
    next: "下一次",
    play: "播放",
    pause: "暫停",
    pick: "選擇日全食",
    slider: "月影的位置",
    longest: "{{place}}的全食最久，約 {{duration}}。",
    mark: "全食最久",
    moving: "{{city}}時間 {{time}}，月影在地面的時速約 {{speed}} 公里。",
    edge: "{{city}}時間 {{time}}，月影正斜斜掠過地球的邊緣。",
    link: "看 {{date}}這次日全食的地圖與時刻",
    note: "日期以世界時表示，當地可能差一天。月影的位置與大小、陽光被遮住的程度和晝夜都依日食資料計算，橘色的全食帶是標示；地面是 NASA 的衛星影像，沒有畫雲。全環食，以及月影只擦過地球邊緣的日全食，沒有列入。",
  },
  // 所選城市什麼時候看得到日全食與日環食
  central: {
    title: "{{city}}什麼時候看得到日全食？",
    note: "只推算到 2100 年。再往後，地球自轉的快慢很難預測，全食帶的位置可能差很多。",
    next: {
      total: "{{city}}下一次看得到日全食是 <event>{{date}}</event>。",
      annular: "{{city}}下一次看得到日環食是 <event>{{date}}</event>。",
    },
    none: {
      total: "從現在到 2100 年，{{city}}都看不到日全食。",
      annular: "從現在到 2100 年，{{city}}都看不到日環食。",
      both: "從現在到 2100 年，{{city}}都看不到日全食和日環食，只看得到日偏食。",
    },
    taiwan:
      "在台灣，最近的機會是 2070 年 4 月 11 日：鵝鑾鼻和蘭嶼看得到日全食，{{city}}看到的是遮住約 {{percent}}% 的日偏食。",
  },
  faq: {
    title: "常見問題",
    safety: {
      question: "日食可以直接用眼睛看嗎？",
      answer:
        "日食不可以直接用眼睛看，只有日全食中太陽完全被遮住的那幾分鐘例外。看日偏食、日環食，或日全食的其他階段，都要戴符合 ISO 12312-2 標準的日食眼鏡；一般太陽眼鏡和底片擋不住會傷害視網膜的光。也不要戴著日食眼鏡看望遠鏡或相機，這些器材的鏡頭前端要另外裝太陽濾鏡。詳細做法見 <nasa>NASA 的日食安全說明（英文）</nasa>。",
    },
    bloodMoon: {
      question: "月全食時，月亮為什麼會變紅？",
      answer:
        "因為照到月面的光，先穿過了地球的大氣。月亮完全進入地球的影子時，陽光不會直接照到它，但有一部分被地球的大氣折進影子裡；藍光在路上被散射掉，<nasa>剩下的多半是橘光和紅光</nasa>，和日出日落的顏色是同樣的道理。新聞常說的「血月」就是這個樣子，不是特別的天象。大氣裡的灰塵和雲愈多，月亮愈暗、愈紅。月食可以直接用眼睛看，不需要護眼設備。",
    },
    kinds: {
      question: "日全食、日環食、日偏食差在哪？",
      answer:
        "三者的差別在月亮遮住太陽多少：日全食完全遮住，日環食在外圍留下一圈光環，日偏食只遮住一部分。月亮離地球較近時，看起來比太陽大，能形成日全食；較遠時看起來比較小，就成了日環食。只有一條狹長地帶看得到全食或環食，兩側的廣大地區看到的都是偏食。全環食是同一次日食中，有些地方看到全食，有些地方看到環食。",
    },
    frequency: {
      question: "為什麼不是每個月都有日食？",
      answer:
        "不是每個月都有日食，因為月球軌道相對地球軌道傾斜約 5 度，大多數新月時，月亮的影子會從地球上方或下方掠過。要等新月剛好落在兩個軌道面的交點附近，影子才會掃過地球，這樣的時機大約每半年一次。因此全球每年有 2 到 5 次日食，但同一個地方不一定看得到。月食也是同樣的道理，只是發生在滿月。",
    },
  },
  detail: {
    name: "{{date}}{{kind}}",
    meta: {
      title: {
        solarPath: "{{name}}：哪裡看得到、路徑地圖與時刻",
        solarPartial: "{{name}}：哪裡看得到、幾點看",
        lunar: "{{name}}：各城市看得到嗎、幾點看",
      },
      description: {
        solarPath:
          "{{lead}}用路徑地圖查哪裡看得到，也可以查台北、香港、東京等 {{count}} 個城市的當地時刻，以及觀看時要注意什麼。",
        solarPartial:
          "{{lead}}用地圖查哪裡看得到，也可以查台北、香港、東京等 {{count}} 個城市的當地時刻，以及觀看時要注意什麼。",
        lunar:
          "{{lead}}查台北、香港、東京、倫敦、紐約等 {{count}} 個城市看不看得到、各階段的當地時刻，以及觀看時要注意什麼。",
      },
      lead: {
        solarTotal: "{{name}}，全食最長約 {{duration}}。",
        solarAnnular: "{{name}}，環食最長約 {{duration}}。",
        lunarTotal: "{{name}}，全食約 {{duration}}。",
        lunarPartial: "{{name}}，月面最多約 {{percent}}% 進入地球本影。",
        lunarPenumbral: "{{name}}，月面只會稍微變暗。",
        plain: "{{name}}。",
      },
    },
    visible: {
      sameKind: "{{city}}看得到這次{{kind}}。",
      otherKind: "{{city}}看得到這次日食，在當地是{{kind}}。",
      all: "{{city}}看得到這次{{kind}}的全程。",
      part: "{{city}}看得到這次{{kind}}的一部分。",
      faint: "{{city}}看得到這次半影月食，不過月面只會稍微變暗，肉眼幾乎看不出來。",
    },
    dateTime: "{{date}} {{time}}",
    course: "{{begin}}，{{best}}，{{end}}。",
    begin: {
      start: "{{time}} 開始",
      solarRise: "{{time}} 日出時已經開始",
      lunarRise: "{{time}} 月亮升起時已經開始",
    },
    end: {
      finish: "{{time}} 結束",
      solarSet: "{{time}} 日落時還沒結束",
      lunarSet: "{{time}} 月亮落下時還沒結束",
    },
    best: {
      solarTotal: "{{time}} 最精彩，太陽會完全被遮住約 {{duration}}",
      solarAnnular: "{{time}} 最精彩，太陽會剩下一圈光環約 {{duration}}",
      solarPartial: "{{time}} 遮得最多，太陽約有 {{percent}}% 被遮住",
      solarSunrise: "一升起就遮得最多，太陽約有 {{percent}}% 被遮住",
      solarSunset: "日落前遮得最多，太陽約有 {{percent}}% 被遮住",
      lunarTotal: "{{time}} 最精彩，看得到約 {{duration}}的全食",
      lunarTotalCut: "看得到約 {{duration}}的全食",
      lunarTotalMissed:
        "但全食時月亮在地平線下，只看得到偏食，月面最多約 {{percent}}% 進入地球本影",
      lunarPartial: "{{time}} 食得最深，月面約有 {{percent}}% 進入地球本影",
      lunarPenumbral: "{{time}} 最明顯",
      lunarPartialCut: "但食得最深時月亮在地平線下，看得到時月面最多約 {{percent}}% 進入地球本影",
      lunarPenumbralCut: "但食得最深時月亮在地平線下",
    },
    body: { solar: "太陽", lunar: "月亮" },
    position: {
      solarUp: "遮得最多時，太陽在{{direction}}邊，{{height}}。",
      lunarUp: "食得最深時，月亮在{{direction}}邊，{{height}}。",
      rising: "{{body}}從{{direction}}邊升起，要找那個方向沒有遮蔽的地方。",
      setting: "{{body}}從{{direction}}邊落下，要找那個方向沒有遮蔽的地方。",
    },
    height: {
      lowest: "仰角只有 {{altitude}} 度，很靠近地平線，要找沒有遮蔽的地方",
      low: "仰角 {{altitude}} 度，位置偏低",
      middle: "仰角 {{altitude}} 度，大約在半空中",
      high: "仰角 {{altitude}} 度，接近頭頂",
    },
    localDate: {
      later: "標題用的是世界時的日期，最精彩的時刻在{{city}}已經是{{date}}。",
      earlier: "標題用的是世界時的日期，最精彩的時刻在{{city}}還是{{date}}。",
    },
    notVisible: {
      solar: "{{city}}看不到這次{{kind}}。",
      lunar: "{{city}}看不到這次{{kind}}，看得出變化的時候，月亮在地平線下。",
      penumbral: "{{city}}看不到這次半影月食。",
      penumbralNote: "不過半影月食只讓月面稍微變暗，在看得到月亮的地方也很難察覺。",
      cities: {
        same: "看得到的城市有<cities/>。",
        partial: "<cities/>看得到日偏食。",
        mixed: "<cities/>至少看得到日偏食。",
      },
      someCities: {
        same: "共有 {{count}} 個城市看得到，包括<cities/>。",
        partial: "共有 {{count}} 個城市看得到日偏食，包括<cities/>。",
        mixed: "共有 {{count}} 個城市至少看得到日偏食，包括<cities/>。",
      },
      noCity: "這裡列出的城市都看不到。",
      greatest: "這裡列出的城市都看不到，遮得最多的地點在{{place}}附近。",
    },
    place: "{{latitude}}、{{longitude}}",
    north: "北緯 {{degrees}} 度",
    south: "南緯 {{degrees}} 度",
    east: "東經 {{degrees}} 度",
    west: "西經 {{degrees}} 度",
    solarSafety: {
      // 開頭的一句提醒，連到完整的說明
      reminder: "不可以直接用眼睛看太陽，要戴日食眼鏡。<safety>怎麼保護眼睛</safety>",
      reminderTotal:
        "除了太陽完全被遮住的那幾分鐘，都不可以直接用眼睛看太陽，要戴日食眼鏡。<safety>怎麼保護眼睛</safety>",
      title: "看日食要保護眼睛",
      rule: "看日食一定要戴符合 ISO 12312-2 標準的日食眼鏡，或用投影法間接看。",
      exception: {
        total: "只有太陽完全被遮住的那幾分鐘可以直接看；陽光一露出來，就要馬上戴回日食眼鏡。",
        partial:
          "只有日全食中太陽完全被遮住的那幾分鐘可以直接看，{{city}}看不到這個階段，因此全程都要保護眼睛。",
        none: "只有日全食中太陽完全被遮住的那幾分鐘可以直接看，其他階段都要保護眼睛。",
      },
      projection: {
        title: "投影法怎麼做",
        text: "在厚紙板上戳一個小孔，背對太陽，讓陽光穿過小孔落在另一張白紙上。看紙上的光點，就能看到太陽缺了一角。",
      },
      gear: {
        title: "這些東西擋不住",
        text: "一般太陽眼鏡和底片擋不住會傷害視網膜的光。望遠鏡和相機的鏡頭前端要另外裝太陽濾鏡，也不要戴著日食眼鏡去看。詳見 <nasa>NASA 的日食安全說明（英文）</nasa>。",
      },
    },
    lunarSafety: {
      title: "看月食不傷眼睛",
      rule: "月食可以直接用肉眼觀看，不需要濾鏡或任何器材。",
      tip: {
        total: "全食時月面會轉成暗紅色，用雙筒望遠鏡看，顏色的層次會更清楚。",
        partial: "用雙筒望遠鏡看，地球影子的邊緣會更清楚。",
        penumbral: "半影月食的變化很小，比較食甚前後拍的照片，比用眼睛看容易察覺。",
      },
    },
    map: {
      title: "哪裡看得到{{kind}}？",
      summary: {
        total: "全食帶經過{{regions}}。",
        annular: "環食帶經過{{regions}}。",
        hybrid: "全食與環食的地帶經過{{regions}}。",
        longest: "最久的地點在{{name}}（{{place}}），約 {{duration}}。",
        partial:
          "這次只有偏食，地球上任何地方都看不到全食或環食。遮得最多的地點在{{place}}附近，太陽最多約 {{percent}}% 被遮住。",
      },
      band: { total: "全食帶", annular: "環食帶", hybrid: "全食與環食的地帶" },
      longest: "最久 {{duration}}",
      label: "{{kind}}的路徑地圖，以食甚地點為中心的半個地球",
      labelPartial: "{{kind}}的範圍地圖，以食甚地點為中心的半個地球",
      marker: "查詢位置：{{place}}。用方向鍵移動，按住 Shift 移動得更快",
      legend: {
        label: "圖例",
        level: "太陽最多被遮住多少",
        shadow: "月亮的影子",
      },
      farSide: "{{city}}在地球的另一面，圖上只標出方向。",
      universalTime: "世界時",
      slider: "月影的時刻",
      time: "世界時 {{universalTime}}，{{city}}時間 {{cityTime}}",
      play: "播放月影",
      pause: "暫停月影",
      zoomIn: "放大",
      zoomOut: "縮小",
      backToCity: "回到{{city}}",
      hint: "點選地圖上的任何地方，查看那裡看得到什麼。用鍵盤時，移到圓圈標記後按方向鍵，每次移動 1 度，按住 Shift 為 5 度。",
      note: "路徑由本站計算，並和 <nasa>NASA 的路徑表（英文）</nasa>核對過。沒有計入月球邊緣的高低起伏。帶的位置通常差不到 5 公里，高緯度可能差到 10 公里。",
      notePartial:
        "範圍由本站計算，可以對照 <nasa>NASA 的示意圖（英文）</nasa>。遮住不到 0.5% 的地方很難察覺，不算在範圍內。",
      live: "地球是從太空看到的樣子，晝夜和影子都依圖上的時刻計算，越暗的地方太陽被遮住越多。黑點是看得到全食或環食的地方，畫得比實際大一點。雲沒有畫出來，影子的深淺、城市燈光、海的顏色與大氣的光暈都調整過。地表影像：<textures>Solar System Scope</textures>（<license>CC BY 4.0</license>）。",
      livePartial:
        "地球是從太空看到的樣子，晝夜和影子都依圖上的時刻計算，越暗的地方太陽被遮住越多。雲沒有畫出來，影子的深淺、城市燈光、海的顏色與大氣的光暈都調整過。地表影像：<textures>Solar System Scope</textures>（<license>CC BY 4.0</license>）。",
      view: {
        caption: "標記位置看得到的時段",
        total: "看得到日全食，全食約 {{duration}}。",
        annular: "看得到日環食，環食約 {{duration}}。",
        partial: "看得到日偏食，太陽最多約 {{percent}}% 被遮住。",
        night: "看不到，日食時太陽在地平線下。",
        outside: "看不到，月亮的影子沒有經過這裡。",
        rises: "日出時已經開始，只看得到後面一段。",
        sets: "日落時還沒結束，只看得到前面一段。",
        risesAndSets: "日出時已經開始，日落時還沒結束。",
        begin: "開始",
        best: "遮最多",
        end: "結束",
        altitude: "遮最多時的太陽仰角",
      },
    },
    simulation: {
      title: { solar: "看月亮怎麼遮住太陽", lunar: "看月亮怎麼走進地球影子" },
      view: {
        city: "以{{city}}抬頭看到的方向呈現，上方是天頂。",
        solarGreatest:
          "{{city}}看不到這次日食，這裡是食甚地點（{{place}}）看到的樣子，上方是天頂。",
        lunarGreatest:
          "{{city}}看不到這次月食，這裡是當時月亮高掛的地點（{{place}}）看到的樣子，上方是天頂。",
      },
      outline: {
        solar: "月亮在太陽外面時其實看不見，畫出來是為了方便對照。",
        lunar: "兩圈細線是地球本影和半影的邊緣，實際上在天空中看不到。",
      },
      illustrative: {
        solar: "全食時日冕的形狀是示意，實際每次都不同。",
        lunar: "月面的斑紋是示意。",
      },
      // 即時畫面出現時取代上面那一句；kit 是月面與高度資料的來源
      live: {
        total:
          "月球邊緣的高低取自 <kit>NASA 的測量</kit>，鑽石環與貝里珠由此算出；日冕與日珥的形狀、光芒的大小是示意，全食時的月面調亮了。播放到食既與生光前後會放慢。",
        partial: "月球邊緣的高低取自 <kit>NASA 的測量</kit>；光芒的大小是示意。",
        lunar:
          "月面是 <kit>NASA 的影像</kit>。影子裡的紅色是穿過地球大氣的陽光，實際上非常暗，這裡調亮了；每次月食的深淺不同，顏色是示意。",
        lunarPartial:
          "月面是 <kit>NASA 的影像</kit>。影子裡的月面實際上非常暗，偏食時看起來多半是黑的，這裡調亮了，才看得到淡淡的紅色。",
        penumbral:
          "月面是 <kit>NASA 的影像</kit>。明暗依太陽被地球遮住的比例計算；半影月食的變化很小，看不太出來是正常的。",
      },
      zenith: "天頂方向",
      below: {
        solar: "太陽在地平線下，這時看不到。",
        lunar: "月亮在地平線下，這時看不到。",
      },
      coverage: { solar: "遮住面積", lunar: "進入本影" },
      value: {
        solar: "{{time}}，遮住 {{percent}}%，{{altitude}}",
        lunar: "{{time}}，進入本影 {{percent}}%，{{altitude}}",
      },
      altitude: "仰角 {{altitude}} 度",
      label: "{{phase}}：{{value}}",
      slider: "時刻",
      play: "播放",
      pause: "暫停",
      phases: {
        before: "尚未開始",
        penumbral: "半影食",
        partial: "偏食",
        total: "全食",
        annular: "環食",
        after: "已經結束",
      },
      events: {
        penumbralBegin: "半影食始",
        partialBegin: "初虧",
        totalBegin: "食既",
        peak: "食甚",
        totalEnd: "生光",
        partialEnd: "復圓",
        penumbralEnd: "半影食終",
      },
    },
    // 環食沒有食既與生光，改用這兩個名稱
    ring: { totalBegin: "環食始", totalEnd: "環食終" },
    past: "這一次已經過了，以下留著當時的資料。",
    // 開頭答案之後的補充
    highlights: {
      total: "全食最久的地方在{{name}}，約 {{duration}}；<path>看全食帶經過哪裡</path>。",
      annular: "環食最久的地方在{{name}}，約 {{duration}}；<path>看環食帶經過哪裡</path>。",
      century:
        "新聞常叫它<space>「世紀日食」</space>，因為在大陸上看得到的日全食，要到 2114 年才有更久的。2009 年 7 月 22 日那次其實更久，但只有太平洋上的幾座小島看得到那麼長。",
      next: {
        solar: "{{city}}下一次看得到的日食是 <eclipse>{{name}}</eclipse>。",
        lunar: "{{city}}下一次明顯看得到的月食是 <eclipse>{{name}}</eclipse>。",
        // 當地看到的類型不同時
        solarLocal: "{{city}}下一次看得到的日食是 <eclipse>{{name}}</eclipse>，在當地是{{kind}}。",
        lunarLocal:
          "{{city}}下一次明顯看得到的月食是 <eclipse>{{name}}</eclipse>，在當地是{{kind}}。",
      },
    },
    phases: {
      title: "各階段時刻",
      live: "想看直播，<live>timeanddate 會轉播多數的日食與月食</live>，頁面上列出接下來會播哪幾次。",
      // 當地看不到時，全球最早與最晚看得到的時刻
      global: {
        partialBegin: "最早有地方開始缺角",
        totalBegin: { total: "最早有地方開始全食", annular: "最早有地方開始環食" },
        totalEnd: { total: "最後一處全食結束", annular: "最後一處環食結束" },
        partialEnd: "最後一處恢復原狀",
      },
      note: "以{{city}}當地時間表示。初虧是開始缺角，食既到生光之間是全食，食甚是最深的時候，復圓是恢復原狀。仰角 0 度在地平線，90 度在頭頂。",
      noteAnnular:
        "以{{city}}當地時間表示。初虧是開始缺角，環食始到環食終之間看得到一圈光環，食甚是最深的時候，復圓是恢復原狀。仰角 0 度在地平線，90 度在頭頂。",
      notePast: "{{city}}看不到，因此列出全球的時刻。",
      noteNotVisible: "{{city}}看不到，因此列出全球的時刻，收看網路直播時可以對照。",
      phase: "階段",
      localTime: "當地時刻",
      utc: "世界時（UTC）",
      cityTime: "{{city}}時間",
      altitude: { solar: "太陽仰角", lunar: "月亮仰角" },
      belowHorizon: "在地平線下",
      solarRise: "日出",
      solarSet: "日落",
      lunarRise: "月出",
      lunarSet: "月落",
      deepest: "（遮得最多）",
    },
    cities: {
      title: "各城市看得到嗎",
      taiwan: "台灣各地",
      noteSolar: "時刻是各城市當地時間，取看得到的時段中遮得最多的時候。選城市可以看詳細時刻。",
      noteLunar: "時刻是各城市當地時間，取看得到的時段中最接近食甚的時候。選城市可以看詳細時刻。",
      city: "城市",
      visibility: "可見情形",
      bestTime: "最精彩時刻",
    },
    facts: {
      title: "這次{{kind}}的數字",
      note: "全球的數值，不受所選城市影響。",
      totalDuration: "全食最長",
      annularDuration: "環食最長",
      coverage: "最多遮住",
      greatest: "遮得最多的地點",
      lunarTotalDuration: "全食長度",
      lunarPartialDuration: "初虧到復圓",
      lunarDuration: "半影食全程",
      lunarCoverage: "進入本影的月面",
      approximate: "約 {{duration}}",
      hoursMinutes: "{{hours}} 小時 {{minutes}} 分",
    },
    totality: {
      title: "全食帶裡的城市",
      note: "以市中心計算，時刻是當地時間、食甚的時候。同一座城市裡，離全食帶中央愈近，全食愈久。",
      city: "地點",
      time: "當地時刻",
      duration: "全食長度",
      // 給打算出國看的人
      safety:
        "到當地看也要帶日食眼鏡，只有太陽完全被遮住的那幾分鐘可以直接看。<safety>怎麼保護眼睛</safety>",
      names: {
        cadiz: "西班牙加的斯",
        malaga: "西班牙馬拉加",
        tangier: "摩洛哥丹吉爾",
        oran: "阿爾及利亞奧蘭",
        sfax: "突尼西亞斯法克斯",
        benghazi: "利比亞班加西",
        luxor: "埃及路克索",
        jeddah: "沙烏地阿拉伯吉達",
        mecca: "沙烏地阿拉伯麥加",
        sanaa: "葉門沙那",
        kununurra: "澳洲庫努納拉",
        tennantCreek: "澳洲滕南特克里克",
        dubbo: "澳洲達博",
        orange: "澳洲奧蘭治",
        sydney: "澳洲雪梨",
        queenstown: "紐西蘭皇后鎮",
        dunedin: "紐西蘭但尼丁",
        windhoek: "納米比亞溫荷克",
        pietermaritzburg: "南非彼得馬里茨堡",
        durban: "南非德班",
        streakyBay: "澳洲斯特里基灣",
      },
    },
    adjacent: {
      label: "前後的日食與月食",
      previous: "上一次",
      next: "下一次",
    },
  },
} satisfies {
  contacts: Record<"peak" | keyof LunarEclipse["contacts"], string>;
  [key: string]: unknown;
};
