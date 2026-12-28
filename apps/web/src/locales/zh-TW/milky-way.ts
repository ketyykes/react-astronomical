import type { HiddenReason } from "@/lib/astronomy/milky-way";

export default {
  meta: {
    title: "銀河幾月看得到？今晚看得到銀河嗎：時段、方向與月光",
    description:
      "台北、高雄、香港、東京、雪梨等城市今晚看不看得到銀河、幾點往哪個方向找，以及未來 12 個月每一晚的時段、月光影響和每個月最好的幾晚。台灣大約 2 月初到 11 月初看得到。",
  },
  name: "銀河",
  title: "{{city}}什麼時候<wbr/>看得到銀河？",
  // {{window}} 用的時段，各自含日期或接在日期後面
  windows: {
    sameDay: "{{date}} {{start}} 到 {{end}}",
    overnight: "{{date}} {{start}} 到隔天 {{end}}",
    early: "{{date}}凌晨 {{start}} 到 {{end}}",
    separator: "，以及 ",
  },
  nightWindows: {
    sameDay: "{{start}} 到 {{end}}",
    overnight: "{{start}} 到隔天 {{end}}",
    early: "隔天凌晨 {{start}} 到 {{end}}",
  },
  duration: {
    minutes: "{{minutes}} 分鐘",
    hours: "{{hours}} 小時",
    both: "{{hours}} 小時 {{minutes}} 分",
  },
  answer: {
    visible:
      "今晚看得到。銀河最亮的部分（銀河中心）在 {{window}} 看得到，{{time}} 最高，在{{direction}}方{{height}}。",
    over: "今晚可以看銀河最亮的部分（銀河中心）的時段已經過了：{{window}}。",
    hidden: "今晚在{{city}}看不到銀河最亮的部分（銀河中心）：{{reason}}。",
    low: "{{city}}緯度太高，銀河最亮的部分（銀河中心）整年都很低，最高只到 {{altitude}} 度，不到本站 10 度的標準，很難看到。要到北緯 51 度以南，它才會超過 10 度。",
    lowOther: "銀河較暗的其他部分還是看得到，例如夏秋晚上高掛天空的<cyg>天鵝座</cyg>一帶。",
    next: "下一次是 {{window}}，最高時在{{direction}}方{{height}}。",
    none: "接下來 12 個月都沒有適合的夜晚。",
    dark: "不論哪一晚，都要到沒有光害的地方，市區看不到。",
  },
  heights: { low: "低空，約 {{altitude}} 度", high: "約 {{altitude}} 度高" },
  // 接在冒號後面，也單獨列在清單裡
  reasons: {
    low: "這裡緯度太高，銀河中心升不到 10 度",
    twilight: "整晚都不會全黑",
    sun: "銀河中心和太陽的方向太接近，天全黑時不夠高",
    moon: "月光太亮，蓋過了銀河",
  } satisfies Record<HiddenReason, string>,
  chart: {
    title: "未來 12 個月，每晚幾點看得到",
    label:
      "未來 12 個月每一晚的圖，{{from}}到 {{to}}：哪些時刻天全黑、銀河中心夠高、有沒有月光。每個月最好的日期列在圖的下方。",
    slider: "選擇日期",
    visible: "看得到",
    moonlit: "月光太亮",
    dark: "全黑，但銀河中心太低",
    day: "白天",
    caption:
      "每一條是一晚，從傍晚到隔天早上。標著「看得到」的顏色，就是可以看銀河的時間；中間斷開的地方是月光太亮。兩條細線之間，銀河中心在 10 度以上。",
    captionLow:
      "每一條是一晚，從傍晚到隔天早上。銀河中心整年都不到 10 度，所以沒有標出看得到的時間。",
    shades: "底色由淺到深是白天、天還沒全黑、天全黑。",
    hint: "點圖上任何一晚看詳細時刻，或用方向鍵移動。",
    rules:
      "看得到的標準：天全黑（太陽在地平線下 18 度以下）、銀河中心在 10 度以上、月亮已經落下或亮面不到 15%，而且至少連續 30 分鐘。沒有考慮天氣、光害與地形。",
  },
  controls: {
    label: "選擇哪一晚",
    previous: "前一天",
    next: "後一天",
    tonight: "今晚",
    date: "跳到哪一晚（以開始的日期為準）",
    submit: "前往",
  },
  detail: {
    title: "{{date}}這一晚",
    window: "看得到的時段",
    windowValue: "{{window}}（{{duration}}）",
    hidden: "看不到：{{reason}}。",
    best: "位置最高",
    bestValue: "{{time}}，{{direction}}方 {{altitude}} 度",
    bestNone: "天全黑時都不到 10 度",
    bestTwilight: "沒有全黑的時段",
    moon: "月亮",
    moonValue: "{{phase}}，亮 {{percent}}%",
    moonNotes: {
      none: "看得到的時段沒有月光。",
      thin: "月亮很細，不影響。",
      sets: "月亮 {{time}} 落下後才夠暗。",
      rises: "月亮 {{time}} 升起後會蓋過銀河。",
      bright: "銀河中心夠高的時候，幾乎都有月光。",
    },
  },
  months: {
    title: "每個月最好的幾晚",
    note: "每個月可以看最久的三晚，時段以其中最久的一晚為準，都是{{city}}當地時間。日期是那一晚開始的那天。",
    range: "{{from}}到 {{to}}",
    separator: "、",
    duration: "最久 {{duration}}",
    none: "沒有：{{reason}}。",
    meteors: "看接下來的流星雨",
  },
  guide: {
    title: "怎麼看銀河",
    dark: {
      title: "找夠暗的地方",
      text: "銀河很暗，路燈和市區的光都會蓋過它。<atlas>全世界有三分之一的人，在住的地方看不到銀河</atlas>。離開城市，找四周沒有燈、南方沒有山擋住的地方。",
      southText:
        "銀河很暗，路燈和市區的光都會蓋過它。<atlas>全世界有三分之一的人，在住的地方看不到銀河</atlas>。離開城市，找四周沒有燈、天空開闊的地方。",
    },
    eyes: {
      title: "讓眼睛適應 20 分鐘",
      text: "眼睛<eyes>要 20 到 30 分鐘才能完全適應黑暗</eyes>，看手機的亮光會拖慢適應。需要光的時候用紅光，本站的夜視模式也只有紅色。",
    },
    where: {
      title: "找天蠍座和人馬座",
      text: "銀河最亮的部分<where>就在天蠍座和人馬座一帶</where>。先找到<sco>天蠍座</sco>彎彎的尾巴，它左邊、<sgr>人馬座</sgr>的茶壺附近，就是銀河中心的方向。",
      southText:
        "銀河最亮的部分<where>就在天蠍座和人馬座一帶</where>。先找到<sco>天蠍座</sco>彎彎的尾巴，它和<sgr>人馬座</sgr>的茶壺之間，就是銀河中心的方向。",
    },
    look: {
      title: "看起來是灰白色",
      text: "肉眼看到的是一條灰白、有明有暗的光帶，不是照片裡的顏色。光線很暗時，<rods>眼睛裡負責看的細胞分不出顏色</rods>；相機可以曝光很久，顏色才會出來。",
    },
    south: {
      title: "南半球看得更高",
      text: "銀河中心在天球赤道以南 29 度，<center>對北半球大多數地方都偏低</center>。依本站計算，它在台北最高約 36 度，在雪梨約 85 度，幾乎就在頭頂。",
    },
  },
  faq: {
    title: "常見問題",
    taiwan: {
      question: "台灣幾月看得到銀河？",
      answer:
        "銀河最亮的部分大約從 2 月初到 11 月初看得到。2 月要等到清晨 4 點左右，4 月大約從半夜開始；6 月中最久，可以看 7 個多小時；9 月以後天一黑就要看，半夜前就落下了。避開滿月前後，再挑沒有雲的晚上。這是依本站對台北和高雄的計算。",
    },
    eye: {
      question: "肉眼看得到銀河嗎？",
      answer:
        "看得到，不需要望遠鏡，但天空要夠暗，眼睛也要<eyes>先適應 20 到 30 分鐘</eyes>。看起來是一條灰白色的光帶，不像照片那樣鮮豔。",
    },
    city: {
      question: "在市區看得到銀河嗎？",
      answer:
        "看不到。市區的光會把天空照亮，蓋過銀河。<atlas>全世界有三分之一的人，在住的地方看不到銀河</atlas>。亮的月亮也有同樣的影響，所以本站只算沒有月光的時段。",
    },
    winter: {
      question: "為什麼北半球冬天看不到銀河？",
      answer:
        "北半球冬天看不到的是銀河最亮的部分。每年 12 月 18 日前後，太陽和銀河中心幾乎在同一個方向，它們一起升起、一起落下，天黑時銀河中心也在地平線下。冬天晚上看到的是<winter>銀河比較外側、比較暗的部分</winter>，例如<ori>獵戶座</ori>旁邊那一段。",
    },
  },
  sources: {
    title: "計算方式與限制",
    method:
      "銀河中心以人馬座 A* 的位置代表。太陽和月亮的位置以簡化的公式計算，時刻和天文函式庫 <engine>Astronomy Engine</engine> 比對，相差不到 1 分鐘。",
    limits: "月亮的亮面以每晚半夜為準。山、建築物、雲和光害都沒有算進去，出門前請再看天氣預報。",
  },
};
