import type { SpotNoticeId } from "@/lib/sun-spots/notices";
import type { LandmarkId, SunSpotId } from "@/lib/sun-spots/sun-spots";

export default {
  meta: {
    title: "台灣看日出日落的地點：幾點真的看得到太陽",
    description:
      "阿里山、合歡山、日月潭、墾丁、高美濕地等 23 個地點，算進前方的山，列出任何一天看得到太陽的時刻與方向，也可以查元旦。",
  },
  name: "看日出日落的地點",
  title: "台灣看日出、日落的地點",
  spots: {
    alishan: { name: "阿里山", place: "祝山觀日平台" },
    hehuanshan: { name: "合歡山", place: "主峰山頂" },
    wuling: { name: "武嶺", place: "瞭望臺" },
    yushan: { name: "玉山", place: "主峰山頂" },
    taipingshan: { name: "太平山", place: "太平山莊旁的觀景台" },
    "sun-moon-lake": { name: "日月潭", place: "朝霧碼頭" },
    erliao: { name: "二寮", place: "二寮觀日亭" },
    datunshan: { name: "大屯山", place: "助航站觀景台" },
    sandiaojiao: { name: "三貂角", place: "燈塔旁" },
    waiao: { name: "外澳", place: "車站前的沙灘" },
    qixingtan: { name: "七星潭", place: "海邊" },
    sanxiantai: { name: "三仙台", place: "遊憩區海邊" },
    taimali: { name: "太麻里", place: "千禧曙光紀念園區" },
    longpan: { name: "龍磐公園", place: "墾丁的草原邊緣" },
    ludao: { name: "綠島", place: "朝日溫泉" },
    lanyu: { name: "蘭嶼", place: "東清灣" },
    tamsui: { name: "淡水", place: "漁人碼頭情人橋" },
    gaomei: { name: "高美濕地", place: "木棧道入口" },
    eryanping: { name: "二延平步道", place: "步道約 1 公里處的觀景台" },
    anping: { name: "安平", place: "觀夕平台" },
    sizihwan: { name: "西子灣", place: "沙灘" },
    guanshan: { name: "關山", place: "恆春的山坡上" },
    penghu: { name: "澎湖", place: "觀音亭的西瀛虹橋" },
  } satisfies Record<SunSpotId, { name: string; place: string }>,
  landmarks: {
    yushan: "玉山主峰",
    "yushan-south": "玉山南峰",
    "yushan-north": "玉山北峰",
    jundashan: "郡大山",
    mabolasishan: "馬博拉斯山",
    "qilai-north": "奇萊北峰",
    "hehuan-east": "合歡東峰",
    shuishedashan: "水社大山",
    dajianshan: "大尖山",
    ganzhuowanshan: "干卓萬山",
    beinanzhushan: "卑南主山",
    chuyunshan: "出雲山",
    guanshan: "關山",
    qixingshan: "七星山",
    guishandao: "龜山島",
    ludao: "綠島",
    lanyu: "蘭嶼",
  } satisfies Record<LandmarkId, string>,
  // 封閉、管制與開放時間；short 列在清單，text 寫在專頁
  notices: {
    alishanTrain: {
      short: "觀日列車首班凌晨 2:50",
      text: "元旦的祝山觀日列車<official>去程首班凌晨 2:50 從阿里山車站發車，回程首班 7:15</official>。網路訂票到 12 月 31 日中午 12 點，當天下午 1 到 5 點在阿里山車站現場購票，剩下的車票元旦凌晨 2:20 起開賣。",
    },
    longpanNewYear: {
      short: "元旦清晨可能有交通管制",
      text: "元旦清晨有路跑和看日出的車潮，<official>台 26 線鵝鑾鼻到風吹砂路段可能管制</official>，出發前先查恆春警分局的公告。",
    },
    sandiaojiaoClosed: {
      short: "封閉，預計到 2027 年 8 月 1 日",
      text: "三貂角燈塔園區<official>從 2026 年 12 月 23 日封閉，預計到 2027 年 8 月 1 日</official>，包括停車場、廣場與極東觀景台步道，這段期間不能進去。",
    },
    hehuanSnow: {
      short: "結冰或積雪時，清晨可能封路",
      text: "2027 年 3 月 1 日以前，路面結冰或積雪時，<official>通常下午 5 點封路到隔天早上 7 點</official>，時間會調整，日出前可能上不了山；開放後也可能要加掛雪鏈。會不會封路，每天下午 3 點前公布。",
    },
    hehuanNewYear: {
      short: "1 月 1 到 4 日可能降雪",
      text: "公路局預告 <official>2027 年 1 月 1 日到 4 日，台 14 甲線高處可能降雪或結冰</official>，夜間可能封路，或只准加掛雪鏈的車通行。",
    },
    hehuanCarpool: {
      short: "假日 0 到 8 時高乘載管制",
      text: "台 14 甲線翠峰到大禹嶺，<official>每個週六、日和連假的 0 到 8 時原則上有高乘載管制</official>，自行開車要湊足人數才能通過。",
    },
    yushanPermit: {
      short: "要先申請才能上山",
      text: "玉山主峰<official>要先申請入園</official>才能上山，不能臨時前往。",
    },
    yushanSnow: {
      short: "3 月底前要有雪攀裝備",
      text: "2027 年 1 月 1 日到 3 月 31 日是雪季，<official>只受理有雪地經驗、帶齊雪攀裝備的隊伍</official>，單日往返暫停申請。",
    },
    taipingshanNewYear: {
      short: "元旦凌晨 3 點開園",
      text: "2027 年元旦<official>提早到凌晨 3 點開園</official>。",
    },
    taipingshanClosed: {
      short: "除夕休園",
      text: "太平山園區<official>除夕全天休園</official>。",
    },
    taipingshanHours: {
      short: "平日 6 點、假日與暑假 4 點開園",
      text: "太平山園區<official>平日 6 點、例假日與暑假 4 點開園</official>。開園沒多久就日出的日子，要前一晚住在園區裡才來得及。",
    },
    ludaoHours: {
      short: "朝日溫泉清晨不開放",
      text: "朝日溫泉<official>從 2026 年 12 月起下午 4 點才開園</official>，清晨不能進去。開放時間隨季節調整，出發前先查東管處的公告。",
    },
    sanxiantaiBridge: {
      short: "八拱橋封閉，岸邊看得到",
      text: "<official>八拱橋整修封閉到 2027 年底</official>，不能走到島上；這裡的時刻是從岸邊的遊憩區看，不受影響。",
    },
  } satisfies Record<SpotNoticeId, { short: string; text: string }>,
  controls: {
    label: "選擇日期",
    date: "查哪一天",
    previous: "前一天",
    next: "後一天",
    current: "下一次",
    submit: "查詢",
    newYear: "{{year}} 元旦",
  },
  // 選擇的日子；date 前面的空格是因為緊接在地名後面
  when: {
    today: "今天",
    tomorrow: "明天",
    date: " {{date}}",
    withDate: "{{when}}（{{date}}）",
  },
  list: {
    // 山上是海拔 1,000 公尺以上
    answer: "{{when}}最早看得到日出的，山上是{{high}}，{{highTime}}；平地是{{low}}，{{lowTime}}。",
    example:
      "這裡的時刻算進了前方的山，所以常比新聞寫的晚。例如阿里山要到 {{time}} 才看得到太陽，比平坦的地平線晚 {{minutes}} 分鐘。",
    sunrise: { title: "看日出", note: "{{date}}看得到太陽的時刻，由早到晚，都是台灣時間。" },
    sunset: { title: "看日落", note: "{{date}}最後看得到太陽的時刻，由早到晚，都是台灣時間。" },
    late: "被擋住，晚 {{minutes}} 分鐘",
    early: "被擋住，早 {{minutes}} 分鐘",
    highEarly: "站得高，早 {{minutes}} 分鐘",
    highLate: "站得高，晚 {{minutes}} 分鐘",
    similar: "和平地差不多",
    cloud: "雲量 {{cover}}%",
    noticeSeparator: "；",
    // 那時候雲最少的地點，依雲量分三種說法
    clouds: {
      item: "{{name}}（{{cover}}%）",
      separator: "、",
      clear: "那時候雲最少的是{{names}}，看得到太陽的機會很大。",
      mixed: "多數地點雲不少，最少的是{{names}}，看不看得到要碰運氣。",
      overcast: "有預報的地點都是陰天，可能看不到太陽。",
      cloudy: "多數地點是陰天，雲最少的是{{names}}，可能看不到太陽。",
    },
  },
  direction: "{{direction}}方 {{azimuth}} 度",
  spot: {
    meta: {
      sunrise: {
        title: "{{name}}日出時間：今天幾點看得到太陽",
        description:
          "從{{name}}的{{place}}看日出，算進前方的山，查任何一天幾點看得到太陽、從哪個方向出來，附一整年的時刻表與元旦日出。",
      },
      sunset: {
        title: "{{name}}日落時間：今天幾點日落",
        description:
          "從{{name}}的{{place}}看日落，查任何一天太陽幾點落下、從哪個方向落下，附一整年的時刻表。",
      },
    },
    title: {
      sunrise: "{{name}}{{when}}<wbr/>幾點看得到日出？",
      sunset: "{{name}}{{when}}<wbr/>幾點日落？",
    },
    sunrise: {
      label: "看得到太陽",
      blocked:
        "平坦的地平線 {{flat}} 就會日出，但前方的天際線有 {{altitude}} 度高，要再等 {{minutes}} 分鐘，太陽才會露出來。",
      high: "這裡海拔 {{elevation}} 公尺，看得比較遠，比平坦的地平線早 {{minutes}} 分鐘看到太陽。",
      similar: "和平坦的地平線幾乎同時日出，差不到 4 分鐘。",
      light: "天空從 {{time}} 左右開始亮，想看天色變化，要在那之前到。",
    },
    sunset: {
      label: "太陽落下",
      blocked:
        "平坦的地平線要到 {{flat}} 才日落，但前方的天際線有 {{altitude}} 度高，太陽早 {{minutes}} 分鐘就看不到了。",
      high: "這裡海拔 {{elevation}} 公尺，看得比較遠，比平坦的地平線晚 {{minutes}} 分鐘日落。",
      similar: "和平坦的地平線幾乎同時日落，差不到 4 分鐘。",
      light: "{{golden}} 起光線轉黃，日落後到 {{time}} 天色都還亮著。",
    },
    near: "{{direction}}方 {{azimuth}} 度，{{landmark}}旁邊",
    clouds: {
      clear: "預報那時候的雲量是 {{cover}}%，看得到太陽的機會很大。",
      mixed: "預報那時候的雲量是 {{cover}}%，看不看得到要碰運氣。",
      cloudy: "預報那時候的雲量是 {{cover}}%，可能看不到太陽。",
      updated: "雲量是 {{date}} {{time}} 更新的預報。",
      pending: "雲量預報要到大約兩天前才有。",
    },
    skyline: {
      label: "從{{place}}看過去的天際線。{{sun}}{{landmarks}}",
      sunrise: "太陽 {{time}} 從{{direction}}方 {{azimuth}} 度、仰角 {{altitude}} 度的地方出現。",
      sunset: "太陽 {{time}} 在{{direction}}方 {{azimuth}} 度、仰角 {{altitude}} 度的地方消失。",
      landmarks: "圖上標出{{names}}。",
      caption: "從{{place}}看過去的天際線，下方是方位。",
      hidden: "虛線是太陽被山擋住的那一段。",
      after: "太陽露出來之後，每 15 分鐘畫一個。",
      before: "太陽落下之前，每 15 分鐘畫一個。",
      flat: "平坦的地平線 {{time}}",
    },
    year: {
      sunrise: "{{name}} {{year}} 年的日出時刻",
      sunset: "{{name}} {{year}} 年的日落時刻",
      note: "看得到太陽的時刻，每個月列出三天。同一天在不同年份，多半只差 1 分鐘以內。",
      month: "月份",
      day: "{{day}} 日",
    },
    place: {
      title: "計算用的位置",
      text: "{{place}}，海拔 {{elevation}} 公尺，北緯 {{latitude}} 度、東經 {{longitude}} 度。",
      note: "前方有山或島時，換個位置，時刻就可能差好幾分鐘。",
      nearby: {
        wuling:
          "旁邊的停車場，兩端差很多：以 2027 年元旦來說，西南角大約 7:13 就看得到太陽，東北角要到 7:32 左右。",
        waiao:
          "往南走到外澳服務區前的沙灘，元旦前後龜山島就不會擋在日出的方向。以 2027 年元旦來說，那裡 6:37 就看得到太陽。",
      },
      train:
        "很多人搭小火車上祝山看日出。開車時間跟著日出調整，每天都不一樣，<train>林業鐵路每天下午 4 點半公告</train>隔天的班次；建議先訂票，假日很容易客滿。",
      all: "看所有地點",
    },
    adjacent: { label: "其他地點", previous: "上一個", next: "下一個" },
  },
  faq: {
    title: "常見問題",
    first: {
      question: "元旦在台灣哪裡最早看到日出？",
      answer:
        "<museum>依臺北天文館的計算</museum>，2027 年元旦全台灣最早的是花蓮的馬西山，海拔 3,443 公尺，6:28 日出，但不容易抵達。離島是蘭嶼的紅頭山，6:29。本島的平地是墾丁的龍磐公園，6:33。從高處往下看時，光線會彎曲得比較多，這裡也算了進去，所以玉山是 6:27；同樣的算法，馬西山也會早 1 分鐘左右。",
    },
    news: {
      question: "為什麼這裡的時刻比新聞寫的晚？",
      answer:
        "新聞引用的日出，多半只算進海拔，沒有算進前方的山。以 2027 年元旦的阿里山為例，<news>新聞寫 6:31</news>；但東邊有玉山擋著，<railway>林業鐵路預估祝山 7:05 才看得到太陽</railway>，和這裡算出的時刻相同。",
    },
    arrive: {
      question: "要提早多久到？",
      answer:
        "天空在平坦地平線的日出前 22 到 26 分鐘就會亮起來，也就是「第一道曙光」。想看天色變化，要在那之前到。前方有高山的地點，天亮之後還要等很久，例如日月潭的元旦，天亮後將近一個半小時才看得到太陽。",
    },
    safety: {
      question: "可以直接看剛升起的太陽嗎？",
      answer:
        "不要盯著看，尤其不要用沒有裝太陽濾鏡的望遠鏡、長鏡頭或觀景窗看太陽，<nasa>會立刻造成嚴重的眼睛傷害</nasa>。",
    },
  },
  sources: {
    title: "資料來源與限制",
    terrain:
      "天際線由 <dem>Copernicus DEM</dem> 的 30 公尺高程資料算出，計入地球曲率與大氣折射。以<railway>林業鐵路公布的祝山全年時刻表</railway>核對，每段日期取中間那天，約八成相差 2 分鐘以內，最多差 5 分鐘。",
    places:
      "地點的位置來自 <osm>OpenStreetMap</osm> 的貢獻者，山峰的位置來自 <wikidata>Wikidata</wikidata>。",
    clouds:
      "雲量預報來自<met>挪威氣象局（MET Norway）</met>（CC BY 4.0），是一大片天空的平均，看不出遠方海面上有沒有雲，也分不出雲在山頂的上面還是下面。",
    limits:
      "沒有算進 200 公尺內的樹與建築，也沒有考慮臨時的封路。封閉與管制資訊在 2026 年 12 月 30 日查證過，可能變動，也不一定齊全，出發前請再看當地的公告。",
    notice:
      "高程資料的授權聲明：Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. 依法或受委託負責 Copernicus 計畫的機構，對 Copernicus WorldDEM-30 的任何使用都不負任何責任。",
  },
};
