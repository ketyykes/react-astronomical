import type { BirthdayStarId } from "@/lib/astronomy/birthday-stars";

import sky from "./sky";

const { sirius, procyon, altair, vega, pollux, arcturus, capella, aldebaran, regulus } = sky.stars;

export default {
  meta: {
    title: "你出生那晚的星空｜查生日當晚的星圖與行星年齡",
    description:
      "輸入生日和出生城市，看那晚的星圖、月相與行星，算出你在火星、木星等七顆行星上幾歲，再找出星光大約在你出生後不久出發的生日星。",
    // 有輸入生日時使用
    resultTitle: "{{date}}，{{city}}的星空",
    resultDescription:
      "{{date}}那晚，{{city}}的星圖、月相與看得到的行星，還有在其他行星上的年齡和生日星。",
  },
  name: "生日星空",
  title: "你出生那晚的星空",
  resultTitle: "<part>{{date}}，</part><part>{{city}}的星空</part>",
  intro: "選好生日和出生的城市，就能看到那晚天上有什麼，還有你在其他行星上幾歲。",
  preview: {
    chart: { title: "那晚的星圖", text: "晚上 9 點抬頭看到的星星、月亮和行星。" },
    ages: { title: "其他行星上的年齡", text: "在水星上可能早就破百歲，在海王星上連 1 歲都不到。" },
    star: { title: "你的生日星", text: "有一顆星，現在傳到地球的光，是在你出生後不久出發的。" },
  },
  form: {
    another: "換一個生日",
    date: "生日",
    city: "出生城市",
    submit: "看那晚的星空",
    // 鍵值是生日的問題種類；沒有填寫也算 malformed
    errors: {
      malformed: "請填寫完整的日期，可以選 {{first}}到 {{last}}。",
      nonexistent: "沒有這一天，請再檢查一次。可以選 {{first}}到 {{last}}。",
      tooEarly: "最早只能查到 {{first}}，最晚是 {{last}}。",
      future: "這一天還沒到。可以選 {{first}}到 {{last}}。",
    },
  },
  historyLink: "看 {{date}}發生過哪些太空大事",
  summary: {
    moment: "這是 {{date}}{{weekday}} {{time}} 的星空。",
    lateDarkness: "晚上 9 點天還沒暗，所以畫的是剛天黑的時候。",
    twilight: "這一晚不會全黑，天空仍有微光。",
    moon: "月相是{{phase}}，月面有 {{percent}}% 被照亮。",
    planets: "這一晚看得到{{planets}}。",
    noPlanets: "這一晚沒有容易看到的行星。",
    sun: "這一天，太陽在<constellation>{{name}}</constellation>的範圍裡。這是天文學的星座，日期和占星的星座不同。",
  },
  chart: {
    label: "{{city}} {{date}} {{time}} 的星圖",
    caption: "{{date}} {{time}} 的星空。",
  },
  share: {
    copy: "複製連結",
    copied: "已複製",
    failed: "複製失敗，請從網址列複製",
    note: "連結裡有這個生日，拿到連結的人都看得到。",
  },
  ages: {
    title: "你在其他行星上幾歲",
    note_one:
      "在地球上是 {{count}} 歲。行星繞太陽一圈算 1 歲，繞得愈快，年紀就愈大。粗線依年齡的比例畫出。",
    note_other:
      "在地球上是 {{count}} 歲。行星繞太陽一圈算 1 歲，繞得愈快，年紀就愈大。粗線依年齡的比例畫出。",
    value: "{{years}} <unit>歲</unit>",
    lessThan: "<{{years}}",
    nextBirthday: "下一次生日",
  },
  star: {
    title: "你的生日星",
    note: "光走 1 年的距離是 1 光年。在{{city}}看得到的星裡，距離的光年數不超過年齡、又最接近的那顆，就是生日星。",
    noteTraveling:
      "光走 1 年的距離是 1 光年。年齡要超過在{{city}}看得到的恆星的光年數，才會有生日星；在那之前，先看其中最近的這顆。",
    arrived_one:
      "{{star}}離我們約 {{distance}} 光年。現在傳到地球的星光，大約在 {{year}} 年出發，那時你大約 {{count}} 歲。",
    arrived_other:
      "{{star}}離我們約 {{distance}} 光年。現在傳到地球的星光，大約在 {{year}} 年出發，那時你大約 {{count}} 歲。",
    arrivedAtBirth:
      "{{star}}離我們約 {{distance}} 光年。現在傳到地球的星光，大約在 {{year}} 年出發，那時你剛出生不久。",
    traveling:
      "在{{city}}容易看到的星星裡，{{star}}離我們最近，約 {{distance}} 光年。你出生時從那裡出發的星光還在路上，大約再 {{years}} 年才會到。",
    accuracy:
      "距離是測量出來的，會有誤差，所以年份和歲數都是大約。今晚看不看得到{{star}}，要看季節和天氣。",
    path: {
      birth: "{{year}} 年出生",
      today: "今天",
      departure: "{{year}} 年，星光出發",
      earth: "地球",
      progress: "出生時的星光走到這裡",
    },
  },
  stars: {
    sirius,
    procyon,
    altair,
    vega,
    pollux,
    arcturus,
    capella,
    aldebaran,
    regulus,
    "alpha-centauri": "南門二",
    "epsilon-eridani": "天苑四",
    "tau-ceti": "天倉五",
    "eta-cassiopeiae": "王良三",
    "delta-pavonis": "孔雀六",
    "beta-hydri": "蛇尾一",
    "pi3-orionis": "參旗六",
    "mu-herculis": "九河",
    "delta-eridani": "天苑三",
    denebola: "五帝座一",
    porrima: "東上相",
    "beta-trianguli-australis": "三角形二",
    alshain: "河鼓一",
    // 只有一個字，單獨出現時看不出是星名
    rasalhague: "候（蛇夫座 α 星）",
    castor: "北河二",
    caph: "王良一",
    zosma: "西上相",
    "epsilon-scorpii": "尾宿二",
    "epsilon-cygni": "天津九",
    alphecca: "貫索四",
    "kaus-borealis": "斗宿二",
    alioth: "玉衡",
    ankaa: "火鳥六",
    cursa: "玉井三",
    "theta-pegasi": "危宿二",
    alpheratz: "壁宿二",
    ruchbah: "閣道三",
    alnair: "鶴一",
    alkaid: "搖光",
    algedi: "牛宿二",
    alhena: "井宿三",
    "cor-caroli": "常陳一",
    "tau-sagittarii": "斗宿五",
    dubhe: "天樞",
  } satisfies Record<BirthdayStarId, string>,
  faq: {
    title: "常見問題",
    ages: {
      question: "行星上的年齡怎麼算？",
      answer:
        "把出生到今天的天數，除以那顆行星繞太陽一圈的天數，就是在那裡的年齡。離太陽愈近的行星繞得愈快：水星一圈<mercury>約 88 天</mercury>，海王星要<neptune>約 60,189 天</neptune>，也就是大約 165 年，所以還沒有人在海王星上活到 1 歲。",
    },
    sunSign: {
      question: "為什麼太陽所在的星座和占星說的不一樣？",
      answer:
        "因為兩邊的分法不同。占星把太陽一年走過的路平均分成 12 等分；天文學的星座有大有小，太陽一年會經過 13 個，<ophiuchus>多出來的是蛇夫座</ophiuchus>。而且地球的自轉軸會<precession>慢慢擺動，約 26,000 年一圈</precession>，兩千多年下來，同一天的太陽位置已經差了大約一個星座。",
    },
    starlight: {
      question: "為什麼說星光來自過去？",
      answer:
        "因為光走到地球需要時間。織女星離我們約 25 光年，現在看到的就是它大約 25 年前的樣子。<past>連太陽也一樣</past>，我們看到的是它約 8 分鐘前的樣子。",
    },
  },
  sources: {
    title: "資料來源與限制",
    sky: "星圖、月相與行星由 <engine>Astronomy Engine</engine> 計算，沒有考慮當時的天氣、光害與地形，所以那晚不一定真的看得到。",
    periods: "公轉週期採用 <nasa>NASA 的行星資料表</nasa>裡的恆星週期。",
    stars:
      "恆星距離取自 <hyg>HYG 4.1 星表</hyg>（<license>CC BY-SA 4.0</license>），由本站挑選肉眼看得到、有名稱的星，並換算成光年。",
  },
};
