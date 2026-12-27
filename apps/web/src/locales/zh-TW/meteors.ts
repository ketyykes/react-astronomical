import type { MeteorShowerId } from "@/lib/astronomy/meteor-showers";

export default {
  meta: {
    title: "流星雨時間表：下一場流星雨幾點看最好",
    description:
      "下一場流星雨的極大時刻、最佳觀賞時段、每小時大約看得到幾顆與月光影響。選擇台北、香港、東京、雪梨、倫敦等城市，查看接下來一年 13 場主要流星雨。",
  },
  title: "流星雨",
  names: {
    quadrantids: "象限儀座流星雨",
    lyrids: "天琴座流星雨",
    "eta-aquariids": "寶瓶座 η 流星雨",
    "southern-delta-aquariids": "寶瓶座 δ 南支流星雨",
    "alpha-capricornids": "摩羯座 α 流星雨",
    perseids: "英仙座流星雨",
    draconids: "天龍座流星雨",
    "southern-taurids": "金牛座南支流星雨",
    orionids: "獵戶座流星雨",
    "northern-taurids": "金牛座北支流星雨",
    leonids: "獅子座流星雨",
    geminids: "雙子座流星雨",
    ursids: "小熊座流星雨",
  } satisfies Record<MeteorShowerId, string>,
  window: {
    sameDay: "{{fromDate}} {{from}} 到 {{to}}",
    overnight: "{{fromDate}} {{from}} 到 {{toDate}} {{to}}",
  },
  moon: {
    none: "無月光影響",
    outsideWindow: "最佳時段不受月光影響",
    mild: "稍受月光影響",
    severe: "月光影響嚴重",
  },
  answer: {
    next: "下一場流星雨是<shower>{{name}}</shower>，極大時刻是 {{date}}約 {{hour}} 時（{{city}}時間）。",
    best: "{{city}}最佳觀賞時段是 {{window}}，理想暗空下每小時約 {{rate}} 顆，{{moon}}。",
    belowHorizon: "{{city}}看不到這一場：輻射點整夜在地平線下。",
    lowRate: "{{city}}預估每小時不到 1 顆，很難看到。",
    note: "極大時刻是預報值，可能有數小時誤差。顆數是沒有光害的理想暗空估計，市區看到的會少很多。",
  },
  list: {
    title: "接下來一年的流星雨",
    note: "日期是{{city}}當地的極大日期。時段與顆數是離極大最近那一夜的最佳值，以沒有光害的暗空估計。",
    rate: "每小時約 {{rate}} 顆",
    belowHorizon: "輻射點整夜在地平線下，看不到",
    lowRate: "預估每小時不到 1 顆",
    illumination: "月面照亮 {{percent}}%",
    source: "流星雨資料來源：",
  },
  faq: {
    title: "常見問題",
    time: {
      question: "流星雨要幾點看？",
      answer:
        "流星雨多半在後半夜到天亮前最好看，因為這段時間輻射點通常升得比較高，地球朝前進方向的一面也轉向你。每一場的輻射點升起時間不同，例如雙子座流星雨在前半夜就看得到，所以請以上面所選城市的最佳觀賞時段為準。",
    },
    telescope: {
      question: "看流星雨需要望遠鏡嗎？",
      answer:
        "看流星雨不需要望遠鏡，用肉眼看最好。流星可能出現在天空任何位置，望遠鏡的視野太小，反而容易錯過。找一個沒有路燈、視野開闊的地方躺下，讓眼睛適應黑暗 20 到 30 分鐘，期間不要看手機螢幕。",
    },
    zhr: {
      question: "ZHR 是什麼？",
      answer:
        "ZHR（天頂每小時流星數）是在理想條件下，輻射點位於頭頂、肉眼可見到 6.5 等星時，一個人一小時大約能看到的流星數。實際看到的通常少很多，因為輻射點很少剛好在頭頂，月光和暮光也會蓋掉較暗的流星。市區光害影響最大，可能只看得到理想值的十分之一左右。",
    },
  },
};
