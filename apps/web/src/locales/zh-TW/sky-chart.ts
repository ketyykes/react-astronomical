export default {
  meta: {
    title: "任何時刻的星空｜選日期和時間，看當時的星圖",
    description:
      "選城市、日期和時間，看那一刻抬頭有哪些行星、亮星和星座，月亮在不在天上。可以拖曳時間看星空怎麼轉動，1900 到 2100 年都查得到。",
  },
  name: "任何時刻的星空",
  title: {
    now: "{{city}}<wbr/>此刻的星空",
    at: "{{city}}<wbr/>{{date}}<wbr/> {{time}} <wbr/>的星空",
  },
  controls: {
    label: "選擇日期",
    date: "日期",
    previous: "前一天",
    next: "後一天",
    timeLabel: "選擇時刻",
    time: "時刻",
    submit: "查詢",
    now: "現在",
    slider: "拖曳時間",
    play: "播放",
    pause: "暫停",
    failed: "沒有下載到恆星資料，星圖還停在原本的時刻。請重新整理頁面。",
  },
  answer: {
    day: "太陽還在天上，看不到星星。",
    bright: "天色還太亮，看不到星星。",
    planets_one: "{{planets}}在天上，{{moon}}。",
    planets_other: "{{planets}}在天上，{{moon}}。",
    noPlanets: "天上沒有肉眼看得到的行星，{{moon}}。",
    // 行星都低於 10 度
    onlyLow: "沒有行星高到容易看見，{{moon}}。",
    moon: { up: "月亮照亮 {{percent}}%", down: "沒有月光" },
    light: {
      dusk: "天色夠暗了，看得到行星和最亮的星星。",
      // 天上沒有行星時
      duskStars: "天色夠暗了，看得到最亮的星星。",
      dark: "天黑了，看得到多數的星座。",
      night: "天色全黑，最適合看星星。",
    },
    // 天黑之後，月亮亮到會影響看星星
    moonlit: {
      dark: "天黑了，但月光會蓋過比較暗的星星。",
      night: "天色全黑，但月光會蓋過比較暗的星星。",
    },
    low_one: "{{planets}}貼近地平線，不容易看到。",
    low_other: "{{planets}}貼近地平線，不容易看到。",
    // 低空的行星比最亮的那顆還亮，接在 brightest 後面
    lowBright_one: "{{planets}}更亮，但貼近地平線，容易被擋住。",
    lowBright_other: "{{planets}}更亮，但貼近地平線，容易被擋住。",
    brightest: "最亮的星是{{name}}，在{{place}}，仰角 {{altitude}} 度。",
    // 白天與曙暮光時，這一天接下來夠暗的時刻
    later: "要到 {{time}} 天色才夠暗，可以把時間往後拉。",
    earlier: "這一晚已經過了，可以把時間往前拉。",
  },
  lookUp: {
    title: "站在這裡抬頭看",
    intro:
      "和上面的星圖是同一個時刻。星圖把整片天空攤平在一個圓裡，這裡是站在空曠的地方，往一個方向看到的樣子。",
    label: "抬頭看到的天空，可以拖曳或按方向鍵轉頭",
    facing: "往{{direction}}看",
    facingOverhead: "往頭頂看",
    sides: { e: "東", s: "南", w: "西", n: "北", overhead: "頭頂" },
    spin: "讓天空轉動",
    stop: "停在這一刻",
    slider: "這片天空的時刻",
    note: "太陽、月亮、行星和恆星的位置依城市與時刻計算。特效開啟時，天空的顏色依太陽的高度計算，也看得到銀河，亮度比肉眼看到的亮；特效關閉時，天色是示意，太陽也畫得比較大。月亮放大 {{scale}} 倍，地面是示意，也沒有畫雲和城市的光。",
    failed: "沒有下載到恆星資料，天空還停在原本的方向與時刻。再按一次會重新下載。",
  },
  brightest: {
    title: "最亮的是哪幾顆？",
    note: "行星與恆星都算，由亮到暗排列，仰角不到 10 度的不列。低空的星光穿過較厚的大氣，看起來比較暗，排名已經算進去；大氣的狀況每晚不同，亮度接近的兩顆可能對調。右邊的數字是沒有變暗之前的亮度（視星等），愈小愈亮。",
    // 方位與「頭頂附近」
    side: "{{direction}}方",
    overhead: "頭頂附近",
    position: "{{place}}，仰角 {{altitude}} 度",
    magnitude: "{{magnitude}} 等",
    moving:
      "這裡不含月亮。如果看到的亮點會移動，多半是飛機或人造衛星；很亮、穩定移動又不閃的，可能是<iss>國際太空站</iss>或<tiangong>天宮太空站</tiangong>。",
  },
  around: {
    title: "朝哪邊看",
    note: "數字是仰角，也就是離地平線多高；手臂伸直，一個拳頭大約 10 度。星座以圖上名稱的位置為準，和星座頁以中心計算的會差幾度。太低的不列，也沒有算進雲、光害和遮擋。",
    sides: {
      overhead: "頭頂附近",
      e: "東方",
      s: "南方",
      w: "西方",
      n: "北方",
    },
    item: "{{name}} {{altitude}}°",
    empty: "沒有特別明顯的目標",
    bright: "天色夠暗之後才列得出來。",
  },
  chart: {
    label: "{{city}} {{date}} {{time}} 的星圖",
    moment: "{{date}} {{time}} 的星空。",
  },
  faq: {
    title: "常見問題",
    daily: {
      question: "同一顆星為什麼每天早 4 分鐘升起？",
      answer:
        "因為地球一邊自轉，一邊繞著太陽走。地球轉一圈，同一顆星回到原來的位置，<sidereal>只要 23 小時 56 分 4 秒</sidereal>；太陽要回到原來的位置，則要 24 小時。所以每天同一個時間抬頭，星空都比前一天多轉了一點，一個月差 2 小時。現在半夜才升起的星座，兩三個月後晚上八九點就看得到。",
    },
    mirror: {
      question: "星圖的東西方向為什麼和地圖相反？",
      answer:
        "因為地圖是低頭看地面，星圖是抬頭看天空，左右剛好相反。使用時面向哪一方，就把那個方位轉到下面：面向南方時，南在下，左手邊是東，右手邊是西。",
    },
    fewer: {
      question: "為什麼實際看到的星星比圖上少？",
      answer:
        "圖上畫到 4.5 等星，要離市區遠、眼睛也適應黑暗，才看得到這麼多。<bortle>在市中心，很多星座都缺了好幾顆星，暗的星座整個看不到</bortle>；有月光或薄雲時更少。先找最亮的行星和亮星，再用它們認出星座。",
    },
  },
  sources: {
    title: "資料來源與限制",
    stars:
      "恆星與星座連線來自 <celestial>d3-celestial</celestial>，太陽、月亮與行星的位置由 <engine>Astronomy Engine</engine> 計算。拖曳時間時，由瀏覽器依地球自轉推算，和直接計算的結果相差不到 0.02 度。",
    brightness:
      "恆星的亮度來自 <hyg>HYG 4.1 星表</hyg>（<license>CC BY-SA 4.0</license>），行星的亮度由 Astronomy Engine 計算。低空變暗的程度用<extinction>海平面的平均值</extinction>：在頭頂的星約減弱 0.28 等，愈低減弱愈多。參宿四、心宿二這類會變光的恆星，用的是平均亮度。",
    limits:
      "沒有算進大氣折射、恆星本身的移動、地形和天氣。今晚雲多不多，可以看<stargazing>觀星天氣</stargazing>；每顆行星今晚幾點最好看，可以看<planets>行星</planets>。",
  },
};
