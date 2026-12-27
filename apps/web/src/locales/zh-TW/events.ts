// 天象時間表的事件名稱與說明，行事曆與首頁共用；流星雨與日月食的名稱在 meteors.ts 與 eclipses.ts
export default {
  fullMoon: "滿月",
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
      fullMoon: "滿月時刻是 {{time}}（{{city}}時間）。",
    },
  },
};
