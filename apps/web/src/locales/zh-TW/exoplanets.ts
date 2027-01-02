export default {
  meta: {
    title: "系外行星有幾顆？離地球最近的系外行星與大小比較圖",
    description:
      "已確認的系外行星超過六千顆，離地球最近的系外行星是比鄰星 b，距離 4.24 光年。在同一張圖上和地球、木星比大小，看那裡的一年多長、太陽多大，要飛多久才到。",
  },
  name: "系外行星",
  title: "已知的系外行星",
  // 其他頁面連到這裡的文字
  answer:
    "截至 {{date}}，已確認的系外行星有 {{total}} 顆。離地球最近的是{{nearest}}，距離 {{distance}} 光年。",
  scope:
    "系外行星是太陽系以外的行星。總數依 NASA 系外行星資料庫，包含少數仍有爭議、但資料庫列為已確認的行星。",
  // 恆星的中文名稱，鍵是資料庫的寫法；沒有列出的使用原名
  stars: {
    "Proxima Cen": "比鄰星",
    Barnard: "巴納德星",
    "eps Eri": "天苑四",
    "tau Cet": "天倉五",
    "eps Ind A": "印第安座 ε A",
    "Teegarden's Star": "蒂加登星",
    Kapteyn: "卡普坦星",
    "51 Peg": "飛馬座 51",
    "55 Cnc": "巨蟹座 55",
    "47 UMa": "大熊座 47",
    "61 Vir": "室女座 61",
    "70 Vir": "室女座 70",
    "51 Eri": "波江座 51",
    "16 Cyg B": "天鵝座 16 B",
    "ups And": "仙女座 υ",
    "tau Boo": "牧夫座 τ",
    "bet Pic": "繪架座 β",
    "gam Cep": "仙王座 γ",
    "alf Tau": "畢宿五",
    "AU Mic": "顯微鏡座 AU",
  },
  // 以望遠鏡命名、數量很多的恆星，只換名稱的開頭
  kepler: "克卜勒-",
  search: {
    label: "找一顆行星",
    placeholder: "例如：比鄰星、TRAPPIST-1",
    results_one: "{{count}} 個結果",
    results_other: "{{count}} 個結果",
    limited: "{{total}} 個結果，只列出前 {{limit}} 個",
    none: "找不到這個名稱",
    failed: "全部行星沒有載入，只能找清單裡的行星",
  },
  chart: {
    label: "系外行星圖：愈左邊接收到的星光愈多，愈上面愈大",
    hint: "點選圖上的任何一點，就會選取那顆行星。點過圖之後，也可以用方向鍵移到旁邊的行星。",
    starlight: "接收到的星光（地球 = 1）",
    radius: "大小（地球 = 1）",
    hot: "較熱",
    cold: "較冷",
    water: "溫度可能適合液態水",
    sizes: { jupiter: "像木星", neptune: "像海王星", earth: "像地球" },
    legend: {
      measured: "大小測量過",
      estimated: "大小是推估的",
      solarSystem: "太陽系的行星",
      selected: "選取的行星",
    },
    readout: "大小 {{radius}}　星光 {{starlight}}",
    notCharted: "缺少資料，圖上沒有這一顆",
    loading: "正在載入全部行星……",
    failed: "無法載入全部行星。圖上只有下方清單裡的行星，仍然可以選取。",
    // 網址指定的行星沒有顯示的原因
    planetFailed: "無法載入網址指定的行星，先顯示{{planet}}。",
    planetNotFound: "找不到網址指定的行星，先顯示{{planet}}。",
    noScript: "沒有 JavaScript 時，圖上只有下方清單裡的行星。",
    caption:
      "大小與星光都有資料的行星有 {{charted}} 顆，其中 {{estimated}} 顆的大小是由質量或模型推估的，不是量出來的。其他 {{missing}} 顆缺少其中一項，或數值明顯互相矛盾，沒有畫在圖上。",
    gap: "右下角幾乎是空的，不代表那裡沒有行星：<nasa>又小又離恆星遠的行星很難發現</nasa>。",
    waterNote:
      "直條標出溫度可能適合液態水的範圍，接收到的星光是地球的 0.2 到 1.8 倍，取自 <kopparapu>Kopparapu 等人 2014 年的計算</kopparapu>中較寬的界線。每顆恆星的範圍不同，有沒有水還要看大氣。",
  },
  noData: "還沒有資料",
  details: {
    label: "選取的行星",
    distance: "離地球",
    distanceValue: "{{value}} 光年",
    size: "大小",
    sizeMeasured: "地球的 {{value}} 倍",
    sizeEstimated: "約地球的 {{value}} 倍（推估）",
    year: "發現年份",
    method: "發現方法",
    controversial: "有研究質疑它是不是行星，資料庫目前仍列為已確認。",
    source: "NASA 資料庫裡的完整資料",
  },
  methods: {
    transit: "凌日法",
    radialVelocity: "徑向速度法",
    microlensing: "微重力透鏡",
    imaging: "直接拍攝",
    transitTiming: "凌日時間變化",
    eclipseTiming: "食的時間變化",
    astrometry: "天體測量",
    orbitalBrightness: "軌道亮度變化",
    pulsarTiming: "脈衝星計時",
    pulsationTiming: "恆星脈動計時",
    diskKinematics: "圓盤運動",
  },
  standing: {
    title: "如果站在那裡",
    note: "恆星的大小與顏色依資料計算，沒有考慮大氣；有兩顆恆星時，只算資料庫列出的那一顆。還沒有人看過系外行星的地面，畫面上的岩石、冰、熔岩與雲是依行星的大小和接收到的星光推測的示意圖，恆星表面的斑駁、光暈、整體的明暗和背景的星星也是；太小的恆星畫成看得見的光點。氣態行星沒有地面，改從雲頂看，體重以大氣頂端計算。",
    view: "站在行星上看到的景色，可用拖曳或方向鍵轉頭",
    noStar: "還沒有恆星大小的資料，所以沒有畫出恆星。",
    noSize: "還不知道這顆行星多大，所以只畫天空。",
    picks: "換一顆行星",
    sun: "從地球看太陽",
    star: "從這顆行星看它的恆星",
    starSize: "恆星看起來有多大",
    starSizeValue: "寬度約是太陽的 {{value}} 倍",
    yearLength: "一年有多長",
    hours: "約 {{value}} 小時",
    days: "約 {{value}} 天",
    years: "約地球的 {{value}} 年",
    starlight: "接收到的星光",
    starlightValue: "地球的 {{value}} 倍",
    weight: "體重",
    weightValue: "地球的 {{value}} 倍，60 公斤變成 {{kilograms}} 公斤",
    noWeight: "大小或質量還沒有可靠的測量",
    light: "以光速過去",
    lightValue: "{{value}} 年",
    voyager: "以航海家一號的速度過去",
    voyagerValue: "約 {{value}}年",
  },
  table: {
    planet: "行星",
    distance: "離地球（光年）",
    size: "大小（地球 = 1）",
    starlight: "星光（地球 = 1）",
    estimated: "約 {{value}}",
  },
  nearest: {
    title: "離地球最近的系外行星",
    note: "同一顆恆星的行星離地球一樣遠，和第十顆一樣遠的也列了出來。大小前面有「約」的，是由質量推估的。GJ 411 和 HD 95735 是同一顆恆星（拉蘭德 21185）的兩個名稱；Luhman 16 b 約有木星的 29 倍重，比較像棕矮星，但資料庫把它列為行星。",
  },
  similar: {
    title: "大小與星光最接近地球的行星",
    note: "這裡只比較大小和星光；截至 {{date}}，還不知道它們有沒有大氣或水。大小要實際測量過，是地球的 0.8 到 1.25 倍；星光介於火星（0.43 倍）與金星（1.91 倍）之間；是不是行星有爭議的不列入。",
  },
  notable: {
    title: "有代表性的行星",
    note: "有的是第一次，有的很極端，有的還在研究。研究現況截至 {{date}}。",
    planets: {
      "proxima-cen-b":
        "離我們最近的系外行星，2016 年<eso>從恆星微小的來回擺動</eso>找到。它的恆星常有強烈的閃焰，截至 {{date}}，還不知道它有沒有大氣。",
      "51-peg-b":
        "第一顆在類似太陽的恆星旁找到的行星，1995 年公布，兩位發現者因此獲得 <nobel>2019 年諾貝爾物理學獎</nobel>。它像木星一樣是氣態行星，卻四天多就繞恆星一圈。",
      "psr-b1257-12-c":
        "<nasa>最早獲得確認的系外行星</nasa>之一，1992 年公布。它繞的不是一般的恆星，而是脈衝星，一種轉得很快、非常緻密的天體。",
      "trappist-1-e":
        "它的恆星有七顆大小接近地球的行星，這是從內往外數的第四顆。韋伯太空望遠鏡<webb>在觀測它有沒有大氣</webb>，截至 {{date}} 還沒有定論。",
      "kepler-186-f":
        "2014 年公布時，是第一顆<first>大小接近地球、溫度又可能適合液態水</first>的行星。後來有研究認為證據不夠充分，<doubt>它是不是行星還有爭議</doubt>。",
      "k2-18-b":
        "大氣裡有<webb>甲烷和二氧化碳</webb>。2025 年有研究團隊說，可能找到與生物有關的分子；<doubt>其他團隊重新分析後認為證據不足</doubt>。這不是發現生命；截至 {{date}}，還需要更多觀測。",
      "55-cnc-e":
        "一年不到 18 小時，表面<esa>可能是一片岩漿海洋</esa>。2024 年發表的韋伯太空望遠鏡觀測顯示，它可能有大氣；截至 {{date}}，成分還沒有定論。",
      "hd-189733-b":
        "深藍色的氣態行星，藍色不是來自海洋。那裡的風速約每小時 7,000 公里，<nasa>可能會橫著下玻璃雨</nasa>。",
      "kepler-16-b":
        "<doyle>同時繞著兩顆恆星</doyle>，天上會有兩個太陽。大小和質量都接近土星，繞一圈要 229 天。",
      "lhs-1140-b":
        "寬度是地球的 1.7 倍，密度卻比岩石行星該有的低，可能含有大量的水。韋伯太空望遠鏡的<webb>觀測不支持它有富含氫的大氣</webb>。2026 年有團隊說<helium>看到氦氣從它的大氣散逸</helium>，但<doubt>韋伯在其他時間的觀測都沒有看到</doubt>；截至 {{date}}，還不確定它有沒有大氣。",
      "toi-700-e":
        "只比地球小一點。它和旁邊較大的 TOI-700 d，<tess>兩顆的溫度都可能適合液態水</tess>，前提是有合適的大氣。",
      "wasp-12-b":
        "離恆星太近，一年只有 26 小時，而且<decay>正慢慢往恆星靠近</decay>。哈伯太空望遠鏡發現它幾乎不反光，<hubble>像柏油一樣黑</hubble>。",
    },
  },
  faq: {
    title: "常見問題",
    find: {
      question: "系外行星是怎麼找到的？",
      answer:
        "大多是看恆星有沒有定期變暗。行星從恆星前面經過時會擋住一點光，這叫做<transit>凌日法</transit>，資料庫裡大約四分之三的行星是這樣找到的。大約五分之一則是用<wobble>徑向速度法</wobble>：行星會拉著恆星輕輕擺動，恆星的光也跟著改變。直接拍到的很少。",
    },
    candidates: {
      question: "「候選」和「已確認」差在哪裡？",
      answer:
        "候選行星是看起來很像、但還沒證實的訊號，有些後來發現是別的東西造成的。要再用其他望遠鏡觀測，<nasa>證實之後才算已確認</nasa>。還有幾千顆候選行星在排隊，所以不同網站寫的數字會差很多；這一頁只列已確認的。",
    },
    second: {
      question: "有第二個地球嗎？",
      answer:
        "截至 {{date}}，還沒有找到。有幾顆行星的大小和接收到的星光接近地球，但不知道它們有沒有大氣或水。韋伯太空望遠鏡觀測過其中的 <webb>TRAPPIST-1 e</webb>，還沒有找到確定的大氣。",
    },
    travel: {
      question: "我們去得了系外行星嗎？",
      answer:
        "以現在的技術去不了。最近的比鄰星 b <nasa>離地球約 4 光年</nasa>，連光都要走四年多。<voyager>航海家一號</voyager>每秒約飛 17 公里，照這個速度大約要 7 萬 5 千年。",
    },
    names: {
      question: "系外行星的名字為什麼這麼奇怪？",
      answer:
        "因為多半直接用恆星的編號。前半是找到行星的望遠鏡，或收錄恆星的星表，加上號碼；後面的小寫字母是<naming>發現的順序，從 b 開始</naming>。例如 HD 189733 b，是在 HD 星表第 189733 號恆星旁找到的第一顆行星。有些行星另外有正式的名字，像飛馬座 51 b 叫做 Dimidium。",
    },
  },
  sources: {
    title: "資料來源",
    data: "行星資料取自 <archive>NASA 系外行星資料庫</archive>的 <composite>Planetary Systems Composite Parameters</composite>，取得日期是 {{date}}。資料庫為每顆行星整理出一組最完整的數值，因此各項可能來自不同的研究。GJ 411 等 5 顆的距離欄和同一份資料的視差不符，這裡改用視差換算；Luhman 16 b 在資料庫沒有距離，以<luhman>2024 年的視差測量</luhman>補上。",
    estimates:
      "沒有測量過的大小，多半是資料庫依<calculation>質量與大小的統計關係</calculation>推估的；直接拍到的行星，則是研究者用模型推算的。太陽系行星的大小取自 <nssdc>NASA 行星資料表</nssdc>。恆星的顏色依溫度畫出，只是近似。",
    acknowledgement: "資料庫要求註明的致謝文字：",
  },
};
