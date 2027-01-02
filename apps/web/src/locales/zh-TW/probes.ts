import sky from "./sky";

const { aql, oph, sgr, tau } = sky.constellations;

export default {
  meta: {
    title: "深空探測器現在的位置｜航海家一號離地球多遠",
    description:
      "航海家一號、航海家二號、先鋒十號、先鋒十一號與新視野號現在離地球和太陽多遠、訊號要走多久、飛得多快，以及往哪個方向飛。",
  },
  name: "深空探測器",
  title: "深空探測器現在的位置",
  probes: {
    "voyager-1": "航海家一號",
    "voyager-2": "航海家二號",
    "pioneer-10": "先鋒十號",
    "pioneer-11": "先鋒十一號",
    "new-horizons": "新視野號",
  },
  // 只列五艘探測器會經過的星座
  constellations: { aql, oph, sgr, tau, pav: "孔雀座", sct: "盾牌座" },
  units: {
    distance: "{{hundredMillionKm}} 億公里",
    au: "{{au}} 天文單位",
    lightTime: "{{hours}} 小時 {{minutes}} 分",
    minutes: "{{minutes}} 分",
    speed: "每秒 {{speed}} 公里",
  },
  answer: {
    farthest:
      "離地球最遠的人造物體是航海家一號，此刻距離地球約 {{distance}}（{{au}}），無線電訊號單程要 {{lightTime}}。",
    beyondLightDay:
      "光走一天的距離叫做一光日，約 259 億公里。<nasa>2026 年 11 月 18 日</nasa>，航海家一號成為第一個離地球這麼遠的人造物體，此刻它在一光日之外。",
    landings:
      "降落在月球和火星上的太空船，列在<moon>月球登陸地點</moon>和<mars>火星登陸地點</mars>；其他任務的重要時刻，可以看<history>太空史上的今天</history>。",
  },
  odometer: {
    title: "航海家一號離太陽多遠",
    spoken: "約 {{distance}}",
    rate: "公里，而且每秒再增加 {{rate}} 公里",
  },
  flight: {
    title: "航海家一號飛了這麼遠",
    answer:
      "航海家一號在 1977 年出發，先後靠木星和土星的重力加速，再離開行星所在的平面。現在回頭看，太陽只是一個很亮的點，所有行星都在它附近。",
    still:
      "圖是 1990 年 2 月 14 日，從航海家一號旁邊回頭看太陽。這一天它拍下了「淡藍小點」，照片裡的地球只是一個小光點。",
    note: "探測器的路線取自 <horizons>JPL 的軌道資料</horizons>，行星的位置也依當時計算，距離照比例。行星與探測器都畫成光點，不是實際的大小；飛掠木星和土星時，行星的方向只是大略。藍色的泡泡是日球層頂的大略位置，實際不是正圓；看起來在泡泡裡的探測器，有的其實在泡泡的前方或後方。播放時離太陽愈遠愈快。航海家一號的外型是簡化的模型，背光的一面和銀河調亮了，太陽的光芒是鏡頭效果。",
  },
  map: {
    title: "五艘探測器往哪裡飛",
    note: "這是從黃道面（地球軌道所在的平面）北方往下看的方向圖，太陽在中央，右邊是春分點方向，角度（黃經）往逆時針增加。探測器有的往黃道面上方飛，有的往下方飛，圖上只畫出方向，與中心的距離是實際距離，沒有因為傾斜而縮短。AU 是天文單位，等於地球到太陽的平均距離，約 1.5 億公里。",
    label: "以太陽為中心的方向圖，標出五艘探測器的方向與距離，數值列在下方表格",
    legend: "空心是已經失聯的探測器。日球層頂的位置只是約略值。",
    sun: "太陽",
    equinox: "春分點方向",
    neptune: "海王星軌道",
    heliopause: "日球層頂",
    aboutAu: "約 {{au}} AU",
    table: "五艘探測器與太陽的距離和方向",
    probe: "探測器",
    sunDistance: "離太陽（AU）",
    longitude: "黃經",
    latitude: "與黃道面的夾角",
    north: "上方 {{degrees}}°",
    south: "下方 {{degrees}}°",
  },
  list: {
    title: "與地球的距離、速度與方向",
    note: "與地球的距離每秒更新。地球繞太陽轉的速度比探測器快，一年中有幾個月會追上去，這段期間距離反而縮短。",
    earthDistance: "與地球的距離",
    receding: "{{au}}，每秒增加 {{rate}} 公里",
    approaching: "{{au}}，每秒縮短 {{rate}} 公里",
    kilometers: "公里",
    lightTime: "訊號單程",
    speed: "相對太陽的速度",
    constellation: "從地球看的方向",
    launch: "發射日期（世界時）",
    years: "已飛行 {{years}} 年",
    silent: "已失聯",
    current: "任務現況請看 <nasa>NASA 的說明</nasa>（英文）。",
    lastContact: {
      "pioneer-10": "2003 年 1 月 23 日傳來<nasa>最後一次訊號</nasa>。",
      "pioneer-11":
        "1995 年 9 月 30 日<nasa>最後一次聯絡</nasa>，同年 11 月 24 日收到最後的工程資料。",
    },
  },
  message: {
    title: "現在說聲嗨，什麼時候會收到回覆？",
    note: "以此刻的距離計算，並假設探測器一收到就回覆。真的要傳到那裡，得用 NASA 深空網路的大型天線。",
    send: "現在",
    sendDetail: "從地球對航海家一號說聲嗨。",
    arrive: "{{lightTime}}後",
    arriveDetail: "訊號以光速抵達航海家一號。這段時間，它又離太陽遠了 {{tenThousandKm}} 萬公里。",
    reply: "{{lightTime}}後",
    replyDetail: "最快在這時收到回覆。",
  },
  faq: {
    title: "常見問題",
    leaving: {
      question: "航海家一號離開太陽系了嗎？",
      answer:
        "航海家一號還沒有離開太陽系，但已經進入星際空間。它在 2012 年 8 月 25 日越過日球層頂，也就是太陽風影響範圍的邊界，成為第一個進入星際空間的人造物體。不過受太陽重力牽引的範圍還要大得多，外圍還有歐特雲：依 <nasa>NASA 的估計</nasa>，航海家一號大約要 300 年才會到歐特雲的內緣，完全飛出去可能要 3 萬年。",
    },
    contact: {
      question: "怎麼跟這麼遠的探測器通訊？",
      answer:
        "跟這麼遠的探測器通訊，靠的是 NASA 的<nasa>深空網路</nasa>：美國加州、西班牙和澳洲各有一座測控站，經度大約相隔 120 度，因此不管地球轉到哪一面，大多數探測器都有一座測控站對著。每座測控站都有一具口徑 70 公尺的天線，專門接收極微弱的訊號。",
    },
    destination: {
      question: "航海家一號會飛到哪裡？",
      answer:
        "航海家一號正往蛇夫座的方向飛，大約 3 萬 8 千年後，會從一顆叫 AC+79 3888 的恆星附近經過。依 <nasa>NASA 的說明</nasa>，最接近的時間是西元 40272 年，但兩者仍然相距約 1.7 光年。",
    },
  },
  sources: {
    title: "資料來源",
    data: "探測器的位置與速度來自 <nasa>NASA JPL Horizons</nasa>。頁面上的數值由 2027 年初與 2032 年初兩個時刻的資料內插計算，範圍以外的時間以等速直線推算。",
    updating: "跳動的數字是以開啟頁面時的距離，加上當時的變化速度推算，不是即時接收的訊號。",
  },
};
