import planetNames from "./planet-names";
import sky from "./sky";

const { aqr, ari, cap, cnc, gem, leo, lib, oph, ori, peg, psc, sco, sgr, tau, vir } =
  sky.constellations;

export default {
  meta: {
    title: "今晚看得到哪些行星？水星到海王星的時間與方位",
    description:
      "你的城市今晚看得到哪些行星、幾點往哪個方向找、需不需要望遠鏡，未來一年的行星衝、大距與相合，以及下一次行星連珠是什麼時候。可以查 1900 到 2100 年任何一晚，也可以換成其他城市。",
  },
  name: "行星",
  title: {
    tonight: "{{city}}今晚看得到<wbr/>哪些行星？",
    other: "{{city}}<wbr/>{{date}}<wbr/>看得到<wbr/>哪些行星？",
  },
  controls: {
    label: "選擇日期",
    date: "哪一天晚上",
    previous: "前一天",
    next: "後一天",
    current: "今晚",
    submit: "查詢",
  },
  names: planetNames,
  // 只列行星會經過的星座
  constellations: {
    aqr,
    ari,
    cap,
    cnc,
    gem,
    leo,
    lib,
    oph,
    ori,
    peg,
    psc,
    sco,
    sgr,
    tau,
    vir,
    cet: "鯨魚座",
    crt: "巨爵座",
    crv: "烏鴉座",
    hya: "長蛇座",
    sct: "盾牌座",
    sex: "六分儀座",
  },
  position: {
    direction: "在{{direction}}方、仰角約 {{altitude}} 度",
    overhead: "幾乎在頭頂，仰角約 {{altitude}} 度",
  },
  lineup: {
    title: "用同一支望遠鏡看",
    answer:
      "{{date}}，從地球看過去最大的行星是{{largest}}，直徑 {{largestSize}}；最小的是{{smallest}}，只有 {{smallestSize}}。滿月的直徑大約是{{largest}}的 {{ratio}} 倍，所以行星要用望遠鏡才看得出是圓的。",
    size: "{{value}} 角秒",
    still: "七顆行星與月球邊緣都照看起來的大小，用同一個比例畫。",
    start: "回到那一天",
    peak: "{{planet}}最大",
    play: "播放",
    pause: "暫停",
    slider: "接下來一年的日期",
    note: "大小、盈虧與土星環的傾斜都依當天計算，上方是天球的北方。行星實際上分散在天空各處，這裡為了比較才排在一起，亮度也調成相近；自轉的速度與正對我們的那一面是示意。下方是月球的南緣（南方朝上），影像來自 NASA 月球勘測軌道飛行器（LRO）。1 角秒是 1 度的 3600 分之一。",
  },
  answer: {
    visible_one: "{{date}}這一晚，{{city}}的天空有 {{count}} 顆肉眼可見的行星：{{groups}}。",
    visible_other: "{{date}}這一晚，{{city}}的天空有 {{count}} 顆肉眼可見的行星：{{groups}}。",
    none: "{{date}}這一晚，在{{city}}用肉眼看不到任何一顆行星，原因列在下方清單裡。",
    groups: {
      evening: "傍晚有{{planets}}",
      allNight: "整夜有{{planets}}",
      midnight: "深夜有{{planets}}",
      lateNight: "半夜前到清晨有{{planets}}",
      morning: "清晨有{{planets}}",
    },
    // 半夜前那組標出從幾點開始；深夜那組標出起訖
    since: "{{planet}}（{{start}} 起）",
    during: "{{planet}}（{{start}} 到 {{end}}）",
  },
  sky: "看這一晚的星圖，拖曳時間找位置",
  map: "看行星現在在太陽系的哪裡",
  exoplanets: "看所有已知的系外行星",
  timeline: {
    title: "從日落到日出",
    note: "時刻是{{city}}當地時間。",
    sky: "{{sunsetDate}} {{sunset}} 日落，{{duskEnd}} 到 {{dawnStart}} 天色全暗，{{sunriseDate}} {{sunrise}} 日出。",
    skyWithoutDarkness:
      "{{sunsetDate}} {{sunset}} 日落，整夜天色都不會全暗，{{sunriseDate}} {{sunrise}} 日出。",
    label:
      "{{city}}的行星時間軸，橫軸是日落到日出，畫出{{planets}}在天上的時段。詳細時刻列在下方清單。",
    sunset: "日落 {{time}}",
    sunrise: "日出 {{time}}",
    now: "現在 {{time}}",
    legend: {
      nakedEye: "肉眼可見",
      binoculars: "需要雙筒望遠鏡以上",
      best: "位置最高",
      bright: "天還亮",
      twilight: "天色漸暗或漸亮",
      dark: "天色全暗",
    },
    hidden: "這一晚看不到{{planets}}，原因列在下方清單。",
  },
  list: {
    title: "七顆行星怎麼找",
    note: "時刻是{{city}}當地時間。「在天上」是指天色夠暗、仰角 10 度以上，而且至少有 5 分鐘；手臂伸直，一個拳頭約 10 度。這段時間偏前半夜標為「傍晚」，偏後半夜標為「清晨」，其中半夜前就升得夠高的標為「半夜前到清晨」，只有半夜前後升得夠高的標為「深夜」，天黑後八成以上的時間都在天上的標為「整夜」。",
    // 只有今晚列出雲量
    cloudNote: "雲量是這段時間預報的最低與最高值，夜裡只算剩下的部分。",
    telescope:
      "五顆肉眼行星都不需要望遠鏡。如果有小型天文望遠鏡，還能看到土星環、木星的四顆大衛星，以及金星像月亮一樣的盈虧。",
    periods: {
      evening: "傍晚",
      allNight: "整夜",
      midnight: "深夜",
      lateNight: "半夜前到清晨",
      morning: "清晨",
    },
    hidden: "這一晚看不到",
    // 天色夠暗時，還在天上的行星現在的位置
    now: "現在{{position}}",
    when: "<start>{{start}}</start> 到 <end>{{end}}</end> 在天上，<best>{{best}}</best> 位置最高，{{position}}。",
    reasons: {
      nearSun: "離太陽太近，被日光蓋過。",
      noDarkness: "這個季節整夜天色都不會全暗，看不到這麼暗的行星。",
      belowHorizon: "天色夠暗的時候都在地平線下。",
      tooLow: "天色夠暗的時候位置太低，仰角不到 10 度。",
      tooBrief: "天色夠暗的時候，仰角 10 度以上的時間不到 5 分鐘。",
    },
    // 看不到時，之後最早看得到的那一晚
    next: {
      beforeMidnight: "下一次從 <night>{{date}}</night>起，在午夜前看得到。",
      afterMidnight: "下一次從 <night>{{date}}</night>起，在午夜後看得到。",
    },
    magnitude: "亮度",
    magnitudeValue: "{{magnitude}} 等",
    constellation: "星座",
    equipment: "器材",
    cloud: "雲量",
    equipments: { nakedEye: "肉眼", binoculars: "雙筒望遠鏡以上" },
  },
  seasons: {
    title: "每顆行星什麼時候看得到？",
    note: "依{{city}}計算接下來一年，到 {{end}}為止。標準和上面的清單相同：天色夠暗、仰角 10 度以上至少 5 分鐘，沒有考慮天氣。水星和金星只在天黑後或天亮前的幾小時內看得到。午夜後的日期是當天早上，連結會打開前一天開始的那一晚。",
    label:
      "{{city}}接下來一年的行星時間軸，橫軸是月份，畫出五顆肉眼行星在午夜前與午夜後看得到的期間。詳細日期列在下方。",
    sessions: { beforeMidnight: "午夜前", afterMidnight: "午夜後" },
    legend: { beforeMidnight: "上：午夜前看得到", afterMidnight: "下：午夜後看得到" },
    whole: "整年",
    until: "到 <day>{{end}}</day>",
    since: "<night>{{start}}</night>起",
    range: "<night>{{start}}</night>到 <day>{{end}}</day>",
    single: "<night>{{start}}</night>",
    separator: "、",
    never: "看不到",
    none: "這段期間沒有看得到 5 分鐘以上的晚上，天色夠暗時多半升不到 10 度。",
  },
  // 接下來月亮靠近行星
  approaches: {
    title: "接下來月亮靠近哪顆行星",
    note: "不認得星座也能找到行星：先找月亮，再往寫的方向看。只列{{city}}看得到、相距 8 度以內的，時刻是那一晚最靠近的時候；伸直手臂，一個拳頭大約 10 度。點日期可以看那一刻的星圖。",
    item: "在月亮{{side}} {{separation}} 度，月亮照亮 {{percent}}%。",
    hidden: "會被月亮遮住一段時間，月亮照亮 {{percent}}%。",
  },
  events: {
    title: "未來一年的行星大事",
    note: "「衝」是外側的行星來到太陽的正對面，「大距」是水星或金星看起來離太陽最遠，「相合」是兩顆行星看起來靠得很近。大距與相合只看黃昏或黎明時有沒有 10 度高，有些只看得到幾分鐘。日期是在{{city}}最適合看的那一天；看不到的，列出事件發生的當地日期。",
    names: {
      opposition: "{{planet}}衝",
      elongation: { east: "{{planet}}東大距", west: "{{planet}}西大距" },
      conjunction: "{{first}}與{{second}}相合",
    },
    facts: {
      opposition: "{{planet}}在太陽的正對面，前後幾週離地球最近，也最亮。",
      elongation: {
        east: "從地球看，{{planet}}離太陽最遠，約 {{degrees}} 度，在日落後的天空。",
        west: "從地球看，{{planet}}離太陽最遠，約 {{degrees}} 度，在日出前的天空。",
      },
      conjunction: "最接近時相距約 {{degrees}} 度，{{comparison}}。",
      veryClose: "最接近時相距不到 0.1 度，肉眼看起來幾乎疊在一起。",
    },
    // 滿月的視直徑約 0.5 度
    moonWidths: {
      under: "不到一個滿月的寬度",
      about: "大約一個滿月的寬度",
      over: "比一個滿月再寬一點",
      many: "大約是 {{count}} 個滿月排成一排的寬度",
    },
    views: {
      allNight: "整夜看得到（{{start}} 到 {{end}}），{{time}} 位置最高，{{position}}。",
      partOfNight: "{{start}} 到 {{end}} 看得到，{{time}} 位置最高，{{position}}。",
      binoculars: "需要雙筒望遠鏡以上的器材。",
      // 最佳時刻已過午夜，與該項標示的日期不同天
      nextDay: "隔天 {{time}}",
      evening: "傍晚看得到，{{time}} 天色夠暗時{{position}}。",
      morning: "清晨看得到，{{time}} 天色變亮前{{position}}。",
    },
    hidden: {
      nearSun: "看不到，因為離太陽太近。",
      noDarkness: "在{{city}}看不到，因為這時整夜天色都不會全暗。",
      belowHorizon: "在{{city}}看不到，因為天色夠暗時它在地平線下。",
      tooLow: "在{{city}}看不到，因為天色夠暗時仰角不到 10 度。",
      tooBrief: "在{{city}}看不到，因為天色夠暗時，仰角 10 度以上的時間不到 5 分鐘。",
    },
    hiddenSummary_one: "在{{city}}看不到的 {{count}} 項",
    hiddenSummary_other: "在{{city}}看不到的 {{count}} 項",
    warning:
      "不要用望遠鏡或雙筒望遠鏡對著太陽附近找行星。太陽只要進入視野，就會<safety>立刻造成嚴重的眼睛傷害</safety>。看清晨或傍晚的行星，要在日出前收起望遠鏡，或等太陽完全落下再拿出來。",
  },
  parades: {
    title: "接下來什麼時候有行星連珠？",
    note: "依{{city}}計算到 2035 年底，沒有算進雲量。清晨的日期是當天早上，連結會打開前一天開始的那一晚。",
    next: "{{city}}下一次同時看得到四顆以上的肉眼行星，是 {{start}}到 {{end}}的{{session}}。",
    nextDay: "{{city}}下一次同時看得到四顆以上的肉眼行星，是 {{start}}的{{session}}。",
    ongoing: "{{city}}這幾天的{{session}}就同時看得到四顆以上的肉眼行星，到 {{end}}為止。",
    complete_one:
      "五顆到齊最好的機會是 <night>{{date}}{{session}}</night>，只有約 {{count}} 分鐘。",
    complete_other:
      "五顆到齊最好的機會是 <night>{{date}}{{session}}</night>，只有約 {{count}} 分鐘。",
    neverComplete: "到 2035 年底，在{{city}}等不到五顆同時升到 10 度以上的時候。",
    none: "到 2035 年底，在{{city}}沒有四顆以上肉眼行星同時升到 10 度以上的時候。它們有時會一起出現在更低的地方，但很容易被房子或山擋住。",
    explain:
      "「行星連珠」是指好幾顆行星同時出現在天空中，不是在太空中排成一直線；從地球看，<nasa>它們本來就會沿著一條線分布</nasa>。這裡只算五顆肉眼行星，天色夠暗、每一顆都在仰角 10 度以上，而且同時至少 5 分鐘。同一晚先後出現的不算；五顆到齊的時間更短，那一晚的清單會把不到 5 分鐘的行星列為看不到。新聞常把要用器材的天王星、海王星，或貼近地平線的也算進去，所以次數比較多。",
    sessions: { evening: "傍晚", morning: "清晨" },
    range: "{{start}}到 {{end}}",
    segment: "{{period}}：",
    best_one: "最久的是 {{date}} {{from}} 到 {{to}}，約 {{count}} 分鐘",
    best_other: "最久的是 {{date}} {{from}} 到 {{to}}，約 {{count}} 分鐘",
  },
  retrograde: {
    title: "水星逆行是什麼時候？",
    note: "日期是{{city}}當地日期。其他行星列出目前或下一次。",
    now: "水星正在逆行，到 {{end}}結束。",
    next: "下一次水星逆行是 {{start}}到 {{end}}。",
    explain:
      "水星並沒有真的倒退，<earthsky>逆行是從地球看出去的錯覺</earthsky>。水星繞太陽比地球快，每次從內側超過我們時，在星空中的位置會往反方向移動一陣子，一年會發生三、四次，是平常的現象。這段時間水星多半離太陽很近，不容易看到。火星、木星這些外側的行星則相反，是被地球超過時逆行，就像超車時覺得旁邊的車在後退。",
    range: "{{start}}到 {{end}}",
    ongoing: "{{start}}到 {{end}}（正在逆行）",
  },
  faq: {
    title: "常見問題",
    venusOrJupiter: {
      question: "怎麼分辨是金星還是木星？",
      answer:
        "先看時間：半夜還高掛在天上的，一定不是金星。金星的軌道在地球內側，<position>只在日出前或日落後看得到</position>，不會在深夜高掛，木星就可以。兩顆同時出現時，更亮的那顆是金星，<brightness>木星比它暗得多</brightness>。",
    },
    twinkle: {
      question: "行星為什麼看起來不太閃？",
      answer:
        "行星不太閃，是因為它離我們比恆星近得多，看起來是一個很小的圓面，而不是一個光點。大氣的擾動會讓光點忽明忽暗，但<disc>圓面上各處的光會互相抵消</disc>，亮度就穩定得多。這不是絕對的：行星靠近地平線時，光要穿過更多大氣，也可能會閃。",
    },
    uranusNeptune: {
      question: "天王星和海王星看得到嗎？",
      answer:
        "看得到，但需要器材。天王星約 5.7 等，只有在<uranus>沒有月光和光害、也知道確切位置</uranus>時，才勉強能用肉眼看到；海王星更暗，<neptune>肉眼看不到</neptune>。<telescope>NASA 建議用天文望遠鏡看天王星，並說海王星一定要用天文望遠鏡</telescope>。在沒有光害的地方，有經驗、知道往哪裡找的人用<binoculars>大多數雙筒望遠鏡</binoculars>也找得到這兩顆，不過看起來只像暗淡的星星，要對照星圖才認得出來。",
    },
  },
  sources: {
    title: "資料來源與限制",
    engine:
      "行星的位置、亮度與在天上的時段，由 <engine>Astronomy Engine</engine> 在開啟頁面時依城市計算；行星大事、逆行、連珠與一年內看得到的期間也用它事先算好；逆行是指從地心看，行星在黃道上由東往西移動的期間。",
    rules:
      "「在天上」是指仰角至少 10 度，而且天色夠暗：肉眼行星以太陽低於地平線 6 度為準，天王星和海王星以低於 18 度（天色全暗）為準。整晚在天上不到 5 分鐘的行星當作看不到。亮度是視星等，數字越小越亮。相合只列五顆肉眼行星之間小於 5 度的。",
    weather:
      "開頭的結論和每顆行星的雲量，依<met>挪威氣象局（MET Norway）</met>的雲量預報整理，以 <license>CC BY 4.0</license> 授權；判斷標準寫在<stargazing>觀星天氣</stargazing>頁。",
    surfaces:
      "立體畫面的行星表面取自 <textures>Solar System Scope</textures>（<license>CC BY 4.0</license>，依 NASA 的影像製作，本站縮小使用），火星取自<mars>美國地質調查局的維京號影像</mars>。",
    limits: "在天上的時段沒有算進雲量，預報也可能不準。這裡沒有考慮光害、霧霾、地形與大樓遮擋。",
  },
};
