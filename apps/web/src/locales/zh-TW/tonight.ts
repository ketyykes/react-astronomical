export default {
  // 一句話的結論：天色夠暗之前說今晚，之後說現在
  verdict: {
    before: { clear: "今晚適合觀星", mixed: "今晚要看運氣", cloudy: "今晚多半看不到" },
    during: {
      clear: "現在雲少，適合觀星",
      mixed: "現在要看運氣",
      cloudy: "現在雲多，多半看不到",
    },
    after: "天快亮了，這一晚的觀星時段已經結束",
  },
  current: "現在雲量 {{cloud}}%。",
  // {{window}} 用 sky 的 nightWindows；進行中的時段用 until
  window: "{{window}} 雲最少，平均雲量 {{cloud}}%。",
  // 天色夠暗之後，還沒開始的時段
  nextWindow: "接下來，{{window}} 雲最少，平均雲量 {{cloud}}%。",
  until: { sameDay: "現在到 {{end}}", overnight: "現在到隔天 {{end}}" },
  // later 用在現在的雲還少的時候
  cloudy: {
    before: "天黑後的雲量都在 {{cloud}}% 以上。",
    during: "接下來到天亮，雲量都在 {{cloud}}% 以上。",
    later: "{{time}} 起到天亮，雲量都在 {{cloud}}% 以上。",
  },
  overcast: {
    before: "天黑後都是陰天，雲量 100%。",
    during: "接下來到天亮都是陰天，雲量 100%。",
    later: "{{time}} 起到天亮都是陰天，雲量 100%。",
  },
  sunrise: "{{time}} 日出，之後這裡會改說下一晚。",
  noForecast: "暫時沒有雲量預報。",
  details: "看逐時雲量",
  updated: "雲量是 {{date}} {{time}} 更新的預報。",
  planets: {
    // 天色夠暗之前
    inWindow: {
      clear: "這段時間看得到{{planets}}。",
      other: "這段時間在天上的行星有{{planets}}。",
      none: "這段時間沒有肉眼看得到的行星。",
    },
    cloudy: "今晚在天上的行星有{{planets}}，但多半被雲遮住。",
    tonight: "今晚在天上的行星有{{planets}}。",
    none: "今晚沒有肉眼看得到的行星。",
    // 天色夠暗之後，各句由程式接成一段
    now: {
      visible: "看得到{{planets}}",
      up_one: "在天上的行星有{{planets}}",
      up_other: "在天上的行星有{{planets}}",
      none: "天上目前沒有肉眼看得到的行星",
      low_one: "{{planets}}已經太低",
      low_other: "{{planets}}已經太低",
      set_one: "{{planets}}已經落下",
      set_other: "{{planets}}已經落下",
      later: "{{planets}}",
      laterPlanet: "{{planet}} {{time}} 起",
      direction: "{{planet}}（{{direction}}方）",
      overhead: "{{planet}}（頭頂附近）",
    },
  },
  // 表格與清單裡單獨一顆行星目前的狀態
  states: {
    up: "現在在天上",
    later: "{{time}} 起",
    low: "已經太低",
    set: "已經落下",
    bright: "天色已經太亮",
  },
};
