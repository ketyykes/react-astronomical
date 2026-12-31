import planetNames from "./planet-names";

export default {
  meta: {
    title: "太陽系俯瞰圖：行星現在在哪裡、離地球多遠",
    description:
      "從上方看八大行星此刻在太陽系的位置，離地球最近與最遠的是哪一顆、相距多少公里、光要走多久。可以播放或選 1900 到 2100 年的任何一天。",
  },
  name: "太陽系俯瞰圖",
  title: "從上方看太陽系",
  names: { ...planetNames, earth: "地球" },
  units: {
    distance: "{{hundredMillionKm}} 億公里",
    // 中文一律用億公里，兩者相同
    distanceLarge: "{{hundredMillionKm}} 億公里",
    minutes: "{{minutes}} 分 {{seconds}} 秒",
    hours: "{{hours}} 小時 {{minutes}} 分",
  },
  answer:
    "{{date}}，離地球最近的行星是{{nearest}}，約 {{nearestDistance}}；最遠的是{{farthest}}，約 {{farthestDistance}}。",
  map: {
    label: "太陽系俯瞰圖，{{date}}八大行星繞太陽的位置。與地球的距離列在下方的表格。",
    directions: "從太陽看出去的方向：{{planets}}。",
    direction: "{{planet}}在{{constellation}}",
    caption:
      "中央是太陽；從北方往下看，行星逆時針繞行。太陽與行星的大小不按比例。從地球畫出的線，連到離它最近的行星。",
    ring: "外圈是黃道上的<constellations>星座</constellations>：從太陽往地球的方向看出去，就是這時候半夜的星空。",
    scale: "距離比例",
    scales: { compressed: "壓縮距離", true: "真實距離" },
    notes: {
      compressed: "圖上的距離不按比例，外側的行星往內拉近了，順序與從太陽看過去的方向不變。",
      true: "軌道照真實距離畫，內側四顆行星全擠在中央。太陽系大多是空的：照這個比例，連太陽都不到一個像素寬。",
    },
  },
  orrery: {
    label: "立體太陽系，可以用方向鍵環繞",
    focus: "靠近看",
    all: "全景",
    fromEarth: "離地球 {{distance}}，光要走 {{time}}",
    fromSun: "離太陽 {{distance}}，陽光要走 {{time}}",
    hint: "這裡是從斜上方看，軌道看起來才是扁的。拖曳畫面或按方向鍵可以環繞，點行星可以靠近看；靠近看是模擬的視角，不是從地球看到的樣子。行星的位置、傾斜與受光的一面依日期計算；大小放大過，自轉的速度、軌道的顏色與太陽的光暈是示意。",
  },
  controls: {
    label: "選擇日期",
    slider: "日期",
    play: "播放",
    pause: "暫停",
    previous: "前一天",
    next: "後一天",
    today: "今天",
    date: "跳到日期（1900 到 2100 年）",
    submit: "前往",
  },
  table: {
    title: "行星離地球多遠？",
    note: "以圖上那一天的世界時正午計算。光行時間是光從行星走到地球要花的時間，你看到的是它那麼久以前的樣子。",
    planet: "行星",
    earthDistance: "離地球",
    lightTime: "光行時間",
    sunDistance: "離太陽",
    unit: "（億公里）",
    distanceValue: "{{hundredMillionKm}}",
  },
  asteroids: "看接下來會接近地球的小行星",
  exoplanets: "看所有已知的系外行星",
  faq: {
    title: "常見問題",
    align: {
      question: "行星會排成一直線嗎？",
      answer:
        "不會，至少 1900 到 2100 年之間一次也沒有。依本站計算，這段期間最集中的是 <closest>1982 年 3 月 10 日</closest>，從太陽看過去，八顆行星仍散在約 96 度的範圍裡。新聞說的「行星連珠」，通常是指好幾顆行星同時出現在天上。行星的軌道幾乎在同一個平面，所以從地球看，<line>它們本來就會沿著一條線分布</line>。",
    },
    nearest: {
      question: "哪顆行星離地球最近？",
      answer:
        "每天不一定，但平均來說是水星。金星可以靠得最近，<venus>最近時約 3,800 萬公里</venus>，可是繞到太陽另一側時，又比水星遠得多。<average>長期平均下來，水星才是離地球最近的行星</average>。本站逐日計算 1900 到 2100 年，最近的是水星的日子約占 46%，金星約 36%，火星約 17%。",
    },
    hidden: {
      question: "為什麼有些行星這陣子看不到？",
      answer:
        "多半是因為從地球看過去，它離太陽太近，被日光蓋過。在圖上從地球往那顆行星畫一條線，如果差不多正對著太陽，這陣子就看不到它。火星<mars>大約每兩年</mars>會繞到太陽的另一側一次；水星離太陽最近，<mercury>每次只有幾天到幾週看得到</mercury>。海王星則是太暗，<neptune>一定要用望遠鏡</neptune>。今晚看得到哪幾顆，可以查<planets>今晚的行星</planets>。",
    },
  },
  sources: {
    title: "資料來源與限制",
    positions:
      "行星的位置用 <jpl>NASA 噴射推進實驗室（JPL）公布的近似軌道根數</jpl>計算，1900 到 2100 年間，方向誤差不到 0.5 度，距離誤差不到 1%。",
    surfaces:
      "行星與太陽的表面影像取自 <textures>Solar System Scope</textures>（<license>CC BY 4.0</license>，依 NASA 的影像製作，本站縮小使用），火星取自<mars>美國地質調查局的維京號影像</mars>。海王星依<neptune>重新處理航海家 2 號影像的研究</neptune>調淡，它其實和天王星差不多藍。行星傾斜的方向取自<poles>國際天文學聯合會的報告</poles>，背景的銀河取自 <milkyWay>NASA 的恆星地圖</milkyWay>。",
    distances:
      "距離是同一時刻兩顆行星之間的直線距離，沒有計入光在路上的時間。需要更精確的位置，例如用望遠鏡找行星時，請改用星曆。",
  },
};
