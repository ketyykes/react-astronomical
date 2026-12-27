import type {
  LunarEclipse,
  LunarEclipseKind,
  SolarEclipseKind,
} from "@/lib/astronomy/eclipse-catalog-builder";

export default {
  meta: {
    title: "日食與月食時間表｜下一次看得到的日食、月食",
    description:
      "未來 10 年每一次日食與月食的日期、類型與可見情形。選擇台北、香港、東京、倫敦、紐約等城市，直接查到下一次看得到的是哪一天、會遮住多少。",
  },
  title: "日食與月食",
  solar: {
    total: "日全食",
    annular: "日環食",
    hybrid: "全環食",
    partial: "日偏食",
  },
  lunar: {
    total: "月全食",
    partial: "月偏食",
    penumbral: "半影月食",
  },
  contacts: {
    penumbralBegin: "半影食始",
    partialBegin: "初虧",
    totalBegin: "食既",
    peak: "食甚",
    totalEnd: "生光",
    partialEnd: "復圓",
    penumbralEnd: "半影食終",
  },
  answer: {
    solar: "{{city}}下一次看得到的日食是 <event>{{date}}的{{kind}}</event>，{{detail}}。",
    solarNone: "到 2050 年為止，{{city}}都看不到日食。",
    solarDetail: {
      total: "食甚在 {{time}}，太陽會完全被遮住約 {{duration}}",
      annular: "食甚在 {{time}}，環食持續約 {{duration}}，太陽約有 {{percent}}% 被遮住",
      partial: "食甚在 {{time}}，太陽約有 {{percent}}% 被遮住",
      atSunrise: "{{time}} 日出時遮得最多，太陽約有 {{percent}}% 被遮住",
      atSunset: "{{time}} 日落時遮得最多，太陽約有 {{percent}}% 被遮住",
    },
    solarElsewhere: {
      total: "同一次日食，其他地區看得到日全食。",
      annular: "同一次日食，其他地區看得到日環食。",
      hybrid: "這次是全環食，其他地區看得到日全食或日環食。",
    },
    lunar: "{{city}}下一次看得到的月食是 <event>{{date}}的{{kind}}</event>，{{detail}}。",
    lunarNone: "到 2050 年為止，{{city}}都看不到月全食或月偏食。",
    lunarDetail: {
      total: "食甚在 {{time}}，月亮會完全進入地球本影約 {{duration}}",
      totalCut: "看得到的時段是 {{begin}} 到 {{end}}，其中約 {{duration}} 是全食",
      totalMissed: "但全食時月亮在地平線下，只看得到 {{begin}} 到 {{end}} 的偏食",
      partial: "食甚在 {{time}}，月面約有 {{percent}}% 進入地球本影",
      partialCut: "但食甚時月亮在地平線下，看得到的時段是 {{begin}} 到 {{end}}",
    },
    penumbralNote: "半影月食只讓月面稍微變暗，肉眼幾乎看不出來，因此不算在看得到的月食裡。",
    minutes: "{{minutes}} 分鐘",
    minutesSeconds: "{{minutes}} 分 {{seconds}} 秒",
  },
  list: {
    title: "未來 10 年的日食與月食",
    note: "以{{city}}當地日期表示。遮住的比例是指面積，只計算太陽在地平線上的時候。",
    filterLabel: "篩選列表",
    showAll: "全部顯示",
    showVisible: "只顯示看得到的",
    visibility: {
      total: "看得到全食",
      annular: "看得到環食",
      partial: "看得到偏食，遮住 {{percent}}%",
      all: "看得到全程",
      part: "看得到一部分",
      faint: "肉眼難以察覺",
      none: "看不到",
    },
  },
  faq: {
    title: "常見問題",
    safety: {
      question: "日食可以直接用眼睛看嗎？",
      answer:
        "日食不可以直接用眼睛看，只有日全食中太陽完全被遮住的那幾分鐘例外。看日偏食、日環食，或日全食的其他階段，都要戴符合 ISO 12312-2 標準的日食眼鏡；一般太陽眼鏡和底片擋不住會傷害視網膜的光。也不要戴著日食眼鏡看望遠鏡或相機，這些器材的鏡頭前端要另外裝太陽濾鏡。詳細做法見 <nasa>NASA 的日食安全說明（英文）</nasa>。",
    },
    kinds: {
      question: "日全食、日環食、日偏食差在哪？",
      answer:
        "三者的差別在月亮遮住太陽多少：日全食完全遮住，日環食在外圍留下一圈光環，日偏食只遮住一部分。月亮離地球較近時，看起來比太陽大，能形成日全食；較遠時看起來比較小，就成了日環食。只有一條狹長地帶看得到全食或環食，兩側的廣大地區看到的都是偏食。全環食是同一次日食中，有些地方看到全食，有些地方看到環食。",
    },
    frequency: {
      question: "為什麼不是每個月都有日食？",
      answer:
        "不是每個月都有日食，因為月球軌道相對地球軌道傾斜約 5 度，大多數新月時，月亮的影子會從地球上方或下方掠過。要等新月剛好落在兩個軌道面的交點附近，影子才會掃過地球，這樣的時機大約每半年一次。因此全球每年有 2 到 5 次日食，但同一個地方不一定看得到。月食也是同樣的道理，只是發生在滿月。",
    },
  },
} satisfies {
  solar: Record<SolarEclipseKind, string>;
  lunar: Record<LunarEclipseKind, string>;
  contacts: Record<"peak" | keyof LunarEclipse["contacts"], string>;
  [key: string]: unknown;
};
