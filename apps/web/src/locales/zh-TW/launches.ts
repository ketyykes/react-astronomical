export default {
  meta: {
    title: "火箭發射時程：下一次發射是什麼時候",
    description:
      "下一次火箭發射的日期與時刻、火箭、任務和發射場，以及全球接下來的發射清單。可換算成台北、香港、東京、倫敦、紐約等城市的當地時間，還沒確定的時間會特別標明。",
  },
  title: "火箭發射時程",
  cityLabel: "顯示哪個城市的時間",
  time: {
    // 依時間精度分別用在開頭的句子與清單
    exact: "{{date}} {{time}}（{{city}}時間）",
    hour: "{{date}}約 {{hour}} 時（{{city}}時間）",
    date: "{{date}}（時間未定）",
    aroundHour: "約 {{hour}} 時",
    undetermined: "時間未定",
    quarter: "{{year}}年第{{quarter}}季",
    year: "{{year}}年",
  },
  answer: {
    next: "下一次發射是 {{when}}，{{rocket}} 火箭從{{site}}發射，執行 <original>{{mission}}</original> 任務。",
    nextWithoutMission: "下一次發射是 {{when}}，{{rocket}} 火箭從{{site}}發射，任務內容尚未公布。",
    unnumbered: "這次任務的編號還沒公布。",
    watch: "這次發射的最新消息，有公開直播時也在這裡（Space Launch Now，英文）",
    undetermined: "近期發射的時間都還沒確定，目前只知道大約的月份、季度或年份。",
    loading: "正在從你的瀏覽器直接取得發射資料",
    missing:
      "現在暫時無法取得發射資料，請過一陣子再回來看。也可以直接到 <spaceDevs>The Space Devs</spaceDevs> 或 <spaceLaunchNow>Space Launch Now</spaceLaunchNow> 查詢最新時程。",
  },
  countdown: {
    title: "發射倒數",
    units: { days: "天", hours: "時", minutes: "分", seconds: "秒" },
    // 給螢幕報讀器的固定句子
    spoken: {
      sentence: "距離發射還有 {{duration}}",
      underMinute: "距離發射不到 1 分鐘",
      days_one: "{{count}} 天",
      days_other: "{{count}} 天",
      hours_one: "{{count}} 小時",
      hours_other: "{{count}} 小時",
      minutes_one: "{{count}} 分",
      minutes_other: "{{count}} 分",
    },
    arrived: "已到預定發射時間。發射結果或延期消息，這裡的狀態可能稍後才更新。",
  },
  facts: {
    title: "這次發射的細節",
    status: "狀態",
    provider: "營運單位",
    orbit: "軌道",
    description: "任務說明（英文原文）",
    unknown: "未公布",
  },
  recent: {
    title: "最近 {{count}} 天的發射結果",
    note: "時刻是{{city}}當地時間。",
    earlier: "更早的發射結果（Space Launch Now，英文）",
    waiting: "結果還沒公布",
    page: "詳細資料",
  },
  list: {
    title: "後續發射",
    note: "時刻是{{city}}當地時間。標示「時間未定」的項目，日期是來源提供的世界時日期，之後可能再改。",
    follow: "看這次發射的最新消息（英文）",
    unknownMission: "任務未公布",
    // 接在任務名稱後面
    unnumbered: "（編號尚未公布）",
    taiwan: "台灣的福衛八號第二顆衛星搭這一次。",
    statusNote:
      "狀態的意思：「確認發射」表示時間已由官方或可靠來源確認，「待確認」表示日期大致確定、等待官方確認，「未定」表示日期只是估計，「暫停」表示倒數停下來了，「飛行中」表示已經升空、還沒有結果。",
  },
  // 鍵值是 Launch Library 2 的狀態與軌道縮寫，清單以外的顯示原文
  status: {
    Go: "確認發射",
    TBC: "待確認",
    TBD: "未定",
    Hold: "暫停",
    "In Flight": "飛行中",
    Success: "成功",
    Deployed: "成功",
    "Partial Failure": "部分失敗",
    Failure: "失敗",
  },
  orbits: {
    LEO: "近地軌道",
    SSO: "太陽同步軌道",
    PO: "極軌道",
    MEO: "中地球軌道",
    HEO: "高地球軌道",
    Elliptical: "橢圓軌道",
    GTO: "地球同步轉移軌道",
    GSTO: "地球同步轉移軌道",
    GSO: "地球同步軌道",
    "Direct-GEO": "地球靜止軌道",
    Sub: "次軌道",
    LO: "繞月軌道",
    Mars: "繞火星軌道",
    "N/A": "未公布",
  },
  // 鍵值是 Launch Library 2 發射場名稱第一個逗號前的部分，清單以外的顯示原文
  sites: {
    "Cape Canaveral SFS": "美國卡納維爾角太空軍基地",
    "Kennedy Space Center": "美國甘迺迪太空中心",
    "Vandenberg SFB": "美國范登堡太空軍基地",
    "SpaceX Starbase": "美國德州星際基地",
    "Wallops Flight Facility": "美國瓦勒普斯飛行中心",
    "Corn Ranch": "美國德州范霍恩發射場",
    "Pacific Spaceport Complex": "美國阿拉斯加太平洋太空港",
    "Guiana Space Centre": "法屬圭亞那太空中心",
    "Rocket Lab Launch Complex 1": "紐西蘭瑪希亞半島發射場",
    "Tanegashima Space Center": "日本種子島太空中心",
    "Uchinoura Space Center": "日本內之浦太空中心",
    "Spaceport Kii": "日本紀伊太空港",
    "Hokkaido Spaceport": "日本北海道太空港",
    "Naro Space Center": "南韓羅老太空中心",
    "Satish Dhawan Space Centre": "印度薩迪什·達萬太空中心",
    "Wenchang Space Launch Site": "中國文昌發射場",
    "Jiuquan Satellite Launch Center": "中國酒泉衛星發射中心",
    "Xichang Satellite Launch Center": "中國西昌衛星發射中心",
    "Taiyuan Satellite Launch Center": "中國太原衛星發射中心",
    "Haiyang Oriental Spaceport": "中國海陽東方太空港",
    "Baikonur Cosmodrome": "哈薩克拜科努爾太空發射場",
    "Plesetsk Cosmodrome": "俄羅斯普列謝茨克太空發射場",
    "Vostochny Cosmodrome": "俄羅斯東方太空發射場",
    "Andøya Spaceport": "挪威安多亞太空港",
    "SaxaVord Spaceport": "英國薩克薩沃德太空港",
    "Bowen Orbital Spaceport": "澳洲鮑恩軌道太空港",
  },
  taiwan: {
    title: "福衛八號第二顆什麼時候發射？",
    scheduled: "福衛八號的第二顆（FS-8B）搭 SpaceX 的 Transporter-19 共乘任務，目前排在 {{when}}。",
    launching:
      "福衛八號的第二顆（FS-8B）搭 SpaceX 的 Transporter-19 共乘任務，預定 {{when}} 發射，結果還沒公布。",
    launched:
      "福衛八號的第二顆（FS-8B）搭 SpaceX 的 Transporter-19 共乘任務，已經在 {{when}} 發射，火箭的結果是{{status}}。",
    unlisted:
      "國家太空中心在 2026 年 12 月宣布，福衛八號的第二顆（FS-8B）以 2027 年 2 月為目標，搭 SpaceX 的 Transporter-19 共乘任務發射。目前的發射清單裡沒有這次任務，最新狀況請看國家太空中心。",
    unknown:
      "國家太空中心在 2026 年 12 月宣布，福衛八號的第二顆（FS-8B）以 2027 年 2 月為目標，搭 SpaceX 的 Transporter-19 共乘任務發射。最新狀況請看國家太空中心。",
    // 目標的月份過了，清單裡又找不到時
    overdue:
      "福衛八號的第二顆（FS-8B）原本以 2027 年 2 月為目標，搭 SpaceX 的 Transporter-19 共乘任務發射。結果與最新狀況請看國家太空中心。",
    program:
      "福衛八號是從太空拍攝地面的衛星，<cna>一共 8 顆，預計 2031 年全部升空</cna>。第一顆是以導演齊柏林為名的衛星，<focus>2025 年 11 月 29 日發射；第三顆最快 2028 年第一季搭 Vega-C 火箭升空</focus>。最新消息看<tasa>國家太空中心</tasa>。",
  },
  faq: {
    title: "常見問題",
    delays: {
      question: "發射時間為什麼一直改？",
      answer:
        "發射時間常改，是因為天氣、火箭與衛星的狀況、發射場的安全條件要同時符合，任何一項有問題就會延後。例如<winds>高空風太強</winds>、<scrub>感測器讀數異常，或有船隻闖進管制海域</scrub>，都可能讓當天的倒數停下來。越久以後的任務變數越多，所以幾個月後的發射通常只排到月份或季度，日期接近了才會定下時刻。",
    },
    webcast: {
      question: "哪裡可以看火箭發射直播？",
      answer:
        "火箭發射直播通常由發射的公司或太空機構在自己的網站播出。NASA 的任務可以在免費的 <nasa>NASA+</nasa> 收看，SpaceX 的發射在<spacex>官網的發射頁面</spacex>播出，其他單位的直播可以到 <spaceLaunchNow>Space Launch Now</spaceLaunchNow> 找連結。不是每次發射都有公開直播。",
    },
    taiwan: {
      question: "台灣看得到火箭發射嗎？",
      answer:
        "台灣有時看得到別國的火箭飛過夜空，像一道拖著長尾巴的亮光。2024 年 8 月 1 日晚上，台東就有人看到這種亮光，<pts>國防部證實</pts>是中國當晚發射的火箭，飛行高度在大氣層外；專家分析，亮光應該來自火箭排出的廢氣與水分。看不看得到，要看飛行方向、發射時刻與當地天氣。",
    },
  },
  sources: {
    title: "資料來源",
    data: "發射資料來自 <spaceDevs>The Space Devs 的 Launch Library 2</spaceDevs>，更新於 {{date}} {{time}}（{{city}}時間）。",
    changes: "時程隨時可能變動，請以發射單位的公告為準。",
  },
};
