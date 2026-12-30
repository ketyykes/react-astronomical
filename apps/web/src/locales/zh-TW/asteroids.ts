export default {
  meta: {
    title: "小行星會撞地球嗎？近地小行星與阿波菲斯 2029",
    description:
      "未來 60 天有哪些近地小行星接近地球、有多近、有多大，和月球的距離比一比。也說明阿波菲斯 2029 年 4 月 13 日會從多近的地方掠過、台灣什麼時候看得到，以及為什麼不會撞上地球。",
  },
  name: "近地小行星",
  title: "小行星會撞地球嗎？",
  answer: {
    clear: "這份名單上的小行星都不會撞上地球。",
    // 誤差大到無法排除時才會用到
    unclear:
      "這份名單上，{{names}} 的軌道還不夠確定，最新的評估請看 <sentry>JPL 的撞擊風險表</sentry>。",
    othersClear: "其他的都不會撞上地球。",
    next: "下一顆是 {{name}}，{{when}}最接近，距離約 {{km}} 公里，是月球距離的 {{lunar}} 倍。",
    nextWide:
      "下一顆是 {{name}}，{{when}}最接近，距離在月球距離的 {{min}} 到 {{max}} 倍之間，軌道還不夠確定。",
    size: "估計寬 {{size}}，大約是{{object}}的大小。",
    empty: "未來 60 天，沒有已知的小行星會進入 10 倍月球距離以內。",
    missing:
      "現在暫時拿不到 JPL 的小行星名單，所以沒辦法告訴你下一顆是哪一顆。這不代表有危險。你可以直接看 <cneos>JPL 的列表</cneos>（英文），或過幾分鐘再來。",
    scope: "名單列出未來 60 天內，會進入 10 倍月球距離以內的已知小行星。",
    apophis: "看阿波菲斯 2029 年會有多近",
  },
  when: {
    exact: "{{date}} {{time}}（台灣時間）",
    approximate: "{{date}}約 {{time}}（台灣時間）",
    day: "約 {{date}}",
  },
  objects: {
    car: "一輛汽車",
    bus: "一輛公車",
    airliner: "一架波音 737 客機",
    footballField: "一座足球場",
    skyscraper: "一棟摩天大樓",
    mountain: "一座山",
  },
  units: {
    meters: "{{min}} 到 {{max}} 公尺",
    kilometers: "{{min}} 到 {{max}} 公里",
  },
  chart: {
    title: "與地球的距離，月球的距離是 1",
    earth: "地球",
    moon: "月球",
    separator: "，",
    value: "{{value}} 倍<unit>月球距離</unit>",
    range: "{{min}} 到 {{max}}",
    legend: "估計大小",
    sizes: {
      car: "汽車",
      bus: "公車",
      airliner: "客機",
      footballField: "足球場",
      skyscraper: "摩天大樓",
      mountain: "山",
    },
    caption:
      "愈靠近地球，刻度拉得愈開。橫線是距離的可能範圍，箭頭表示超出圖外。點一顆會跳到下面的資料。",
  },
  list: {
    title: "接下來會接近地球的小行星",
    note: "依時間排列，時刻是台灣時間。距離從地球中心算起。名稱連到 JPL 的資料頁（英文）。",
    day: "約 {{date}}",
    approximateTime: "約 {{time}}",
    withinDays: "前後 {{count}} 天",
    withinHours: "前後 {{count}} 小時",
    distance: "距離",
    lunar: "{{value}} 倍月球距離",
    km: "{{value}} 公里",
    range: "{{min}} 到 {{max}}",
    size: "估計大小",
    sizeUnknown: "還沒有資料",
    speed: "速度",
    speedValue: "每秒 {{value}} 公里",
    showInChart: "在圖上看 {{name}}",
  },
  large: {
    title: "2036 年以前，哪些大型小行星會靠近？",
    note: "2027 到 2036 年，寬度大約 140 公尺以上、離地球最近時在 2.6 倍月球距離以內的已知小行星。日期是台灣時間，誤差大的只寫範圍。{{date}}向 JPL 查詢。",
    next: "最快的一顆是 1999 AN10，台灣時間 2027年8月7日 15:10 最接近，和月球差不多遠，不會撞上地球。那時是白天，但當天晚上在台灣就看得到：依 <horizons>JPL 的星曆</horizons>，以台北來說，20:00 在東北東方，仰角 25 度，午夜幾乎在頭頂，亮度約 8 到 9 等。肉眼看不到，要用雙筒望遠鏡。它移動得很快，5 分鐘就走一個滿月的寬度，要用標出每個時刻位置的星圖才找得到。",
    name: "名稱",
    date: "日期",
    distance: "最近距離，月球的幾倍",
    size: "大小",
    lunar: "{{value}} 倍",
    about: "約 {{size}} 公尺",
    around: "約 {{date}}",
    apophis: "阿波菲斯",
  },
  apophis: {
    title: "阿波菲斯 2029 年會撞上地球嗎？",
    note: "阿波菲斯（Apophis）又稱毀神星，編號 99942，2004 年發現。",
    answer:
      "不會。阿波菲斯會在台灣時間 2029 年 4 月 14 日清晨（世界時 4 月 13 日）從離地面約 3.2 萬公里的地方通過，比同步衛星還近，然後飛走。",
    figure:
      "比例圖：阿波菲斯通過時離地球中心 3.8 萬公里，在同步衛星的軌道（4.2 萬公里）內側；月球在 38.4 萬公里外。",
    labels: {
      orbit: "同步衛星，離地面 3.6 萬公里",
      apophis: "阿波菲斯，離地面 3.2 萬公里",
      earth: "地球",
      moon: "月球",
    },
    caption: "地球、月球與距離都照比例畫，只有阿波菲斯放大了。",
    facts: {
      safe: {
        title: "為什麼不會撞上？",
        text: "2021 年 3 月，雷達把它的軌道測得更準。<nasa>NASA 據此排除了至少 100 年內撞上地球的可能</nasa>。2004 年剛發現時，曾估計 2029 年有 2.7% 的機會撞上，<esa>後來的觀測都排除了</esa>。",
      },
      when: {
        title: "什麼時候最近？",
        text: "台灣時間 2029 年 4 月 14 日早上 5:45，也就是世界時 13 日 21:45。<table>JPL 的掠過資料表</table>寫 21:46，是因為它用的 TDB 比世界時快 69 秒；誤差不到 1 分鐘。在表格的搜尋欄輸入 2029 就找得到。",
      },
      distance: {
        title: "有多近？",
        text: "離地球中心約 3.8 萬公里，<nasa>離地面約 3.2 萬公里</nasa>，是月球距離的十分之一。同步衛星離地面 3.6 萬公里。",
      },
      size: {
        title: "有多大？",
        text: "<nasa>NASA 估計約 340 公尺</nasa>，<esa>歐洲太空總署估計約 375 公尺</esa>，大約是台北 101 高度的七成。這麼大的小行星靠這麼近，<rare>幾千年才有一次</rare>。",
      },
      visible: {
        title: "哪裡看得到？",
        text: "<esa>歐洲和非洲的大部分地區，以及亞洲的一部分</esa>，在晴朗又夠暗的地方用肉眼就看得到。它最近的時候，台灣已經日出，它也在地平線下。但台灣在前幾個小時看得到：依 <horizons>JPL 的星曆</horizons>計算，4 月 14 日凌晨 1 點到 2 點半，它在西南方，高度從 36 度降到 19 度，亮度約 4 等，要到沒有光害的地方找。那晚是新月，沒有月光干擾。",
      },
      missions: {
        title: "誰會去看它？",
        text: "歐洲太空總署與日本合作的 <ramses>Ramses</ramses> 預定 2028 年春天發射，在它掠過地球前抵達，<assembly>2026 年 9 月組裝時已首次通電</assembly>。NASA 的 <apex>OSIRIS-APEX</apex> 已經在太空中，預定 2029 年 6 月抵達。",
      },
    },
  },
  faq: {
    title: "常見問題",
    impact: {
      question: "小行星會撞上地球嗎？",
      answer:
        "會，但大多很小，沒有危害。<facts>10 公尺的大約十年一次，140 公尺的大約兩萬年一次</facts>。NASA 說，<overview>已知大於 140 公尺的小行星，未來 100 年內都沒有明顯的機會撞上地球</overview>。還不能完全排除的，都公開在 <sentry>JPL 的撞擊風險表</sentry>。",
    },
    yr4: {
      question: "2024 YR4 會撞上地球或月球嗎？",
      answer:
        "都不會。它剛發現時，曾是近 20 年來最需要注意的小行星。<esa>撞上地球的機會很快就排除了，但還留著約 4% 的機會在 2032 年 12 月 22 日撞上月球</esa>。2026 年 3 月，<nasa>NASA 用韋伯太空望遠鏡的觀測把這個機會也排除了</nasa>。",
    },
    danger: {
      question: "多大的小行星才危險？",
      answer:
        "大約 50 公尺以上。<facts>50 公尺的能摧毀一個地區，1 公里的會影響全球</facts>。<burn>不到 25 公尺的多半在大氣層裡燒毀</burn>，但震波仍可能傷人：<chelyabinsk>2013 年在俄羅斯車里雅賓斯克上空爆炸的那顆像房子一樣大</chelyabinsk>，震碎玻璃，有數百人受傷。",
    },
    discovery: {
      question: "小行星是怎麼發現的？",
      answer:
        "靠望遠鏡重複拍同一片天空。<search>每隔幾分鐘拍一張，比對後位置改變的就可能是小行星</search>。從太陽方向來的會被陽光蓋過，NASA 的 <surveyor>NEO Surveyor 太空望遠鏡</surveyor>能補上這個缺口，最快 2027 年 9 月發射。",
    },
    names: {
      question: "2026 YP2 這種名字是什麼意思？",
      answer:
        "是發現的時間與順序。2026 是年份，Y 是 12 月下半月，P2 是那半個月的第 65 顆。<mpc>第二個字母依序排，25 個用完就從頭再排，後面加上數字</mpc>。阿波菲斯剛發現時叫 2004 MN4，<named>後來才由發現者提議名字</named>。",
    },
  },
  sources: {
    title: "資料來源與限制",
    list: "名單來自 <cad>NASA 噴射推進實驗室（JPL）的掠過資料</cad>。",
    updated: "這份名單在 {{date}} {{time}}（台灣時間）取得，最多約每 12 小時更新一次。",
    limits:
      "剛發現的小行星觀測還不多，時刻與距離之後可能會改，也隨時會有新發現的加進來。標示的範圍是 3 個標準差。軌道很不確定的小行星可能不在這份名單裡；有撞擊可能的，請看 <sentry>JPL 的撞擊風險表</sentry>。",
    time: "JPL 的時刻使用 TDB，比世界時快約 69 秒。本站已經換算，所以會和 JPL 的網頁差 1 分鐘左右。",
    size: "60 天名單的大小由亮度推估，<size>假設表面反射 5% 到 25% 的陽光</size>，不是測量的結果。",
  },
};
