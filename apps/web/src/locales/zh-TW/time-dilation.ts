export default {
  meta: {
    title: "時間膨脹計算機｜接近光速或靠近黑洞，時間差多少",
    description:
      "調整速度或與黑洞的距離，看你和地球的時間差多少：以光速的 90% 飛往比鄰星，地球過了 4.7 年，你只過了 2.1 年。附衛星導航時鐘每天修正約 38 微秒的真實案例。",
  },
  name: "時間膨脹",
  title: "時間會變慢",
  intro:
    "這叫做時間膨脹：飛得愈快，或是離<hole>黑洞</hole>這麼強的重力愈近，你的時間就過得愈慢。換個條件，看看會差多少。",
  units: {
    years_one: "{{value}} 年",
    years_other: "{{value}} 年",
    // value 已含「萬」或「億」
    yearsLarge: "{{value}}年",
    days_one: "{{value}} 天",
    days_other: "{{value}} 天",
    hours_one: "{{value}} 小時",
    hours_other: "{{value}} 小時",
    minutes: "{{value}} 分",
    seconds: "{{value}} 秒",
    lightYears: "{{value}} 光年",
    lightYearsLarge: "{{value}}光年",
    speed: "光速的 {{speed}}",
    radius: "{{radius}} 倍史瓦西半徑",
    factor: "{{factor}} 倍",
  },
  answer: {
    speed: "以光速的 {{speed}} {{destination}}，地球上過了 {{reference}}，你只過了 {{traveler}}。",
    slow: "以光速的 {{speed}} {{destination}}，地球和你都過了大約 {{reference}}，還看不出差別。",
    still: "停在原地，永遠到不了目的地，你和地球的時間也過得一樣快。",
    gravity: "在離黑洞中心 {{radius}} 倍史瓦西半徑的地方待 1 小時，遠方已經過了 {{reference}}。",
  },
  destinations: {
    "proxima-centauri": { name: "比鄰星", route: "飛往比鄰星" },
    "trappist-1": { name: "TRAPPIST-1", route: "飛往 TRAPPIST-1" },
    "galactic-center": { name: "銀河系中心", route: "飛往銀河系中心" },
    andromeda: { name: "仙女座星系", route: "飛往仙女座星系" },
  },
  calculator: {
    title: "你的時間會差多少？",
    mode: "情境",
    modes: { speed: "高速飛行", gravity: "靠近黑洞" },
    destination: "目的地",
    you: "你",
    reference: { speed: "地球", gravity: "遠方" },
    never: "永遠到不了",
    factor: "時間相差",
    replay: "再走一次",
    clocks: {
      speed: "地球的時鐘走完一圈時，你的時鐘走到這裡。",
      gravity: "遠方的時鐘走完一圈時，你的時鐘走到這裡。",
    },
    slider: { speed: "速度", gravity: "與黑洞中心的距離" },
    ticks: { speed: "常用速度", gravity: "常用距離（史瓦西半徑）" },
    note: {
      speed: "年數是單程，假設全程等速，不計加速與減速。用同樣的速度飛回來，兩邊的時間都變成兩倍。",
      gravity:
        "這裡算的是不自轉的黑洞，你停在原地不動，沒有繞行也沒有落下。視界就在 1 倍史瓦西半徑，裡面什麼都停不住，沒有靜止的觀察者，所以最近只能到 1.0001 倍。",
    },
    interstellar:
      "電影《星際效應》的米勒星球上，<hour>1 小時等於地球的 7 年</hour>，相差大約 6 萬倍。停在不自轉的黑洞旁邊，得靠到 1.0000000003 倍史瓦西半徑才有這種差距；電影裡的黑洞<spin>自轉得非常快</spin>，情況和這裡算的不同。",
  },
  blackHole: {
    label: "依比例畫出的黑洞：你在離中心 {{radius}} 倍史瓦西半徑的地方",
    horizon: "視界",
    horizonNote: "1 倍，連光都逃不出來",
    photonSphere: "光子球",
    photonSphereNote: "1.5 倍，光可以繞圈",
    stableOrbit: "最內穩定圓軌道",
    stableOrbitNote: "3 倍，再近就繞不穩",
    you: "你",
    youNote: "{{radius}} 倍",
    scale: "史瓦西半徑就是視界的半徑，黑洞質量愈大就愈大；質量和太陽一樣的黑洞，大約是 3 公里。",
  },
  window: {
    title: "接近光速時，窗外看到什麼？",
    answer:
      "星星會擠到正前方，那一片天空變得又藍又亮，旁邊和後方幾乎全黑。速度到光速的 90% 時，原本在前半邊天空的星，看起來都在離正前方 26 度以內；到 99%，只剩 8 度。",
    still: "以光速的 90% 飛往比鄰星，往前看到的星空。",
    label: "從船上看到的星空，可以用方向鍵轉頭",
    speeds: "速度",
    rest: "停著",
    ahead: "往前看",
    behind: "往後看",
    // 分成三句，預留最長的高度
    flying: "以光速的 {{speed}} {{destination}}。",
    resting: "停在原地，還沒出發。",
    cone: "原本在前半邊天空的星，都在離正前方 {{angle}}以內；正前方的光，頻率變成 {{shift}} 倍。",
    back: "後方的星變得又紅又暗，幾乎看不見；正後方的光，頻率只剩 {{shift}} 倍。",
    backSlow: "後方的星稍微偏紅、變暗；正後方的光，頻率只剩 {{shift}} 倍。",
    restingCone: "星星的位置和在地球上看到的一樣。",
    degrees: "{{angle}} 度",
    underOne: "1 度",
    hint: "按住拖曳可以轉頭。",
    note: "恆星和銀河的位置取自實際的星表，再依狹義相對論計算：<aberration>光行差</aberration>讓星星往前方集中，<doppler>都卜勒效應</doppler>讓前方的光變藍、後方的光變紅。這裡都從地球附近看，也沒有畫出變亮之後才看得見的暗星；銀河比肉眼看到的亮。速度到 99.9999% 時，連宇宙微波背景都會變成看得見的光，這也沒有畫出來。",
  },
  accelerated: {
    title: "一直加速，人一輩子到得了多遠？",
    answer:
      "照公式算，一輩子夠飛到仙女座星系，甚至更遠。假設太空船前半段一直加速、後半段一直減速，力道都和地球的重力一樣，船上的人感覺就像站在地面上。愈接近光速，船上的時間過得愈慢，所以仙女座星系比銀河系中心遠 90 多倍，船上只多花大約 9 年。這裡算的是單程，並停在目的地。",
    traveler: "船上 {{years}}",
    earth: "地球 {{years}}",
    limit:
      "這只是<rocket>照相對論公式算出來的結果</rocket>，現實做不到。就算引擎的效率是 100%，每送 1 公斤到 3 萬光年外並停下來，也要大約 95 萬噸燃料。",
  },
  satellites: {
    title: "衛星導航每天都在修正時間",
    answer:
      "GPS 衛星上的時鐘，每天會比地面的時鐘快約 38 微秒，設計時就得先修正。這是兩種時間膨脹加起來的結果：",
    gravity: "離地約 2 萬公里，重力較弱（廣義相對論）",
    speed: "時速約 1 萬 4 千公里（狹義相對論）",
    total: "每天合計",
    microseconds: "{{value}} 微秒",
    drift: "38 微秒聽起來很短，但不修正的話，定位誤差<gps>每天會增加約 10 公里</gps>。",
    flight:
      "搭飛機也量得到。1971 年，物理學家帶著原子鐘搭客機繞地球一圈，和留在地面的時鐘比，<flight>往東飛的慢了 59 奈秒，往西飛的快了 273 奈秒</flight>，和相對論的預測相符。",
  },
  faq: {
    title: "常見問題",
    real: {
      question: "時間膨脹是真的嗎？",
      answer:
        "時間膨脹是真的，而且早就量到了。就算只把一個原子鐘抬高 33 公分，也量得出它<nist>走得比較快</nist>；只是在日常生活裡，差距小到感覺不出來。",
    },
    feeling: {
      question: "旅行者會覺得時間變慢嗎？",
      answer:
        "旅行者不會覺得時間變慢。太空船上的手錶、心跳和思考全都照同樣的步調走，一切如常，要回到地球和別人比對時鐘，才會發現自己過的時間比較少。在他看來，提早抵達是因為路程變短了：以光速的 90% 飛往比鄰星，4.25 光年只剩大約 1.9 光年。",
    },
    limit: {
      question: "為什麼不能超過光速？",
      answer:
        "有質量的東西不能超過光速，因為愈接近光速，再加速要用的能量就愈多，真的要達到光速，得有<nasa>無限大的能量</nasa>。所以滑桿停在 99.9999%：再快也只能更接近，永遠到不了 100%。",
    },
  },
  method: {
    title: "怎麼算的",
    speed: "高速飛行用狹義相對論：時間相差的倍數 = 1 ÷ √(1 − v²/c²)，v 是速度，c 是光速。",
    gravity:
      "靠近黑洞用廣義相對論的史瓦西解：時間相差的倍數 = 1 ÷ √(1 − 1/r)，r 是與黑洞中心的距離，以史瓦西半徑為單位。",
    distances:
      "距離分別取：比鄰星 <proxima>4.25 光年</proxima>、TRAPPIST-1 <trappist>約 40 光年</trappist>（以 40.5 計算）、銀河系中心<center>約 2 萬 6700 光年</center>、仙女座星系<andromeda>約 250 萬光年</andromeda>。",
  },
};
