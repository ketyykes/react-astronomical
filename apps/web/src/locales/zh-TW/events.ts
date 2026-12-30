// 天象時間表的事件名稱與說明，行事曆與首頁共用；流星雨與日月食的名稱在 meteors.ts 與 eclipses.ts
export default {
  fullMoon: "滿月",
  marsOpposition: "火星衝",
  opposition: "{{planet}}衝",
  conjunction: "{{first}}與{{second}}靠得很近",
  moonApproach: "月亮靠近{{planet}}",
  upcoming: {
    title: "接下來的天象",
    note: "以{{city}}當地時間表示，只列出看得到的日食、月食、行星相合，以及月亮靠近行星。流星顆數以沒有光害的暗空估計，市區會少很多。",
    today: "今天",
    tonight: "今晚",
    tomorrow: "明天",
    // 接在天數後面
    days: "天後",
    meteorShower: "{{name}}",
    superMoon: "滿月（超級月亮）",
    details: {
      meteorShower: "{{begin}} 到 {{end}} 最佳，暗空每小時約 {{rate}} 顆",
      solar: "{{time}} 遮得最多，太陽有 {{percent}}% 被遮住",
      solarTotal: "{{time}} 太陽會完全被遮住",
      lunar: "{{time}} 遮得最多，月面有 {{percent}}% 進入地球本影",
      lunarTotal: "{{time}} 月面完全在地球本影裡",
      fullMoon: "{{time}} 最圓，整夜可見",
      fullMoonDaytime: "{{time}} 最圓，當天晚上整夜可見",
      marsOpposition: "{{begin}} 到 {{end}} 看得到，亮度 {{magnitude}} 等，是約兩年一次最亮的時候",
      opposition: "{{begin}} 到 {{end}} 看得到，亮度 {{magnitude}} 等，是約一年一次最亮的時候",
      moonApproach: "{{time}} 最靠近，相距 {{separation}} 度",
      moonHidesPlanet: "會被月亮遮住一段時間，{{time}} 在月亮後面",
      conjunctionMorning: "清晨 {{time}} 往{{direction}}方看，最近時相距約 {{separation}} 度",
      conjunctionEvening: "傍晚 {{time}} 往{{direction}}方看，最近時相距約 {{separation}} 度",
    },
    wholeYear: "看 {{year}} 年整年天象",
    subscribe: "訂閱行事曆",
    download: "下載 .ics",
    subscribeNote:
      "加到手機行事曆，之後的天象會自動更新。沒辦法訂閱時可以下載檔案，但內容不會更新。",
  },
  calendar: {
    name: "觀天：{{city}}天象",
    meteorShower: "{{name}}：最佳觀賞時段",
    eclipse: "{{kind}}（遮蔽 {{percent}}%）",
    description: {
      meteorShower: "理想暗空下每小時約 {{rate}} 顆，{{moon}}。市區看得到的會少很多。",
      solar:
        "{{time}}（{{city}}時間）遮得最多。觀看日食要用符合 ISO 12312-2 標準的日食眼鏡，一般太陽眼鏡不行。",
      lunar: "食甚在 {{time}}（{{city}}時間）。月食可以直接用肉眼看。",
      lunarHidden:
        "食甚時月亮在地平線下，{{time}}（{{city}}時間）是看得到時最接近食甚的時刻。月食可以直接用肉眼看。",
      fullMoon: "最圓的時刻是 {{date}} {{time}}（{{city}}時間），這一晚整夜可見。",
      marsOpposition:
        "火星衝的時刻是 {{date}} {{time}}（{{city}}時間），這時地球剛好在太陽和火星之間。這一晚 {{begin}} 到 {{end}} 看得到火星，也是約兩年一次最亮的時候。",
      opposition:
        "{{planet}}衝的時刻是 {{date}} {{time}}（{{city}}時間），這時地球剛好在太陽和{{planet}}之間。這一晚 {{begin}} 到 {{end}} 看得到{{planet}}，也是約一年一次最亮的時候。",
      moonApproach:
        "{{date}} {{time}}（{{city}}時間）最靠近。先找到月亮，{{planet}}在它的{{side}}約 {{separation}} 度；滿月的寬度約 0.5 度。",
      moonHidesPlanet:
        "{{planet}}會被月亮遮住一段時間，{{date}} {{time}}（{{city}}時間）在月亮後面。",
      conjunctionMorning:
        "清晨 {{viewTime}}（{{city}}時間）往{{direction}}方看，仰角約 {{altitude}} 度。兩顆行星最接近的時刻是 {{date}} {{time}}，相距約 {{separation}} 度；滿月的寬度約 0.5 度。",
      conjunctionEvening:
        "傍晚 {{viewTime}}（{{city}}時間）往{{direction}}方看，仰角約 {{altitude}} 度。兩顆行星最接近的時刻是 {{date}} {{time}}，相距約 {{separation}} 度；滿月的寬度約 0.5 度。",
    },
  },
};
