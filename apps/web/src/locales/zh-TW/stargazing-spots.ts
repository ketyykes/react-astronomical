import type { AlertSpotId, StargazingSpotId } from "@/lib/stargazing-spots/spots";

const spots: Record<StargazingSpotId, { name: string; place: string; notice: string }> = {
  qingtiangang: {
    name: "擎天崗",
    place: "台北市士林區",
    notice: "全天開放。草原上有野牛，要保持距離。",
  },
  lalashan: {
    name: "拉拉山",
    place: "桃園市復興區",
    notice:
      "拉拉山森林遊樂區 17:00 閉園，不能留在園區裡，要在外面的巴陵一帶看。不可以在路邊或橋上停車。",
  },
  taipingshan: {
    name: "太平山",
    place: "宜蘭縣大同鄉",
    notice: "園區 20:00 休園，想看星星要住在園區裡的太平山莊。",
  },
  yuanfeng: {
    name: "鳶峰",
    place: "南投縣仁愛鄉",
    notice: "在合歡山國際暗空公園裡，停好車後 3 分鐘內要關燈。山上會因為下雪或結冰封路。",
  },
  xiaofengkou: {
    name: "小風口",
    place: "花蓮縣秀林鄉",
    notice: "在合歡山國際暗空公園裡，停好車後 3 分鐘內要關燈。山上會因為下雪或結冰封路。",
  },
  fushoushan: {
    name: "福壽山農場",
    place: "台中市和平區",
    notice:
      "各官方頁面寫的開放時間不一樣，晚上能不能入場要先問農場，也可以住宿或露營。經合歡山過去的路，有些路段沒有路燈，農場請住宿的人 19:00 前抵達。",
  },
  dasyueshan: {
    name: "大雪山",
    place: "台中市和平區",
    notice: "17:00 以後不能入園，想看星星要住在園區裡。林道沒有路燈，又容易起霧。",
  },
  tataka: {
    name: "塔塔加",
    place: "南投縣信義鄉",
    notice:
      "台 21 線草坪頭到塔塔加，每天 17:30 到隔天 07:00 封閉，晚上不能從水里、信義方向上下山。阿里山方向的台 18 線，官方頁面沒有提到夜間管制。",
  },
  ogasawara: {
    name: "小笠原山",
    place: "嘉義縣阿里山鄉",
    notice:
      "阿里山國家森林遊樂區全年 24 小時開放，要買門票。從沼平走觀日步道到祝山約 1 小時，沿途有路燈，再走約 20 分鐘到觀景台。",
  },
  nanying: {
    name: "南瀛天文館",
    place: "台南市大內區",
    notice: "晚上只有週六 19:00 到 21:00 開放，可以排隊用望遠鏡看。",
  },
  longpan: {
    name: "龍磐公園",
    place: "屏東縣恆春鎮",
    notice: "全天開放。附近有斷崖和坑洞，晚上走動要小心。",
  },
  sanxiantai: {
    name: "三仙台",
    place: "台東縣成功鎮",
    notice: "全天開放。",
  },
  dapochi: {
    name: "大坡池",
    place: "台東縣池上鄉",
    notice: "池上的湖邊，全天開放。",
  },
  fanchuanbi: {
    name: "帆船鼻",
    place: "台東縣綠島鄉",
    notice: "綠島海邊的草原，全天開放。吹東北季風時風很大，不要靠近懸崖。",
  },
  qimei: {
    name: "七美雙心石滬",
    place: "澎湖縣七美鄉",
    notice: "官方頁面沒有寫晚上能不能進去，出發前先問澎湖國家風景區管理處。",
  },
  "hill-134": {
    name: "134 高地",
    place: "金門縣金湖鎮",
    notice: "官方頁面沒有寫晚上有沒有開放，出發前先問金門縣政府觀光處。",
  },
};

