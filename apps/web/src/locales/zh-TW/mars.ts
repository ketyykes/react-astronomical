import sky from "./sky";

const { aqr, ari, cap, cnc, gem, leo, lib, oph, psc, sco, sgr, tau, vir } = sky.constellations;

export default {
  meta: {
    title: "火星現在多遠？下一次火星衝與出發窗口",
    description:
      "火星此刻離地球多遠、你的城市今晚幾點看得到，接下來五次火星衝的日期與亮度，下一次適合出發去火星的時間，以及飛行時間、輻射與返程等上火星的難題。",
  },
  name: "火星",
  title: "去火星",
  // 只列火星會經過的星座
  constellations: {
    aqr,
    ari,
    cap,
    cnc,
    gem,
    leo,
    lib,
    oph,
    psc,
    sco,
    sgr,
    tau,
    vir,
    cet: "鯨魚座",
  },
  units: {
    distance: "{{hundredMillionKm}} 億公里",
    lightTime: "{{minutes}} 分 {{seconds}} 秒",
    arcsec: "{{arcsec}} 角秒",
  },
  answer: {
    now: "此刻火星距離地球約 {{distance}}，無線電訊號單程要 {{lightTime}}。",
    opposition:
      "下一次火星衝是 {{date}}（世界時），這時地球剛好在太陽和火星之間，前後幾天火星離地球最近、也最亮，距離約 {{distance}}。",
  },
  photo: {
    alt: "整顆火星：橘紅色的地面、北極的白色極冠，中間偏下一道長長的水手號峽谷",
    caption:
      "由維京號拍的照片拼成，顏色對比經過加強。這是水手號峽谷那一面，白色是北極的極冠。影像：<usgs>USGS</usgs>",
  },
  // 從地球看過去的那一面，地名是最靠近正中央的
  disc: {
    facing: "此刻轉向地球的是{{region}}附近，從地球看過去有 {{percent}}% 照得到陽光。",
    regions: {
      syrtis: "大瑟提斯高原",
      arabia: "阿拉伯高地",
      chryse: "克里斯平原",
      valles: "水手號峽谷",
      tharsis: "塔爾西斯的三座大火山",
      olympus: "奧林帕斯山",
      amazonis: "亞馬遜平原",
      elysium: "埃律西翁平原",
      gale: "蓋爾坑",
      isidis: "伊希斯平原",
      tyrrhena: "第勒納高地",
      hellas: "希臘盆地",
      noachis: "諾亞高地",
      sirenum: "塞壬高地",
      cimmeria: "辛梅里亞高地",
      utopia: "烏托邦平原",
    },
  },
  live: {
    label: "立體火星，可以用方向鍵轉動",
    labelNear: "立體火星，可以用方向鍵繞著這個地方看",
    return: "回到整顆火星",
    caption:
      "一開始是此刻轉向地球的那一面，北方朝上，陽光依太陽的位置，起伏的明暗放大 3 倍。拖曳可以轉動，點地名可以飛過去。大氣的光是示意。",
    captionNear:
      "地形依測量到的高度畫出，高度放大 3 倍，陽光改成斜照，起伏才看得清楚。拖曳可以繞著看。大氣的光是示意。",
  },
  places: {
    label: "火星上的五個地方",
    olympus: {
      name: "奧林帕斯山",
      fact: "太陽系最高的火山，山頂比火星的平均高度高 21 公里，寬約 600 公里。",
    },
    valles: {
      name: "水手號峽谷",
      fact: "太陽系最大的峽谷，長約 3,900 公里。",
    },
    gale: {
      name: "蓋爾坑",
      fact: "直徑約 154 公里的撞擊坑，中央是夏普山。好奇號 2012 年降落在這裡。",
    },
    hellas: {
      name: "希臘盆地",
      fact: "寬約 2,300 公里的撞擊盆地。火星最低的地方在這裡，比平均高度低 8 公里。",
    },
    northCap: {
      name: "北極冠",
      fact: "寬約 1,000 公里，主要是水結成的冰，冬天還會再蓋上一層乾冰。",
    },
  },
  scale: {
    label:
      "依比例畫出的距離：此刻火星離地球 {{distance}}，{{date}}火星衝時約 {{distanceAtOpposition}}，刻度到 4 億公里",
    signal: "訊號單程 {{lightTime}}",
    earth: "地球",
    mars: "火星此刻",
    opposition: "{{date}}火星衝，約 {{distanceAtOpposition}}",
    tick: "{{hundredMillionKm}} 億",
  },
  now: {
    title: "什麼時候看火星？",
    viewing: {
      rising:
        "現在適合看火星。它比絕大多數恆星都亮，而且會愈來愈亮，直到 <date>{{date}}</date>的火星衝前後。",
      peak: "現在正是看火星的時候。火星衝剛過不久，它又亮又容易找，接下來幾週都很好看。",
      fading:
        "現在還適合看火星，但要把握時間。火星衝已經過了，它仍比絕大多數恆星都亮，之後會愈來愈暗。",
      fair: "現在看得到火星，但不是最好的時候。它只像一顆普通的亮星，等到 <date>{{date}}</date>的火星衝前後會亮得多。",
      brief:
        "現在不是看火星的好時候。它離太陽很近，只有天剛黑或天亮前的一小段時間看得到，而且很低；下一次最適合看的時候是 <date>{{date}}</date>的火星衝前後。",
      low: "現在在{{city}}看不到火星，它天黑以後整晚都太低；下一次最適合看的時候是 <date>{{date}}</date>的火星衝前後。",
      hidden:
        "現在不適合看火星。它在天空中離太陽太近，會被曙光或暮光蓋過；下一次最適合看的時候是 <date>{{date}}</date>的火星衝前後。",
    },
    magnitude: "亮度（星等）",
    magnitudeNote: "數字愈小愈亮，夜空最亮的恆星天狼星約 −1.4",
    diameter: "視直徑",
    diameterNote: "約是滿月的 1/{{ratio}}",
    constellation: "所在星座",
    // {{window}} 是含日期的時段，用 sky 的 windows
    tonight: {
      visible: "{{city}}今晚看得到火星的時段是 {{window}}，{{time}} 最高，{{position}}。",
      over: "{{city}}今晚看得到火星的時段是 {{window}}，已經過了；明晚在差不多的時間再看。",
    },
    // {{window}} 是不含日期的時段，用 sky 的 nightWindows
    opposition: {
      visible:
        "火星衝的那一晚是 {{date}}晚上。在{{city}}，{{window}} 看得到，{{time}} 最高，{{position}}。",
      hidden: "火星衝的那一晚是 {{date}}晚上，但它在{{city}}整晚都太低，看不到。",
    },
    brighterThanSirius: "那時它比全天最亮的恆星天狼星還亮。",
    fainterThanSirius: "那時它只比全天最亮的恆星天狼星暗一點。",
    anyNight: "前後一個月都很好看，不必非挑那一晚。",
    direction: "在{{direction}}方，仰角約 {{altitude}} 度",
    overhead: "幾乎在頭頂",
    links: "其他日期幾點看得到，可以查<planets>行星</planets>。這裡沒有算進雲量。",
  },
  orbit: {
    title: "看地球怎麼追上火星",
    note: "地球繞太陽跑得比火星快，大約每 26 個月從內側追上一次。那時兩顆行星靠得最近；分在太陽兩側時，離得最遠。日期以世界時計算。",
    legend: "從太陽系北方往下看，行星逆時針繞行。軌道與距離依比例畫，太陽與行星放大。",
    label: "從太陽系北方往下看的軌道圖：{{date}}，地球與火星相距 {{distance}}",
    sun: "太陽",
    arrival: "抵達",
    distance: "距離",
    signal: "訊號單程",
    sameDay: "就是這天",
    slider: "日期",
    value: "{{date}}，距離 {{distance}}",
    play: "播放",
    pause: "暫停",
    shortcuts: { today: "今天", opposition: "下一次火星衝", window: "下一個發射窗口" },
    transfer:
      "虛線是霍曼轉移的理想路線：從地球軌道出發，繞太陽半圈，約 {{days}} 天後碰到火星軌道，火星也剛好在這時走到終點。",
  },
  oppositions: {
    title: "接下來五次火星衝",
    note: "火星衝大約每 26 個月一次，這時火星在大多數地方幾乎整晚都看得到。日期以世界時計算，圓點依看起來的大小比例畫出。",
    why: "每次衝的距離不同，是因為火星軌道比地球橢圓得多：衝發生時火星愈靠近太陽，離地球也愈近。這五次裡，{{month}}那次特別近，約 {{distance}}。",
    date: "日期",
    distance: "距離（億公里）",
    distanceValue: "{{hundredMillionKm}}",
    magnitude: "亮度（星等）",
    diameter: "視直徑（角秒）",
  },
  windows: {
    title: "下一次適合出發去火星是什麼時候？",
    note: "地球繞太陽一圈約 365 天，火星約 687 天。要省燃料，得等兩顆行星排到適合的相對位置，這樣的機會大約每 26 個月一次，叫做發射窗口。",
    next: "下一次適合從地球出發去火星，大約在 {{departure}}，飛行約 {{days}} 天，{{arrival}}抵達。",
    recent: "上一次大約在 {{departure}}，才剛過不久。",
    estimate:
      "這些年月是霍曼轉移的理想估計，實際任務通常差幾週，有些年份會差到兩三個月，因為這裡沒有計入兩顆行星軌道面的傾斜。霍曼轉移是最省燃料的飛法之一：從地球軌道出發，繞太陽半圈，剛好碰到火星軌道。",
    table: "接下來四個發射窗口",
    departure: "出發",
    arrival: "抵達",
    flight: "飛行時間",
    flightDays: "{{days}} 天",
  },
  calculator: {
    title: "你在火星上",
    privacy: "體重和生日只在你的瀏覽器裡計算，不會送出。",
    noscript: "計算機需要啟用 JavaScript 才能使用。",
    weightLabel: "地球上的體重（公斤）",
    weightError: "請輸入大於 0、不超過 {{max}} 的公斤數",
    weight: "火星上的體重計讀數",
    weightValue: "{{kg}} 公斤",
    birthdayLabel: "生日",
    birthdayError: "請輸入 1900 年以後、不晚於今天的日期",
    age: "火星年齡",
    ageValue: "{{years}} 個火星年",
    nextBirthday: "下一個火星生日：{{date}}",
    massNote:
      "體重計量的是重量。火星的重力大約只有地球的 38%，所以讀數變小，但你身體的質量一點都沒有減少。",
    jump: "在地球跳 {{earth}} 公分，在火星約能跳 {{mars}} 公分，約是地球的 2.6 倍。",
    // 播報時串接各段結果與錯誤訊息，因此錯誤訊息結尾不加句號
    separator: "；",
  },
  clock: {
    title: "火星時間",
    note: "一個火星日大約是 24 小時 40 分，比地球日長約 40 分鐘。",
    label: "協調火星時（MTC）",
    spoken: "載入頁面時，協調火星時是 {{time}}。",
    explain:
      "MTC 相當於火星的「世界時」，以火星本初子午線的時間為準。它把一個火星日分成 24 個火星小時，所以每一秒都比地球的一秒稍長。",
  },
  faq: {
    title: "常見問題",
    moonSize: {
      question: "火星會看起來像月亮一樣大嗎？",
      answer:
        "不會，哪一年都不會。火星最靠近地球時，看起來的直徑也不到滿月的 1/70，肉眼看只是一個很亮的紅點。這個說法從 2003 年開始流傳，<hoax>原本說的是用望遠鏡放大之後的火星，和肉眼看到的月亮一樣大</hoax>。",
    },
    telescope: {
      question: "看火星需要望遠鏡嗎？",
      answer:
        "不需要。火星衝前後，肉眼就看得到，像一顆偏紅、很亮的星。想看到表面的明暗，就要用望遠鏡，而且最好選衝的前後幾週，因為<nasa>那時火星離地球最近，看起來最大也最亮</nasa>。",
    },
    visited: {
      question: "人類去過火星嗎？",
      answer:
        "人類還沒有去過火星，到目前為止登陸火星的<robots>都是機器</robots>。2026 年 4 月阿提米絲二號載人飛掠月球，<record>離地球約 40.7 萬公里</record>，還不到火星最近時距離的 1%。",
    },
    duration: {
      question: "去火星要多久？",
      answer:
        "去火星單程大約要 7 到 9 個月。<perseverance>毅力號</perseverance>在 2020 年 7 月 30 日發射，2021 年 2 月 18 日登陸，花了將近 7 個月；最省燃料的路線則要大約 8 到 9 個月。想飛得更快也可以，<faster>但比較沒效率</faster>，要多帶燃料，成本也更高。",
    },
    radiation: {
      question: "去火星會受到多少輻射？",
      answer:
        "去火星一趟，估計會受到約 1 西弗的輻射。這是<rad>用好奇號的量測推算</rad>的結果，假設去程 180 天、在火星待 500 天、回程 180 天，三段各約占三分之一。1 西弗大約會讓罹患致命癌症的風險<risk>增加 5%</risk>。實際數字會隨太陽活動和太空船的防護而不同。",
    },
    return: {
      question: "到了火星能馬上回來嗎？",
      answer:
        "到了火星通常不能馬上回來，要等兩顆行星再次排到適合的位置。<wait>回程的窗口</wait>大約在抵達一年後才會打開，加上來回的飛行時間，整趟任務<total>大約要三年</total>。",
    },
  },
  sources: {
    title: "資料來源",
    positions:
      "火星的距離、亮度、視直徑、火星衝的日期與軌道圖，由 <engine>Astronomy Engine</engine> 在開啟頁面時計算。",
    surface:
      "火星的影像是<viking>用維京號的照片拼成的地圖</viking>，高度是<mola>雷射高度計的測量</mola>，地名與大小依 <names>USGS 的行星地名表</names>。峽谷的長度依 <valles>NASA</valles>，希臘盆地的寬度依<hellas>歐洲太空總署</hellas>，極冠的寬度依<cap>亞利桑那州立大學</cap>。",
    windows:
      "發射窗口由行星位置與霍曼轉移公式計算；約 26 個月一次的說法，可對照 <nasa>NASA 的火星任務說明</nasa>；2026 到 2045 年更精確的出發日期，可對照 <handbook>NASA 的地球到火星任務設計手冊</handbook>。",
  },
};
