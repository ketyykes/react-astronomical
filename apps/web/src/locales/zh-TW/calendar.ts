export default {
  // 沒有年份的網址，用於 llms.txt
  meta: {
    title: "整年天象：日食、月食、流星雨日期",
    description:
      "依月份列出一整年的日食、月食、流星雨、新月與滿月、行星衝與相合，以及二十四節氣。2026 到 2035 年各有一頁，這個網址會連到最近的一年。",
  },
  year: {
    title: "{{year}} 年天象",
    fullMoons: "{{year}} 年的滿月、中秋與超級月亮",
    meta: {
      title: "{{year}} 年天象：日食、月食、流星雨日期",
      description:
        "{{summary}}查 {{year}} 年每個月的流星雨、新月與滿月、行星衝與相合、二十四節氣是哪一天，以及台北、香港、東京、紐約等城市幾點看得到。",
    },
  },
  navigation: {
    // 頁首的切換與頁尾的前後年連結要分得出來
    switch: "切換年份",
    label: "其他年份",
    previous: "上一年",
    next: "下一年",
  },
  summary: {
    solarCount_one: "{{count}} 次日食",
    solarCount_other: "{{count}} 次日食",
    lunarCount_one: "{{count}} 次月食",
    lunarCount_other: "{{count}} 次月食",
    // 不含半影月食
    umbralCount_one: "{{count}} 次月全食或月偏食",
    umbralCount_other: "{{count}} 次月全食或月偏食",
    world: {
      noPenumbral: "{{year}} 年有 {{solar}}、{{lunar}}。",
      somePenumbral_one:
        "{{year}} 年有 {{solar}}、{{lunar}}，其中 {{count}} 次是肉眼幾乎看不出來的半影月食。",
      somePenumbral_other:
        "{{year}} 年有 {{solar}}、{{lunar}}，其中 {{count}} 次是肉眼幾乎看不出來的半影月食。",
      allPenumbral: "{{year}} 年有 {{solar}}、{{lunar}}，月食都是肉眼幾乎看不出來的半影月食。",
    },
    city: {
      both: "{{city}}看得到 {{solar}}，以及 {{lunar}}。",
      solarOnly: "{{city}}看得到 {{solar}}，沒有看得到的月全食或月偏食。",
      lunarOnly: "{{city}}看得到 {{lunar}}，看不到日食。",
      none: "{{city}}看不到日食，也沒有看得到的月全食或月偏食。",
    },
  },
  highlights: {
    title: "{{year}} 年重點",
    note: "看得到的日食和月食優先，其次是其他地區的日全食、火星衝、月光影響小的大型流星雨、最大的滿月，以及靠得很近的行星；有空位時再列其他地區的日環食。最多六項，依日期排列。「超級月亮」沒有統一的定義，這裡只列離地球最近的滿月。",
    fullMoonName: "{{year}} 年最大的滿月",
    solarTotal: "{{city}}看得到日全食，{{time}} 太陽會完全被遮住，前後約 {{duration}}。",
    solarAnnular: "{{city}}看得到日環食，{{time}} 太陽會剩下一圈光環，前後約 {{duration}}。",
    solarPartial: "{{city}}看得到日偏食，{{time}} 遮得最多，太陽有 {{percent}}% 被遮住。",
    solarHidden: "{{text}}。",
    totalAt: "在{{region}}，太陽會完全被遮住約 {{duration}}。",
    annularAt: "在{{region}}，太陽會剩下一圈光環，最久約 {{duration}}。",
    lunarTotal: "整個月面會變成暗紅色，用肉眼就能看。{{period}} 看得到，{{time}} 食得最深。",
    lunarPartial:
      "地球的影子會遮住 {{percent}}% 的月面，用肉眼就能看。{{period}} 看得到，{{time}} 遮得最多。",
    lunarSlight:
      "地球的影子只擦過月面，{{time}} 遮得最多時也只有邊緣一小角變暗，不容易察覺。{{period}} 看得到。",
    lunarMoonset:
      "整個月面會變成暗紅色，用肉眼就能看。{{period}} 看得到，{{totalBegin}} 起全食，月亮 {{moonset}} 落下時還沒到食甚。",
    lunarTotalityHidden: "{{period}} 看得到月偏食；全食的時候，月亮在地平線下。",
    meteorShower: "理想暗空下每小時約 {{rate}} 顆，{{moon}}。{{period}} 最適合看。",
    mars: "火星離地球最近、也最亮的時候，約兩年一次。{{period}} 用肉眼就看得到。",
    conjunction: "最近時相距約 {{degrees}} 度（滿月的寬度約 0.5 度）。{{look}}。",
    fullMoon:
      "離地球約 {{distance}} 公里，看起來比 {{year}} 年最小的滿月寬約 {{percent}}%。{{view}}。",
  },
  months: {
    title: "每月天象",
    note: "日期與時刻是{{city}}當地時間，跨過午夜的天象列在開始的那一天。流星顆數以沒有光害的暗空估計，市區會少很多。",
    terms:
      "「衝」是行星來到太陽的正對面，整夜看得到；「大距」是水星或金星看起來離太陽最遠，比較容易找到。",
    safety:
      "看日食要戴符合 ISO 12312-2 標準的日食眼鏡，一般太陽眼鏡不行。也不要用望遠鏡或雙筒望遠鏡找太陽附近的行星。",
  },
  solarTerms: {
    title: "{{year}} 年二十四節氣",
    note: "時刻是{{city}}當地時間。太陽在黃道上每走 15 度就是一個節氣，日期每年差不到兩天。由本站計算，和中央氣象署的日曆資料表最多差 1 分鐘。",
    southern: "節氣的名稱依北半球的季節，南半球正好相反。",
    // 今天所在的節氣與下一個
    now: {
      today: "今天是{{name}}，交節的時刻是 {{time}}。",
      since: "現在的節氣是{{name}}，從 <nowrap>{{date}}</nowrap>開始。",
      tomorrow: "下一個是{{name}}，就是明天，<nowrap>{{date}} {{time}}</nowrap>。",
      next: "下一個是{{name}}，<nowrap>{{date}} {{time}}</nowrap>，<nowrap>還有 {{days}} 天</nowrap>。",
    },
    current: "現在",
    names: {
      minorCold: "小寒",
      majorCold: "大寒",
      startOfSpring: "立春",
      rainWater: "雨水",
      awakeningOfInsects: "驚蟄",
      springEquinox: "春分",
      clearAndBright: "清明",
      grainRain: "穀雨",
      startOfSummer: "立夏",
      grainBuds: "小滿",
      grainInEar: "芒種",
      summerSolstice: "夏至",
      minorHeat: "小暑",
      majorHeat: "大暑",
      startOfAutumn: "立秋",
      endOfHeat: "處暑",
      whiteDew: "白露",
      autumnEquinox: "秋分",
      coldDew: "寒露",
      frostDescent: "霜降",
      startOfWinter: "立冬",
      minorSnow: "小雪",
      majorSnow: "大雪",
      winterSolstice: "冬至",
    },
  },
  period: {
    evening: "{{begin}} 到 {{end}}",
    overnight: "{{begin}} 到隔天 {{end}}",
    // 整段都在午夜到天亮之間
    early: "凌晨 {{begin}} 到 {{end}}",
  },
  // 列在前一天的天象，過了午夜的時刻
  nextDay: "隔天 {{time}}",
  // 所選城市看不到的日食或月食
  elsewhere: {
    none: "{{city}}看不到",
    some: "{{city}}看不到；{{places}}",
    penumbral: "{{city}}看不到；這時月亮在{{cities}}的地平線上，但肉眼也幾乎看不出來",
    total: "{{cities}}看得到{{kind}}",
    annular: "{{cities}}看得到{{kind}}",
    partial: "{{cities}}看得到{{kind}}",
    separator: "，",
  },
  seasons: {
    marchEquinox: "春分",
    juneSolstice: "夏至",
    septemberEquinox: "秋分",
    decemberSolstice: "冬至",
  },
  newMoon: "新月",
  details: {
    solarTotal: "{{city}}看得到日全食，{{time}} 太陽完全被遮住",
    solarAnnular: "{{city}}看得到日環食，{{time}} 太陽剩下一圈光環",
    solarPartial: "{{city}}看得到日偏食，{{time}} 遮得最多，太陽有 {{percent}}% 被遮住",
    lunarTotal: "{{period}} 看得到，{{time}} 月面完全在地球本影裡",
    lunarPartial: "{{period}} 看得到，{{time}} 遮得最多，月面有 {{percent}}% 進入地球本影",
    lunarTotalityHidden: "{{period}} 看得到月偏食，全食時月亮在地平線下",
    lunarSlight: "{{period}} 看得到，但只有邊緣一小角變暗，不容易察覺",
    lunarMoonset: "{{period}} 看得到，{{totalBegin}} 起全食，月亮 {{moonset}} 落下時還沒到食甚",
    lunarPenumbral: "{{time}} 最明顯，但肉眼幾乎看不出來",
    lunarPenumbralHidden: "看不出來：變化很小，而且 {{peak}} 食甚時月亮在地平線下",
    // 沒有中心線的日偏食，只在南北極附近看得到
    eclipsePolar: "{{city}}看不到，主要在高緯度地區看得到",
    greatest: "{{text}}，時間最長的地方在{{region}}",
    meteorShower: "{{period}} 最適合看，暗空每小時約 {{rate}} 顆，{{moon}}",
    fullMoon: "{{time}} 最圓，當天晚上整夜可見",
    newMoon: "前後幾晚幾乎沒有月光，適合看暗的星星",
    fullMoonEarly: "凌晨 {{time}} 最圓，前一天晚上到這天清晨整夜可見",
    // 上午最圓，前後兩晚看起來差不多
    fullMoonMorning: "{{time}} 最圓，前一晚和當晚都很圓",
    largestFullMoon: "{{text}}，是 {{year}} 年最大的滿月，離地球約 {{distance}} 公里",
    opposition: "{{period}} 看得到，是約一年一次最亮的時候",
    marsOpposition: "{{period}} 看得到，是約兩年一次最亮的時候",
    binocularsOpposition: "{{period}} 看得到，要用雙筒望遠鏡或天文望遠鏡",
    lookMorning: "清晨 {{time}} 往{{direction}}方看",
    lookEvening: "傍晚 {{time}} 往{{direction}}方看",
    conjunction: "{{look}}，最近時相距約 {{degrees}} 度",
    moonApproach: "{{time}} 最靠近，相距 {{degrees}} 度",
    moonHidesPlanet: "會被月亮遮住一段時間，{{time}} 在月亮後面",
    afterMidnight: "凌晨 {{time}}",
    beforeDawn: "清晨 {{time}}",
    elongation: "{{look}}，離太陽約 {{degrees}} 度",
    planetHidden: {
      nearSun: "{{city}}看不到，離太陽太近",
      noDarkness: "{{city}}看不到，整夜天色都不會全暗",
      belowHorizon: "{{city}}看不到，天色夠暗時在地平線下",
      tooLow: "{{city}}看不到，天色夠暗時仰角不到 10 度",
      tooBrief: "{{city}}看不到，天色夠暗時仰角 10 度以上不到 5 分鐘",
    },
    season: {
      north: {
        marchEquinox: "{{time}} 太陽直射赤道，各地白天和黑夜大約等長",
        juneSolstice: "{{time}} 太陽直射北回歸線，北半球白天最長",
        septemberEquinox: "{{time}} 太陽直射赤道，各地白天和黑夜大約等長",
        decemberSolstice: "{{time}} 太陽直射南回歸線，北半球白天最短",
      },
      south: {
        marchEquinox: "{{time}} 太陽直射赤道。南半球季節相反，{{city}}是秋分",
        juneSolstice: "{{time}} 太陽直射北回歸線。南半球季節相反，{{city}}白天最短，是冬至",
        septemberEquinox: "{{time}} 太陽直射赤道。南半球季節相反，{{city}}是春分",
        decemberSolstice: "{{time}} 太陽直射南回歸線。南半球季節相反，{{city}}白天最長，是夏至",
      },
    },
  },
  subscribe: {
    title: "訂閱{{city}}的天象",
    note: "只包含接下來一年看得到的天象，不限於 {{year}} 年。",
  },
};
