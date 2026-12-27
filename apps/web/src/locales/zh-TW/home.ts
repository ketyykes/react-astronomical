export default {
  meta: {
    title: "觀天｜今晚的星空、行星與月相",
    description: "依你的城市即時計算今晚的星圖、日落與天黑時刻、月相，以及看得到哪些行星。",
  },
  title: {
    live: "{{city}}此刻的星空",
    tonight: "{{city}}今晚的星空",
  },
  cityPicker: {
    label: "觀測城市",
    submit: "更新",
  },
  summary: {
    darkNight: "{{date}}這一晚，{{city}} {{sunset}} 日落，{{duskEnd}} 天色全黑。",
    brightNight: "{{date}}這一晚，{{city}} {{sunset}} 日落，整夜都不會全黑。",
    moon: "月相是{{phase}}，月面有 {{percent}}% 被照亮。",
    planets: "今晚看得到{{planets}}。",
    noPlanets: "今晚沒有容易看到的行星。",
  },
  chart: {
    label: "{{city}} {{date}} {{time}} 的星圖",
    moment: "{{date}} {{time}} 的星空。",
    orientation: "北在上、東在左，像抬頭看天空。",
  },
  times: {
    title: "今晚時刻",
    note: "以{{city}}當地時間表示。太陽低於地平線 18 度時天色全黑，升回 18 度時曙光開始。",
    sunset: "日落",
    duskEnd: "天色全黑",
    dawnStart: "曙光開始",
    sunrise: "日出",
    moonrise: "月出",
    moonset: "月落",
    none: "今晚沒有",
  },
  planets: {
    title: "今晚看得到的行星",
    note: "最佳時刻是天黑期間升得最高的時候。亮度是視星等，數字越小越亮。",
    name: "行星",
    bestTime: "最佳時刻",
    direction: "方位",
    altitude: "仰角",
    magnitude: "亮度",
    empty: "今晚天黑期間，沒有行星升到仰角 10 度以上。",
  },
};
