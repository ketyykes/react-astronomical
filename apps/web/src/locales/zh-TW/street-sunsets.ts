import type { StreetId } from "@/lib/astronomy/street-sunsets";

export default {
  meta: {
    title: "懸日的日期、時間與地點：台北、桃園、台中、南投、嘉義、高雄",
    description:
      "下一次懸日是哪一天、在哪條街、幾點看。列出台灣 8 條街道一整年的懸日日期與時刻，也可以查其他年份。",
  },
  name: "懸日",
  title: "懸日：夕陽落在街道盡頭",
  // place 是縣市與行政區，section 是氣象署列出的路段
  streets: {
    nanping: { name: "南平路", place: "桃園市桃園區", section: "經國路以西" },
    jingguo: { name: "經國路", place: "台中市大甲區", section: "農安路以西" },
    qingnian: { name: "青年一、二路", place: "高雄市苓雅區", section: "民權一路以西" },
    "minzu-nantou": { name: "民族路", place: "南投縣南投市", section: "南陽路以西" },
    "minzu-chiayi": { name: "民族路", place: "嘉義市西區", section: "文化路以西" },
    gongyi: { name: "公益路", place: "台中市西區", section: "民權路以西" },
    zhongxiao: { name: "忠孝東西路", place: "台北市", section: "新生高架以西" },
    emei: { name: "峨眉街", place: "台北市", section: "西寧南路以西" },
  } satisfies Record<StreetId, { name: string; place: string; section: string }>,
  answer: {
    today: "今天傍晚看得到懸日，在{{places}}。",
    tomorrow: "明天傍晚看得到懸日，在{{places}}。",
    later: "下一次懸日是 {{date}}起的三天，在{{places}}。",
    place: "{{place}}的{{name}}",
    separator: "，以及",
    look: "站在{{section}}的路段，往{{direction}}方看。太陽到達街道中間的前後 {{minutes}} 分鐘都適合看。",
    weather: "有雲就看不到，出發前先看天氣。",
  },
  year: {
    title: "{{year}} 年的懸日",
    note: "太陽到達街道中間的時刻，都是台灣時間，前後 {{minutes}} 分鐘都適合看。括號裡是氣象署列出的路段。",
    navigation: "其他年份",
    previous: "{{year}} 年",
    next: "{{year}} 年",
    street: "{{place}}（{{section}}）",
  },
  figure: "同一條街道，夕陽一天比一天偏，只有幾天會剛好落在中間。",
  faq: {
    title: "常見問題",
    what: {
      question: "懸日是什麼？",
      answer:
        "夕陽落下的方向剛好和街道平行時，從街道看過去，太陽就懸在兩排建築物中間。最有名的是紐約的<nyc>曼哈頓懸日（Manhattanhenge）</nyc>，每年在 5 月底與 7 月中。",
    },
    twice: {
      question: "為什麼一年有兩次，每年日期又差不多？",
      answer:
        "夏至以前，日落的位置一天比一天偏北，夏至以後又一天比一天偏南，所以同一條街道會對準兩次。街道愈接近正西，兩次就愈接近春分與秋分，例如台中的公益路。日落的方向每年同一天幾乎相同，因此日期只會差一天左右。",
    },
    other: {
      question: "其他街道也看得到嗎？",
      answer:
        "在台灣，街道往西的方位在 245 到 295 度之間，盡頭又沒有東西擋住，一年就會有兩次。到<sun>日出日落</sun>可以查任何一天日落的方位；懸日時太陽還沒落到地平線，方位會比日落時小 1 到 3 度。",
    },
    safety: {
      question: "看懸日要注意什麼？",
      answer:
        "不要站在車道上，也不要盯著太陽看。<cwa>氣象署提醒</cwa>，懸日的陽光有時仍然很強，並要注意交通秩序與自身安全。<nasa>NASA 說明</nasa>，一般的太陽眼鏡不論多深，都不能用來直視太陽。",
    },
  },
  sources: {
    title: "資料來源與限制",
    method:
      "這裡的日期與時刻是用太陽的位置算出來的，不是氣象署的預報。街道的方位與看得到的最低高度，由氣象署 <y2025>2025</y2025>、<y2026>2026</y2026>、<y2027>2027</y2027> 年的懸日預報反推。",
    accuracy:
      "算出來的日期和這三年公布的 48 次懸日全部相同，時刻最多差 1 分鐘；其他年份的日期可能差 1 天。氣象署<annual>每年 10 月公布隔年的預報</annual>，有出入時以氣象署為準。",
    limits: "站的位置不同，時刻會差一點。雲、遠處的山與新蓋的建築物都可能擋住太陽，這裡沒有計算。",
  },
};
