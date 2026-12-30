import type { StargazingSpotId } from "@/lib/stargazing-spots/spots";

const spots: Record<StargazingSpotId, { name: string; place: string }> = {
  qingtiangang: {
    name: "擎天崗",
    place: "台北市士林區",
  },
  lalashan: {
    name: "拉拉山",
    place: "桃園市復興區",
  },
  taipingshan: {
    name: "太平山",
    place: "宜蘭縣大同鄉",
  },
  yuanfeng: {
    name: "鳶峰",
    place: "南投縣仁愛鄉",
  },
  xiaofengkou: {
    name: "小風口",
    place: "花蓮縣秀林鄉",
  },
  fushoushan: {
    name: "福壽山農場",
    place: "台中市和平區",
  },
  dasyueshan: {
    name: "大雪山",
    place: "台中市和平區",
  },
  tataka: {
    name: "塔塔加",
    place: "南投縣信義鄉",
  },
  ogasawara: {
    name: "小笠原山",
    place: "嘉義縣阿里山鄉",
  },
  nanying: {
    name: "南瀛天文館",
    place: "台南市大內區",
  },
  longpan: {
    name: "龍磐公園",
    place: "屏東縣恆春鎮",
  },
  sanxiantai: {
    name: "三仙台",
    place: "台東縣成功鎮",
  },
  dapochi: {
    name: "大坡池",
    place: "台東縣池上鄉",
  },
  fanchuanbi: {
    name: "帆船鼻",
    place: "台東縣綠島鄉",
  },
  qimei: {
    name: "七美雙心石滬",
    place: "澎湖縣七美鄉",
  },
  "hill-134": {
    name: "134 高地",
    place: "金門縣金湖鎮",
  },
};

export default {
  meta: {
    title: "台灣觀星地點：今晚哪裡的雲最少",
    description:
      "比較合歡山、阿里山、塔塔加、龍磐公園等 16 個台灣觀星地點今晚和接下來兩晚的雲量與天黑時段，附各地的官方公告連結。",
  },
  name: "台灣觀星地點",
  title: "台灣觀星地點，<wbr></wbr>今晚哪裡雲少？",
  // {{window}} 是含日期的時段，用 sky 的 windows；{{nightWindow}} 不含日期
  answer: {
    over: "今晚快天亮了，先看下一晚。",
    tonight: "今晚",
    next: "下一晚",
    good: "{{when}}雲最少的是{{name}}（{{place}}）：{{window}}，平均雲量 {{cloud}}%。",
    others_one: "另外還有 {{count}} 個地點的雲也不多。",
    others_other: "另外還有 {{count}} 個地點的雲也不多。",
    mixed: "{{when}}要看運氣，雲最少的是{{name}}（{{place}}）：{{window}}，平均雲量 {{cloud}}%。",
    missing_one: "另外 {{count}} 個地點沒有預報。",
    missing_other: "另外 {{count}} 個地點沒有預報。",
    poor: "{{when}}每個地點的雲都太多，不適合觀星。",
    poorPartial_one: "{{when}}有預報的地點雲都太多，不適合觀星；另外 {{count}} 個地點沒有預報。",
    poorPartial_other: "{{when}}有預報的地點雲都太多，不適合觀星；另外 {{count}} 個地點沒有預報。",
    laterGood: "接下來雲比較少的是 {{date}} 晚上的{{name}}：{{nightWindow}}，平均雲量 {{cloud}}%。",
    laterMixed: "後面的晚上雲也不少，最少的是 {{date}} 晚上的{{name}}，平均雲量 {{cloud}}%。",
    laterUnknown: "後面的晚上還沒有完整的預報。",
    laterNone: "目前的預報裡，後面的晚上雲也都太多。",
    unknown: "現在沒有雲量預報，沒辦法比較。過幾分鐘再回來看，地點與官方公告照常列在下面。",
    official: "出發前請先看<official>{{name}}的官方公告</official>。",
    limits:
      "這裡只比較雲量，沒有比較光害，也沒有查當天有沒有開放。山上的天氣變化快，出發前再看一次。",
    updated: "預報更新時間是 {{date}} {{time}}（台灣時間）。",
  },
  list: {
    title: "各地點的雲量",
    note: "第一晚雲少的時間有 2 小時以上的排在前面，其次比雲量，雲量相同時海拔高的在前。每一晚列出雲最少的時段和平均雲量；過了午夜的時刻是隔天凌晨。",
    tonight: "今晚",
    ratings: { good: "雲少", mixed: "有些雲", poor: "雲太多", unknown: "沒有預報" },
    cloud: "雲量 {{cloud}}%",
    cloudAbove: "雲量 {{cloud}}% 以上",
    elevation: "海拔 {{elevation}} 公尺",
    official: "出發前請先看<official><hidden>{{name}}的</hidden>官方公告</official>",
    source: "觀星介紹",
  },
  spots,
  faq: {
    title: "常見問題",
    certified: {
      question: "台灣哪裡有國際暗空認證？",
      answer:
        "有兩個地方，類別不同。<hehuan>合歡山在 2019 年成為國際暗空公園</hehuan>，鳶峰和小風口都在裡面。<lalashan>拉拉山是「國際暗空勝地」（Urban Night Sky Place）</lalashan>，這個類別給的是靠近都市、但努力減少光害的地方，不代表和合歡山一樣暗。",
    },
    when: {
      question: "什麼時候去最好？",
      answer:
        "先選月亮不亮的晚上。新月前後幾天整晚都很暗，可以查<moon>哪一天是新月</moon>。想看銀河的話，<milkyWay>銀河頁</milkyWay>列出每個月幾點看得到；流星雨看<meteors>接下來的幾場</meteors>。",
    },
    lights: {
      question: "晚上可以開手電筒嗎？",
      answer:
        "可以，但要用暗的紅光，朝地面照。眼睛要在黑暗裡待一陣子才看得到暗星，白光會讓你和旁邊的人重來一次。合歡山有明文規定：<hehuan>停好車後 3 分鐘內關掉對外的燈，手電筒不能超過 500 流明，色溫要在 3000K 以下</hehuan>。本站的夜視模式會把畫面變成暗紅色。",
    },
  },
  sources: {
    title: "資料來源與限制",
    weather:
      "雲量預報來自<met>挪威氣象局（MET Norway）</met>，以 <license>CC BY 4.0</license> 授權。本站只取出雲量、取整數，再依天黑時段整理並判斷；等級是本站的判斷，標準和<stargazing>觀星天氣</stargazing>相同。",
    places:
      "只收政府機關或公立天文館寫明適合觀星的地點，多數取自<cwa>中央氣象署的觀星地點</cwa>。預報用每個地點的座標；天黑時段都用台灣中部的時間，各地最多差十分鐘左右。",
    limits:
      "雲量是附近幾公里的平均，山頂可能在雲上，也可能在雲裡。這裡沒有比較光害，因為多數地點沒有公開的測量資料；開放時間與管制常常改變，請以官方公告為準。",
  },
};
