export default {
  meta: {
    title: "宇宙有多大？星球大小比較，從人一路放大到可觀測宇宙",
    description:
      "用同一個比例，比較 26 個東西的大小：人、台北 101、地球、木星、太陽、參宿四、銀河系，一直到直徑約 930 億光年的可觀測宇宙。再把地球縮成彈珠，看太陽有多大、要放多遠。",
  },
  name: "宇宙的大小",
  title: "宇宙有多大？",
  answer:
    "我們看得到的宇宙，直徑大約是 930 億光年。從一個人的身高開始，每次放大十倍，大約要放大 27 次。",
  intro: "圖上的東西都用同一個比例畫。往外縮放，看原本占滿畫面的東西變成一個點。",
  units: {
    // 數字與單位之間的空格由程式補上
    millimeters: "{{value}}公釐",
    centimeters: "{{value}}公分",
    meters: "{{value}}公尺",
    kilometers: "{{value}}公里",
    lightYears: "{{value}}光年",
    nanoseconds: "{{value}}奈秒",
    microseconds: "{{value}}微秒",
    milliseconds: "{{value}}毫秒",
    seconds: "{{value}}秒",
    minutes: "{{value}}分鐘",
    hours: "{{value}}小時",
    days: "{{value}}天",
    years: "{{value}}年",
  },
  explorer: {
    title: "大小比較圖",
    chart: "大小比較圖，目前是{{name}}",
    frame: "畫面寬 {{length}}",
    slider: "縮放",
    value: "{{name}}，{{size}}",
    smaller: "更小",
    larger: "更大",
    size: "大小",
    ratio: "和{{name}}比",
    ratioValue: "{{ratio}} 倍",
    noPrevious: "和前一個比",
    first: "從這裡開始",
    light: "光走同樣的距離要",
    hint: "拖曳滑桿，或點圖上的東西。電腦按住 Ctrl（Mac 是 ⌘）再滾動滾輪，手機用兩指，也能縮放。",
    noscript: "這是停在{{name}}的靜態圖。要連續縮放，請啟用 JavaScript；也可以點下面清單裡的名稱。",
  },
  images: {
    note: "大小與間隔都照比例。台灣與星雲是照片，大麥哲倫星系是近紅外線影像，武仙座 A 粉紅色的噴流來自電波影像；月球、地球、木星與太陽的表面也取自影像，銀河系是依觀測資料畫的想像圖。行星公轉的相對快慢是真的，但行星與軌道中央的太陽都放大了。其他天體、背景的星空、光暈、輪廓與自轉的快慢是示意。",
    credits:
      "影像來源：<taiwan>台灣</taiwan> NASA Blue Marble；<moon>月球</moon> NASA 科學視覺化工作室；<planets>地球、木星、太陽</planets> Solar System Scope；<orion>獵戶座大星雲</orion> ESO/G. Beccari；<tarantula>蜘蛛星雲</tarantula> ESO/R. Fosbury (ST-ECF)；<magellanic>大麥哲倫星系</magellanic> ESO/VMC Survey；<barnard>Barnard 68</barnard> ESO；<milkyWay>銀河系</milkyWay> NASA/JPL-Caltech/ESO/R. Hurt；<hercules>武仙座 A</hercules> NASA, ESA, S. Baum and C. O'Dea (RIT), R. Perley and W. Cotton (NRAO/AUI/NSF), and the Hubble Heritage Team (STScI/AURA)。Solar System Scope、ESO 與 ESA/Hubble 的影像採 <license>CC BY 4.0</license> 授權，經裁切、旋轉、縮小與調整亮度。",
  },
  list: {
    title: "由小到大",
    note: "點名稱，圖就會移到那裡。星雲和星系沒有明確的邊界，數字都是約略值；光走的時間沒有把宇宙膨脹算進去。",
    ratio: "{{name}}的 {{ratio}} 倍",
    light: "光走同樣的距離要 {{time}}",
    reference: "來源",
  },
  objects: {
    human: {
      name: "人",
      measure: "成年人的身高",
      comparison: "你在這裡。接下來每一站，少則兩倍，多則幾十倍。",
    },
    "blue-whale": {
      name: "藍鯨",
      measure: "長度，目前量過最長的紀錄",
      comparison: "目前活著的動物裡最重的。",
    },
    "taipei-101": {
      name: "台北 101",
      measure: "地面到塔尖的高度",
      comparison: "2004 年完工時是世界最高的大樓。",
    },
    everest: {
      name: "聖母峰",
      measure: "海拔高度",
      comparison: "如果地球是一顆彈珠，聖母峰只有 0.01 公釐高。",
    },
    "neutron-star": {
      name: "中子星",
      measure: "直徑",
      comparison: "只有一座城市大，質量卻比太陽還大。",
    },
    taiwan: {
      name: "台灣",
      measure: "本島南北的長度",
      comparison: "把台灣直立起來，頂端差不多就是國際太空站飛的高度。",
    },
    moon: {
      name: "月球",
      measure: "直徑",
      comparison: "看起來很近，其實地球和月球之間大約排得下 30 個地球。",
    },
    earth: {
      name: "地球",
      measure: "赤道的直徑",
      comparison: "光一秒可以繞地球七圈半。",
    },
    jupiter: {
      name: "木星",
      measure: "赤道的直徑",
      comparison: "其他七顆行星的體積加起來，也只有木星的三分之二左右。",
    },
    sun: {
      name: "太陽",
      measure: "直徑",
      comparison: "地球的 109 倍。把地球放在太陽中心，連月球的軌道都還在太陽裡面。",
    },
    arcturus: {
      name: "大角星",
      measure: "直徑",
      comparison: "春天晚上很亮的一顆橘色星星。放在太陽的位置，表面會到水星軌道的三分之一。",
    },
    betelgeuse: {
      name: "參宿四",
      measure: "直徑，估計值差異很大",
      comparison: "獵戶座左上角的紅色星星。放在太陽的位置，地球和火星都會被吞進去。",
    },
    "neptune-orbit": {
      name: "海王星軌道",
      measure: "軌道的直徑",
      comparison: "八顆行星都在這個圈裡。從太陽出發的光，要 4 小時才到得了海王星。",
    },
    "black-hole": {
      name: "Holmberg 15A 黑洞",
      measure: "事件視界的直徑",
      comparison: "已知質量最大的黑洞之一，相當於 400 億個太陽。",
    },
    "dark-cloud": {
      name: "暗星雲 Barnard 68",
      measure: "直徑",
      comparison: "看起來像星空破了一個洞，其實是一團氣體和塵埃，擋住了後面的星星。",
    },
    "oort-cloud": {
      name: "歐特雲",
      measure: "外緣的直徑，取 NASA 估計的上限",
      comparison: "推測圍繞太陽系的冰塊群，寬約 3.2 光年。航海家一號約 3 萬年後飛出去。",
    },
    "orion-nebula": {
      name: "獵戶座大星雲",
      measure: "直徑",
      comparison: "正在誕生恆星的地方。冬天用肉眼就看得到，在獵戶座腰帶的下方。",
    },
    "hercules-cluster": {
      name: "武仙座球狀星團",
      measure: "直徑",
      comparison: "幾十萬顆恆星擠成一球，用雙筒望遠鏡就看得到。",
    },
    "tarantula-nebula": {
      name: "蜘蛛星雲",
      measure: "直徑",
      comparison: "如果搬到獵戶座大星雲的位置，它的光會在夜裡照出影子。",
    },
    "large-magellanic-cloud": {
      name: "大麥哲倫星系",
      measure: "發光部分的直徑",
      comparison: "繞著銀河系的小星系，在南半球用肉眼看，寬度大約是月亮的 20 倍。",
    },
    "milky-way": {
      name: "銀河系",
      measure: "星系盤的直徑",
      comparison: "如果銀河系縮成台灣這麼長，海王星的軌道只有 4 公釐寬。",
    },
    "hercules-a": {
      name: "武仙座 A 噴流",
      measure: "兩端的距離",
      comparison: "武仙座 A 星系中心的黑洞噴出來的，肉眼看不見，要用電波望遠鏡才拍得到。",
    },
    "local-group": {
      name: "本星系群",
      measure: "直徑",
      comparison: "銀河系、仙女座星系，還有幾十個小星系都在裡面。",
    },
    "local-supercluster": {
      name: "本超星系團",
      measure: "直徑",
      comparison: "由很多星系群和星系團組成，我們靠近它的邊緣。",
    },
    "sloan-great-wall": {
      name: "史隆長城",
      measure: "長度",
      comparison: "星系排成的長牆。2003 年公布時，是當時看過最大的結構。",
    },
    "observable-universe": {
      name: "可觀測宇宙",
      measure: "直徑",
      comparison: "看得到的範圍到這裡為止。930 億年沒有把宇宙膨脹算進去，實際上光走不完。",
    },
  },
  shrunk: {
    title: "把地球縮小",
    note: "地球縮成手上的球，其他天體用同樣的比例縮小，會有多大、要放多遠？",
    label: "地球縮成",
    models: { marble: "彈珠", baseball: "棒球", basketball: "籃球" },
    basis: "地球是一顆直徑 {{size}}的{{model}}時：",
    neighbors: {
      moon: "月球",
      sun: "太陽",
      jupiter: "木星",
      neptune: "海王星",
      proxima: "比鄰星",
    },
    distance: { earth: "離地球 {{distance}}", sun: "離太陽 {{distance}}" },
    caption:
      "距離是平均值。比鄰星是離太陽最近的恆星，<proxima>大小和距離</proxima>取自維基百科，其他取自 <nasa>NASA</nasa>。球的大小：<marble>彈珠</marble>大小不一，這裡取 1.6 公分；<baseball>棒球</baseball>和<basketball>籃球</basketball>由比賽規定的圓周換算。",
  },
  faq: {
    title: "常見問題",
    size: {
      question: "宇宙才 138 億歲，可觀測宇宙為什麼比 138 億光年大？",
      answer:
        "因為光在路上的時候，宇宙一直在膨脹。<age>大約 138 億年前</age>出發的光，今天才到我們這裡，但它出發的地方已經被帶到更遠了，現在<radius>離我們大約 465 億光年</radius>。往每個方向都看這麼遠，直徑就是 930 億光年。",
    },
    edge: {
      question: "宇宙有沒有邊界？",
      answer:
        "目前沒有發現邊界，也<finite>不知道宇宙是有限還是無限</finite>。可觀測宇宙的邊緣不是一道牆，只是更遠的光還沒有傳到這裡。NASA 的科學家用<balloon>氣球的表面</balloon>比喻：氣球愈吹愈大，但表面上找不到邊。",
    },
    star: {
      question: "最大的恆星是哪一顆？",
      answer:
        "還沒有定論。常被提到的是史蒂文森 2 DFK 1，<stephenson>估計的直徑是太陽的 1,840 到 2,150 倍</stephenson>；大麥哲倫星系裡的 WOH G64，估計值也從<wohLow>大約 1,500 倍</wohLow>到<woh>大約 2,000 倍</woh>都有。這種恆星離我們很遠，外層又稀薄，大小很難量準。",
    },
    unit: {
      question: "光年是什麼？",
      answer:
        "光年是距離，不是時間：光走一年的距離，<nasa>大約是 9.46 兆公里</nasa>。光一秒走 30 萬公里，從太陽到地球只要 8 分多鐘，到離太陽最近的恆星卻要 4 年多。",
    },
  },
};
