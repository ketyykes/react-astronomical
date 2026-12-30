export default {
  meta: {
    title: "今晚適合觀星嗎？台灣各地的觀星天氣與雲量預報",
    description:
      "依雲量預報判斷今晚和接下來兩晚適不適合觀星：哪一段時間雲最少、幾點天黑、月亮會不會太亮，並列出逐時雲量。可選台北、台中、高雄、花蓮、香港、東京等城市。",
  },
  name: "觀星天氣",
  title: "{{city}}今晚<wbr/>適合觀星嗎？",
  // {{window}} 是含日期的時段，用 sky 的 windows
  answer: {
    over: "今晚天黑的時段已經過了，先看下一晚。",
    tonight: "今晚",
    next: "下一晚",
    good: "{{city}}{{when}}適合觀星：{{window}} 雲最少，平均雲量 {{cloud}}%。",
    mixed: "{{city}}{{when}}觀星要看運氣：{{window}} 雲最少，平均雲量 {{cloud}}%。",
    poor: "{{city}}{{when}}不適合觀星：{{window}} 天黑，預報雲量都在 {{cloud}}% 以上。",
    overcast: "{{city}}{{when}}不適合觀星：{{window}} 天黑，預報整段時間都是陰天，雲量 100%。",
    tooLate: "離天亮不到 2 小時，所以不列為適合。",
    unknown:
      "現在沒有{{city}}{{when}}的雲量預報，沒辦法判斷適不適合觀星。過幾分鐘再回來看，或先查當地的天氣預報。天黑時段和月亮由本站計算，下面照常列出。",
    moonlit:
      "這段時間月亮在天上，亮面 {{percent}}%，月光會蓋過銀河和較暗的星，月亮和行星還是好看。",
    moonlitPart:
      "月亮有一部分時間在天上，亮面 {{percent}}%，那時月光會蓋過銀河和較暗的星，月亮和行星還是好看。",
    moonDim: "這段時間月亮在天上，但亮面只有 {{percent}}%，影響不大。",
    moonDown: "這段時間月亮不在天上，沒有月光干擾。",
    bright: "這一晚天色不會全暗，這裡看的是太陽最低的時段。",
    limits: "這是雲量預報，沒有算進光害、霧霾和空氣透明度。市區就算沒有雲，也只看得到較亮的星。",
    updated: "預報更新時間是 {{date}} {{time}}（{{city}}時間）。",
  },
  nights: {
    title: "今晚和接下來兩晚",
    note: "長條愈高，雲愈多，上面的數字是雲量（%）。底色較深的是天黑的時段，框起來的是雲最少的時段。時刻是{{city}}當地時間。",
    noteWithoutForecast: "底色較深的是天黑的時段。時刻是{{city}}當地時間。",
    tonight: "今晚",
    ratings: {
      good: "適合",
      mixed: "看運氣",
      poor: "不適合",
      unknown: "還不能判斷",
      over: "已經過了",
    },
    dark: "天黑",
    notDark: "不會全暗，太陽最低是 {{window}}",
    best: "雲最少",
    bestValue: "{{window}}，平均 {{cloud}}%",
    cloud: "雲量",
    // 不適合的夜晚沒有建議時段
    cloudAbove: "都在 {{cloud}}% 以上",
    cloudFull: "都是 100%",
    moon: "月亮",
    moonAll: "亮面 {{percent}}%，天黑後都在天上",
    moonPart: "亮面 {{percent}}%，部分時間在天上",
    moonNone: "天黑後不在天上",
    partial: "預報只到 {{time}}。",
    tooShort: "預報還沒涵蓋一半的天黑時段。",
  },
  chart: {
    label: "{{date}}日落到日出的逐時雲量長條圖，標出天黑的時段、雲最少的時段，以及月亮在天上的時間",
    best: "雲最少 {{start}}–{{end}}",
    noForecast: "還沒有雲量預報",
    past: "已過",
  },
  hours: {
    summary: "逐時數字",
    label: "{{date}}的逐時雲量",
    time: "時刻",
    cloud: "雲量",
    sky: "天色",
    moon: "月亮",
    noData: "沒有資料",
    dark: "天黑",
    twilight: "還有餘光",
    dawn: "天快亮了",
    moonUp: "在天上",
    moonDown: "不在天上",
  },
  rules: {
    title: "怎麼判斷",
    good: "天黑後至少連續 2 小時，雲量都低於 30%。",
    mixed: "不到「適合」的標準，但雲量至少連續 30 分鐘低於 70%，或是剩下的時間都低於 70%。",
    poor: "天黑後，雲量一直在 70% 以上；不到 30 分鐘的放晴不算。",
    cloud:
      "雲量是天空被雲遮住的比例：0% 是沒有雲，100% 是整片天都是雲。天黑以太陽低於地平線 12 度為準，已經過去的時段不算。雲最少的時段不含雲量 70% 以上的時間。",
    moon: "月光不影響等級，另外說明。月亮亮面超過一半又在天上時，銀河和較暗的星會看不清楚。",
    links:
      "任何一天幾點天黑，可以查<sun>日出日落</sun>。想知道今晚可以看什麼，看<tonight>今晚的星空</tonight>、<milkyWay>銀河什麼時候看得到</milkyWay>和<meteors>接下來的流星雨</meteors>。",
  },
  faq: {
    title: "常見問題",
    cloud: {
      question: "雲量多少適合觀星？",
      answer:
        "雲量低於 30% 就值得出門，本站也用這個標準。美國國家氣象局把<nws>雲遮住八分之一到八分之三的天空稱為「大致晴朗」</nws>，也就是大約 13% 到 38%。到了 70% 以上，只剩雲縫看得到星星。",
    },
    moon: {
      question: "滿月的晚上適合觀星嗎？",
      answer:
        "適合看月亮和行星，不適合看銀河和暗星。<nps>明亮的月光會讓看得到的星星變少</nps>。不過要看月球上的坑洞和山，<nasa>滿月以外的月相更清楚</nasa>，因為陰影比較明顯。哪一天滿月可以查<phases>月相月曆</phases>。",
    },
    light: {
      question: "光害影響有多大？",
      answer:
        "影響很大。在市中心，就算沒有雲，<bortle>能觀察的也只剩月亮、行星、較亮的衛星和少數很亮的星團</bortle>。<atlas>全世界三分之一的人在住的地方看不到銀河</atlas>。這一頁只看雲量，想看暗星，還要找離市區遠一點的地方。",
    },
  },
  sources: {
    title: "資料來源與限制",
    weather:
      "雲量預報來自<met>挪威氣象局（MET Norway）</met>，以 <license>CC BY 4.0</license> 授權。本站只取出雲量、取整數，再依各城市的天黑時段整理並判斷；等級是本站的判斷，不代表 MET Norway 的意見。",
    interval: "北歐以外的地區，來源每 6 小時更新一次預報，本站至少隔 3 小時才會重新取得。",
    computed: "天黑的時段和月亮由 <engine>Astronomy Engine</engine> 計算。",
    limits:
      "預報可能不準，愈後面的晚上愈不準，出門前請再看一次。這裡沒有考慮光害、霧霾、空氣透明度、地形與大樓遮擋。",
  },
};
