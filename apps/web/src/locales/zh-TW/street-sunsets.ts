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
    placeAt: "{{place}}的{{name}}（{{time}} 前後）",
    separator: "，以及",
    look: "站在{{section}}的路段，往{{direction}}方看。",
    tips: "列出的是太陽到達街道中間的時刻，前後 {{minutes}} 分鐘都適合看。有雲就看不到，出發前先看天氣。",
  },
  year: {
    title: "{{year}} 年的懸日",
    note: "太陽到達街道中間的時刻，都是台灣時間，前後 {{minutes}} 分鐘都適合看。括號裡是氣象署列出的路段。",
    navigation: "其他年份",
    previous: "{{year}} 年",
    next: "{{year}} 年",
    street: "{{place}}（{{section}}）",
  },
  view: {
    title: "站在街上看",
    lead: "同一條街道，夕陽一天比一天偏，只有幾天會剛好落在中間。",
    time: "{{date}} {{time}}",
    states: {
      middle: "太陽在街道中間，離地平線 {{altitude}} 度。",
      left: "太陽在街道中間的左邊 {{offset}} 度，離地平線 {{altitude}} 度。",
      right: "太陽在街道中間的右邊 {{offset}} 度，離地平線 {{altitude}} 度。",
      set: "太陽已經落到地平線下。",
    },
    play: "播放",
    pause: "暫停",
    slider: "傍晚的時刻",
    days: { before: "10 天前", after: "10 天後" },
    street: "街道",
    option: "{{name}}（{{place}}）",
    still: "圖是 2027 年 5 月 1 日 18:07 的台北忠孝東西路，太陽剛好在街道中間。",
    compare: "10 天前與 10 天後是和三天裡的第二天比，開頭是太陽降到同樣高度的時候。",
    note: "太陽的位置、大小與時刻依街道的座標和方位計算，像從天橋上用望遠鏡頭往夕陽拍，並假設街道盡頭沒有山與高樓。建築物、車流、路燈與雲都是示意，不是那條街真正的樣子。天空的顏色依<atmosphere>大氣散射的方法</atmosphere>計算，明暗與光暈調整過。畫面裡的太陽可以盯著看，真的太陽不可以。",
  },
  faq: {
    title: "常見問題",
    what: {
      question: "懸日是什麼？",
      answer:
        "夕陽落下的方向剛好和街道平行時，從街道看過去，太陽就懸在兩排建築物中間。最有名的是紐約的<nyc>曼哈頓懸日（Manhattanhenge）</nyc>，每年在 5 月底與 7 月中。這裡和氣象署一樣，每次列出最適合的三天；前後幾天太陽也會經過街道中間，只是太高或太低。",
    },
    twice: {
      question: "為什麼一年有兩次，每年日期又差不多？",
      answer:
        "夏至以前，日落的位置一天比一天偏北，夏至以後又一天比一天偏南，所以同一條街道會對準兩次。街道愈接近正西，兩次就愈接近春分與秋分，例如台中的公益路。日落的方向每年同一天幾乎相同，因此日期只會差一天左右。",
    },
    other: {
      question: "其他街道也看得到嗎？",
      answer:
        "依本站計算，在台灣，街道往西的方位在 245 到 295 度之間，盡頭又沒有東西擋住，一年就會有兩次。到<sun>日出日落</sun>可以查任何一天日落的方位；懸日時太陽還沒落到地平線，方位會比日落時小 1 到 3 度。",
    },
    safety: {
      question: "看懸日要注意什麼？",
      answer:
        "不要站在車道上，也不要直視太陽。<cwa>氣象署提醒</cwa>，懸日的陽光有時仍然很強，要注意交通秩序與自身安全。氣象署建議久看時戴深色太陽眼鏡，但 <nasa>NASA 說明</nasa>一般的太陽眼鏡不論多深，都不能用來直視太陽，所以戴了也不要盯著看。",
    },
  },
  sources: {
    title: "資料來源與限制",
    method:
      "這裡的日期與時刻是用太陽的位置算出來的，不是氣象署的預報。街道的方位由氣象署 <y2025>2025</y2025>、<y2026>2026</y2026>、<y2027>2027</y2027> 年的懸日預報反推。氣象署沒有公布怎麼選出每次的三天，這裡依公布過的日期推估。",
    accuracy:
      "2025 到 2027 年的 48 次懸日，日期和氣象署公布的全部相同，時刻最多差 1 分鐘。再往前核對 <y2021>2021</y2021> 與 <y2024>2024</y2024> 年的 32 次，有 24 次相同，其餘差 1 天，所以其他年份的日期也可能差 1 天。氣象署<annual>每年 10 月公布隔年的預報</annual>，有出入時以氣象署為準。",
    limits: "站的位置不同，時刻會差一點。雲、遠處的山與新蓋的建築物都可能擋住太陽，這裡沒有計算。",
  },
};
