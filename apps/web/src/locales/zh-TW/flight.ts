/** 探測器飛離太陽系的即時畫面；和畫面一起延後下載，不佔首次載入的時間 */
export default {
  label: "探測器飛離太陽系的立體畫面，可用拖曳或方向鍵轉動",
  views: { far: "從遠處看", beside: "在它旁邊看" },
  facts: "離太陽 {{distance}}（{{au}}），光要走 {{lightTime}}，每秒飛 {{speed}} 公里。",
  events: {
    launch: "1977 年 9 月 5 日從地球出發。",
    jupiter: "1979 年 3 月 5 日飛過木星，木星的重力把它加速。",
    saturn: "1980 年 11 月 12 日飛過土星，從此往行星平面的上方飛。",
    portrait: "1990 年 2 月 14 日回頭拍下地球，就是有名的「淡藍小點」。",
    interstellar: "2012 年 8 月 25 日越過日球層頂，進入星際空間。",
    lightDay: "2026 年 11 月 18 日，離地球一光日。",
  },
  play: "播放",
  pause: "暫停",
  stops: {
    jupiter: "木星",
    saturn: "土星",
    portrait: "淡藍小點",
    interstellar: "星際空間",
    now: "現在",
  },
  slider: "時間",
  names: { sun: "太陽", earth: "地球", jupiter: "木星", saturn: "土星", neptune: "海王星" },
};
