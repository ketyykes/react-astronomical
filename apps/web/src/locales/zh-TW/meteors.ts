import type { MeteorShowerId } from "@/lib/astronomy/meteor-showers";

import eventNames from "./event-names";

export default {
  meta: {
    title: "流星雨時間表：下一場流星雨幾點看最好",
    description:
      "下一場流星雨的極大時刻、最佳觀賞時段、每小時大約看得到幾顆與月光影響。選擇台北、香港、東京、雪梨、倫敦等城市，查看接下來一年 13 場主要流星雨。",
  },
  title: "流星雨",
  names: eventNames.meteorShowers,
  window: {
    sameDay: "{{fromDate}} {{from}} 到 {{to}}",
    overnight: "{{fromDate}} {{from}} 到 {{toDate}} {{to}}",
  },
  moon: {
    none: "無月光影響",
    outsideWindow: "最佳時段不受月光影響",
    mild: "稍受月光影響",
    severe: "月光影響嚴重",
    // 表格裡的說法
    short: { none: "無", outsideWindow: "無", mild: "稍微", severe: "嚴重" },
  },
  // 每小時的顆數
  rate: { about: "約 {{count}} 顆", few: "不到 1 顆", count: "{{count}} 顆" },
  // 第一句話：今晚有沒有值得看的流星雨
  tonight: {
    best: "今晚是離<shower>{{name}}</shower>極大最近的一晚：{{window}} 最好，高山暗空每小時{{rate}}。",
    good: "今晚看得到<shower>{{name}}</shower>，{{window}} 最好，高山暗空每小時{{rate}}。",
    few: "今晚的流星很少：最多的是<shower>{{name}}</shower>，高山暗空每小時也只有{{rate}}。",
    active:
      "今晚沒有值得等的流星雨。<shower>{{name}}</shower>雖然在活動期間，預估每小時也看不到幾顆。",
    none: "今晚沒有主要的流星雨。",
  },
  answer: {
    next: "下一場流星雨是<shower>{{name}}</shower>，極大時刻是 {{date}}約 {{hour}} 時（{{city}}時間）。",
    best: "{{city}}最佳觀賞時段是 {{window}}，{{moon}}。每小時的顆數，高山暗空{{darkRate}}，郊外{{suburbRate}}，市中心{{cityRate}}。",
    belowHorizon: "{{city}}看不到這一場：輻射點整夜在地平線下。",
    lowRate: "{{city}}預估每小時不到 1 顆，很難看到。",
    nextVisible: "{{city}}下一場看得到的是<shower>{{name}}</shower>，最佳觀賞時段是 {{window}}。",
    note: "極大時刻是預報值，可能有數小時誤差。顆數是天氣晴朗時的估計：高山暗空看得到 6.5 等的星，郊外 5.5 等，市中心只有 4 等左右。離極大愈遠，估計愈不準。",
    milkyWay: "看哪一晚看得到銀河",
    clouds: "看今晚的雲量預報",
  },
  list: {
    title: "接下來一年的流星雨",
    note: "日期是{{city}}當地的極大日期。時段與顆數是離極大最近那一夜的最佳值，以沒有光害的暗空估計。",
    rate: "暗空每小時約 {{rate}} 顆",
    belowHorizon: "輻射點整夜在地平線下，看不到",
    lowRate: "預估每小時不到 1 顆",
    illumination: "月面照亮 {{percent}}%",
    source: "流星雨資料來源：",
  },
  // 地球一年穿過的塵埃帶
  streams: {
    title: "流星雨從哪裡來",
    answer:
      "彗星每次靠近太陽，都會沿路留下塵埃。地球每年在差不多的日子穿過同一條塵埃帶，塵埃以每秒幾十公里撞進大氣層，就是流星雨；所以每一場流星雨每年都在同一段時間出現。",
    still:
      "八月中的內太陽系：藍色是地球，正穿過斯威夫特-塔特爾彗星留下的塵埃帶，也就是英仙座流星雨。其他幾條是另外五個天體的塵埃帶。",
    label: "地球與塵埃帶，用方向鍵轉動",
    sun: "太陽",
    earth: "地球",
    views: { far: "看整年", earth: "到地球旁邊" },
    play: "播放",
    pause: "暫停",
    slider: "日期",
    inside: {
      far: "地球正穿過{{parent}}留下的塵埃，這就是{{name}}。塵埃撞進大氣層時，每秒大約 {{speed}} 公里。",
      earth:
        "{{parent}}的塵埃從同一個方向飛來，每秒大約 {{speed}} 公里，進入大氣層就發亮。在地面上抬頭看，就是{{name}}。",
    },
    next_one: "下一場是{{name}}，{{count}} 天後流星最多。",
    next_other: "下一場是{{name}}，{{count}} 天後流星最多。",
    over: "這一輪的七場都過了。",
    item: "{{date}}，每秒約 {{speed}} 公里。塵埃來自{{parent}}。",
    parents: {
      thatcher: "佘契爾彗星",
      halley: "哈雷彗星",
      "swift-tuttle": "斯威夫特-塔特爾彗星",
      "giacobini-zinner": "賈可比尼-秦諾彗星",
      "tempel-tuttle": "坦普爾-塔特爾彗星",
      phaethon: "小行星法厄同",
    },
    // 按鈕上的簡稱
    showers: {
      lyrids: "天琴座",
      "eta-aquariids": "寶瓶座 η",
      perseids: "英仙座",
      draconids: "天龍座",
      orionids: "獵戶座",
      leonids: "獅子座",
      geminids: "雙子座",
    },
    note: "塵埃帶的路線依母天體現在的軌道畫，取自 <sbdb>JPL 小天體資料庫</sbdb>；地球的位置、晝夜與塵埃飛來的方向也是計算的。塵埃帶的寬度、顆粒與亮度是示意，只畫到木星軌道以內，實際更長；太陽與行星放大很多。從地球旁邊看時，塵埃飛的速度是實際的 130 倍，發亮的大小、高度與數量也放大了。哈雷彗星現在的軌道離地球比較遠，我們遇到的是它很久以前留下、已經散開的塵埃。另外六場沒有畫：四場的母天體現在的軌道，已經對不上流星飛來的方向；象限儀座與小熊座則是母天體離地球較遠，為了畫面清楚省略。",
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
    fireball: {
      question: "剛剛那顆很亮、飛很慢的，是流星嗎？",
      answer:
        "先想它飛了多久。流星就算亮得像火球，<monash>通常也只有幾秒</monash>；如果來得及拿出手機錄影、慢慢橫過大半個天空，還碎成好幾塊，多半是掉回大氣層的衛星或火箭殘骸。一直很穩、沒有碎開的亮點，可能是<iss>國際太空站</iss>或<tiangong>天宮太空站</tiangong>；一整列排得很整齊的，是剛發射的<iss>星鏈衛星</iss>。",
    },
    zhr: {
      question: "ZHR 是什麼？",
      answer:
        "ZHR（天頂每小時流星數）是在理想條件下，輻射點位於頭頂、肉眼可見到 6.5 等星時，一個人一小時大約能看到的流星數。實際看到的通常少很多，因為輻射點很少剛好在頭頂，月光和暮光也會蓋掉較暗的流星。市區光害影響最大，可能只看得到理想值的十分之一左右。",
    },
  },
  detail: {
    meta: {
      title: "{{year}} {{name}}：幾點看、月光影響、每小時幾顆",
      description:
        "{{name}}在 {{date}}前後達到極大。查台北、香港、東京、倫敦、紐約等 {{count}} 個城市幾點最適合看、每小時大約幾顆、有沒有月光影響，以及要朝哪個方向看。",
    },
    peak: "極大時刻是 {{date}}約 {{hour}} 時（{{city}}時間）。",
    past: "這一次的極大已經過了。後面幾晚的顆數，看下面的比較。",
    pastHidden: "這一次的極大已經過了。",
    better: "不過另一晚預估更多：{{window}}，高山暗空每小時約 {{count}} 顆。",
    radiant:
      "{{time}} 左右顆數最多，這時輻射點在{{direction}}方，仰角約 {{altitude}} 度；流星會出現在整片天空，不用只盯著那個方向。",
    radiantOverhead:
      "{{time}} 左右顆數最多，這時輻射點接近頭頂，仰角約 {{altitude}} 度；流星會出現在整片天空，朝哪個方向看都可以。",
    elsewhere: "這一次看得到的城市有<cities/>。",
    nowhere: "這一次在清單裡的城市都很難看到。",
    chart: {
      title: "當夜每小時看得到幾顆",
      note: "{{city}} {{from}}晚上到 {{to}}清晨，每個整點的預估值。假設天空沒有光害，並計入輻射點高度、暮光與月光。",
      label: "{{city}}每小時預估流星數長條圖，最高是 {{time}} 的 {{rate}} 顆",
      hour: "{{time}}，約 {{rate}} 顆",
      best: "最佳時段",
      other: "其他時段",
      moon: "月亮在地平線上",
      halfHour: "最高的 {{rate}} 顆出現在 {{time}}，介於兩根長條之間。",
      empty: "{{city}}這一夜每個整點的預估值都不到 1 顆，所以沒有圖表。",
      details: "查看每個整點的數字",
      table: "每個整點的預估流星數",
      time: "時刻",
      rate: "預估顆數",
      radiantAltitude: "輻射點仰角",
      moonAltitude: "月亮仰角",
      belowHorizon: "地平線下",
    },
    hour: {
      title: "最熱鬧的一小時",
      view: "{{city}} {{date}} {{time}} 左右，朝{{direction}}方、仰角 {{altitude}} 度看過去的天空。",
      still:
        "高山暗空下，這一小時估計的 {{count}} 顆流星全部疊在一張圖上；往回延長，都會回到輻射點附近。",
      stillOne: "高山暗空下，這一小時估計只有 1 顆流星；往回延長，會回到輻射點附近。",
      live: "{{seconds}} 秒播完高山暗空下這一小時估計的 {{count}} 顆流星，飛過的地方留下淡線；往回延長，都會回到輻射點附近。",
      liveOne:
        "高山暗空下，這一小時估計只有 1 顆流星，每 {{seconds}} 秒播一次，留下淡線；往回延長，會回到輻射點附近。",
      note: "星星與輻射點的位置是那一刻的天空；流星的方向與快慢依輻射點、每秒 {{speed}} 公里的速度計算。出現的位置、先後與亮度是隨機的示意，而且把整片天空的流星都集中畫在這個方向，所以比實際熱鬧。沒有畫出月亮與其他流星。",
      ground: "地平線的高度是計算的，遠山是示意。",
    },
    sky: {
      title: "流星從哪裡飛出來？",
      note: "把流星的軌跡往回延長，大致都會交在同一個地方，叫做輻射點。圖是{{city}}顆數最多那一刻的天空。",
      radiant: "輻射點",
      label: "{{city}} {{date}} {{time}} 的星空，輻射點在{{direction}}方，仰角約 {{altitude}} 度",
      labelOverhead: "{{city}} {{date}} {{time}} 的星空，輻射點接近頭頂，仰角約 {{altitude}} 度",
      caption: "{{date}} {{time}}，顆數最多的時候。",
      // star 是 guides 的說法
      guide: "輻射點離{{star}}大約 {{degrees}} 度。伸直手臂，一個拳頭大約 10 度。",
      turn: "出門看時，把圖轉到你面對的方位朝下，就和眼前的天空一樣。",
      source: "輻射點的定義依<imo>國際流星組織</imo>。",
      link: "看這時候的整片星空",
      stars: { alkaid: "搖光", enif: "危宿三", mirfak: "天船三" },
      guides: {
        quadrantids: "北斗七星斗柄末端的搖光",
        lyrids: "織女星",
        "eta-aquariids": "飛馬座的危宿三",
        "southern-delta-aquariids": "南魚座最亮的北落師門",
        "alpha-capricornids": "牛郎星",
        perseids: "英仙座最亮的天船三",
        draconids: "織女星",
        "southern-taurids": "金牛座橘紅色的畢宿五",
        orionids: "獵戶座橘紅色的參宿四",
        "northern-taurids": "金牛座橘紅色的畢宿五",
        leonids: "獅子座最亮的軒轅十四",
        geminids: "雙子座最亮的北河三",
        ursids: "北極星",
      } satisfies Record<MeteorShowerId, string>,
    },
    nights: {
      title: "前後幾晚哪一晚好",
      note: "日期是那天晚上開始，最佳時段可能在隔天凌晨；顆數是高山暗空每小時的估計。離極大愈遠，估計愈不準。",
      night: "哪一晚",
      window: "最佳時段",
      rate: "每小時",
      moon: "月光影響",
      most: "最多",
      none: "不到 1 顆",
    },
    tips: {
      title: "怎麼看",
      dark: {
        title: "避開光害",
        text: "找沒有路燈、視野開闊的地方。從市中心移到高山，看到的顆數可以差好幾倍。出發前先看<weather>觀星天氣</weather>，也可以比較<spots>台灣觀星地點</spots>的雲量。",
      },
      adapt: {
        title: "讓眼睛適應黑暗",
        text: "至少等 20 分鐘，這段時間不要看手機螢幕，暗的流星才看得出來。",
      },
      eyes: {
        title: "用肉眼就好",
        text: "不需要望遠鏡。望遠鏡的視野太小，反而會錯過大部分流星。",
      },
      wholeSky: {
        title: "看整片天空",
        text: "躺下來往上看。離輻射點遠一點的流星拖得比較長，不用一直盯著輻射點。",
      },
    },
    facts: {
      title: "關於{{name}}",
      active: "活動期間",
      activeRange: "{{from}}到 {{to}}",
      zhr: "ZHR",
      zhrRange: "{{zhr}}（近年約 {{min}}–{{max}}）",
      zhrNote:
        "輻射點在頭頂、天空完全沒有光害時的每小時流星數；新聞寫的「每小時幾顆」多半是這種理想值，實際看到的比較少",
      source: "活動期間、ZHR 與速度整理自<imo>國際流星組織的 2027 年流星雨曆</imo>。",
      speed: "流星速度",
      speedValue: "每秒 {{speed}} 公里，{{word}}",
      slow: "偏慢",
      medium: "中等",
      fast: "很快",
      parent: "母天體",
      radiant: "輻射點位置",
    },
    intros: {
      quadrantids:
        "象限儀座流星雨的名稱來自已經廢除的「象限儀座」，現在的星座裡沒有這個名字。它的高峰很短，通常只有幾小時，所以極大時刻是不是剛好在你那裡的深夜，差別很大。",
      lyrids:
        "天琴座流星雨是有文字紀錄的流星雨中最古老的之一，中國史書在西元前 687 年就記下了它。平常年份的數量不多，偶爾會短暫增加，例如 1982 年。",
      "eta-aquariids":
        "寶瓶座 η 流星雨來自哈雷彗星留下的塵埃，十月的獵戶座流星雨也是。它的輻射點在天亮前幾小時才升起，所以南半球與低緯度地區比高緯度的北半球看得多。",
      "southern-delta-aquariids":
        "寶瓶座 δ 南支流星雨的高峰很平緩，極大前後好幾夜的數量都差不多。它的輻射點偏南，南半球與低緯度地區看得比較清楚。",
      "alpha-capricornids":
        "摩羯座 α 流星雨的數量很少，但流星飛得慢，偶爾會出現很亮的火流星。它和寶瓶座 δ 南支流星雨幾乎同時達到極大，可以在同一夜一起看。",
      perseids:
        "英仙座流星雨是北半球夏天最受歡迎的流星雨，數量多，也常有明亮的火流星。它來自斯威夫特-塔特爾彗星留下的塵埃，這顆彗星上次接近太陽是 1992 年。",
      draconids:
        "天龍座流星雨平常每小時只有幾顆，但少數年份會突然爆發：1933 年與 1946 年是每小時數千顆的流星暴，2011 年約 300 顆，2018 年約 150 顆。它的輻射點在入夜時最高，所以要在天黑後就看，不用等到半夜。",
      "southern-taurids":
        "金牛座南支流星雨的活動期長達兩個月，每小時只有幾顆，但流星飛得慢，有時會出現很亮的火流星。它和金牛座北支流星雨都與恩克彗星有關。",
      orionids:
        "獵戶座流星雨來自哈雷彗星留下的塵埃，和五月的寶瓶座 η 流星雨同源。它的流星速度很快，較亮的流星常會在天空留下短暫的餘跡。",
      "northern-taurids":
        "金牛座北支流星雨的高峰比南支晚大約一週，兩支的活動期有一個月重疊，十一月上旬可以同時看到。它的數量很少，但流星飛得慢，偶爾有很亮的火流星。",
      leonids:
        "獅子座流星雨的流星是主要流星雨中最快的。它的母彗星大約每 33 年回來一次，1833 年與 1966 年都出現過流星暴，但平常年份每小時只有十幾顆。",
      geminids:
        "雙子座流星雨是一年中數量最多、也最穩定的流星雨之一。它的母天體法厄同是小行星，不像大部分流星雨來自彗星；輻射點在北半球入夜後不久就升起，不用等到後半夜。",
      ursids:
        "小熊座流星雨在聖誕節前幾天達到極大。它的輻射點離北極星不遠，在北半球大部分地區整夜都在地平線上，在南半球大部分地區則看不到。",
    } satisfies Record<MeteorShowerId, string>,
    parents: {
      quadrantids: "小行星，可能是已經不再活躍的彗星核",
      lyrids: "佘契爾彗星，大約 415 年繞太陽一圈",
      "eta-aquariids": "哈雷彗星，大約 76 年繞太陽一圈",
      "southern-delta-aquariids": "可能的來源，是大約 5.3 年繞太陽一圈的彗星",
      "alpha-capricornids": "彗星，大約 4 年繞太陽一圈",
      perseids: "斯威夫特-塔特爾彗星，大約 133 年繞太陽一圈",
      draconids: "賈可比尼-秦諾彗星，大約 6.5 年繞太陽一圈",
      "southern-taurids": "恩克彗星，大約 3.3 年繞太陽一圈",
      orionids: "哈雷彗星，大約 76 年繞太陽一圈",
      "northern-taurids": "恩克彗星，大約 3.3 年繞太陽一圈",
      leonids: "坦普爾-塔特爾彗星，大約 33 年繞太陽一圈",
      geminids: "小行星法厄同，大約 1.4 年繞太陽一圈",
      ursids: "塔特爾彗星，大約 13.6 年繞太陽一圈",
    } satisfies Record<MeteorShowerId, string>,
    // 標籤是星座的代稱，連到星座頁
    radiants: {
      quadrantids: "<boo>牧夫座</boo>",
      lyrids: "<her>武仙座</her>，靠近<lyr>天琴座</lyr>的織女星",
      "eta-aquariids": "<aqr>寶瓶座</aqr>",
      "southern-delta-aquariids": "<aqr>寶瓶座</aqr>",
      "alpha-capricornids": "<cap>摩羯座</cap>",
      perseids: "<cas>仙后座</cas>，靠近<per>英仙座</per>",
      draconids: "<dra>天龍座</dra>",
      "southern-taurids": "<tau>金牛座</tau>",
      orionids: "<ori>獵戶座</ori>",
      "northern-taurids": "<tau>金牛座</tau>",
      leonids: "<leo>獅子座</leo>",
      geminids: "<gem>雙子座</gem>，靠近北河二",
      ursids: "<umi>小熊座</umi>",
    } satisfies Record<MeteorShowerId, string>,
    forecast: {
      title: "未來 5 年的極大日期",
      note: "{{from}} 到 {{to}} 年之間，{{year}} 年極大時的月光最少（月面照亮 {{percent}}%）。照亮比例越低，流星越不容易被月光蓋過。",
      year: "年份",
      date: "極大日期（{{city}}）",
      moon: "月面照亮",
    },
    adjacent: {
      label: "前後的流星雨",
      previous: "前一場",
      next: "下一場",
    },
  },
};