// 有期限的公告，過了 spots.ts 的 alert.until 就不顯示
const alerts: Record<AlertSpotId, string> = {
  xiaofengkou:
    "2027 年 3 月 1 日以前是雪季，路面結冰或積雪時，17:00 到隔天早上封閉，出發前先查路況。",
  yuanfeng: "2027 年 3 月 1 日以前是雪季，路面結冰或積雪時，17:00 到隔天早上封閉，出發前先查路況。",
  lalashan: "拉拉山遊客中心正在整修，預計到 2027 年 3 月 5 日。",
  sanxiantai: "八拱橋整修到 2027 年底，不能走到島上，要在本島這一側看。",
};

export default {
  meta: {
    title: "台灣觀星地點：今晚哪裡的雲最少，晚上進不進得去",
    description:
      "比較合歡山、阿里山、塔塔加、龍磐公園等 16 個台灣觀星地點今晚和接下來兩晚的雲量，並列出夜間封閉、休園時間與要注意的事，附官方來源。",
  },
  name: "台灣觀星地點",
  title: "台灣今晚哪裡適合看星星？",
  // {{window}} 是含日期的時段，用 sky 的 windows；{{nightWindow}} 不含日期
  answer: {
    over: "今晚快天亮了，先看下一晚。",
    tonight: "今晚",
    next: "下一晚",
    good: "{{when}}首選{{name}}（{{place}}）：{{window}}，平均雲量 {{cloud}}%。",
    others_one: "另外還有 {{count}} 個可以直接去的地點也適合。",
    others_other: "另外還有 {{count}} 個可以直接去的地點也適合。",
    mixed: "{{when}}要看運氣，機會最大的是{{name}}（{{place}}）：{{window}}，平均雲量 {{cloud}}%。",
    poor: "{{when}}可以直接去的地點都不適合觀星，雲太多。",
    poorPartial_one:
      "{{when}}有預報的地點都不適合觀星，雲太多；另外 {{count}} 個可以直接去的地點沒有預報。",
    poorPartial_other:
      "{{when}}有預報的地點都不適合觀星，雲太多；另外 {{count}} 個可以直接去的地點沒有預報。",
    limited: "要住宿或先確認的地點裡，{{name}}{{when}}適合。",
    laterGood: "可以等 {{date}} 晚上的{{name}}：{{nightWindow}}，平均雲量 {{cloud}}%。",
    laterMixed: "後面的晚上也要看運氣，機會最大的是 {{date}} 晚上的{{name}}，平均雲量 {{cloud}}%。",
    laterUnknown: "後面的晚上還沒有完整的預報。",
    laterNone: "目前的預報裡，後面的晚上也沒有適合的地點。",
    unknown: "現在沒有雲量預報，沒辦法比較哪裡適合。過幾分鐘再回來看，地點和注意事項照常列在下面。",
    notice: "去{{name}}之前：{{notice}}",
    limits:
      "這裡只比較雲量，沒有比較光害。山上的天氣變化快，出發前再看一次。封路和開放時間也會變，先看官方頁面。",
    updated: "預報更新時間是 {{date}} {{time}}（台灣時間）。",
  },
  list: {
    note: "最近一晚最適合的排在前面，雲量差不多時海拔高的在前。每一晚列出雲最少的時段和平均雲量；過了午夜的時刻是隔天凌晨。{{date}}查證過開放與封閉的資訊。",
    open: "晚上可以直接去",
    limited: "要住宿，或要先確認",
    tonight: "今晚",
    ratings: { good: "適合", mixed: "看運氣", poor: "不適合", unknown: "沒有預報" },
    cloud: "雲量 {{cloud}}%",
    cloudAbove: "雲量 {{cloud}}% 以上",
    elevation: "海拔 {{elevation}} 公尺",
    official: "官方說明",
    source: "觀星介紹",
  },
  spots,
  alerts,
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
      "雲量是附近幾公里的平均，山頂可能在雲上，也可能在雲裡。這裡沒有比較光害，因為多數地點沒有公開的測量資料。",
  },
};
