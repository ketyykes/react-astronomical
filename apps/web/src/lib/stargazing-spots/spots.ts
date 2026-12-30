/**
 * 台灣的觀星地點，由北到南。每一個都有政府機關或天文館明寫適合觀星的頁面（sourceUrl），
 * noticeUrl 是開放時間、管制或公告的頁面。座標取自觀光署的景點資料與玉山國家公園的地圖。
 * access 為 limited 的，晚上要住宿、只有特定日子開放，或還沒有確認能不能進入。
 * alert 是有期限的公告，過了 until（含當天）就不再顯示；limitsAccess 表示這段期間晚上可能進不去
 */
export const STARGAZING_SPOTS = [
  {
    id: "qingtiangang",
    latitude: 25.167,
    longitude: 121.574,
    elevation: 770,
    access: "open",
    sourceUrl: "https://www.cwa.gov.tw/V8/C/L/StarView/StarView.html?PID=F023",
    noticeUrl: "https://www.travel.taipei/en/attraction/details/607",
  },
  {
    id: "lalashan",
    latitude: 24.703,
    longitude: 121.423,
    elevation: null,
    access: "open",
    sourceUrl: "https://travel.tycg.gov.tw/lalashan-dark-sky/",
    noticeUrl: "https://recreation.forest.gov.tw/forest/RA?typ_id=0200005",
    alert: { until: "2027-03-05", limitsAccess: false },
  },
  {
    id: "taipingshan",
    latitude: 24.498,
    longitude: 121.535,
    elevation: null,
    access: "limited",
    sourceUrl: "https://www.cwa.gov.tw/V8/C/L/StarView/StarView.html?PID=F001",
    noticeUrl: "https://tps.forest.gov.tw/TPSWeb/wSite/ct?xItem=2995&ctNode=227&mp=1",
  },
  {
    id: "hill-134",
    latitude: 24.446,
    longitude: 118.4,
    elevation: null,
    access: "limited",
    sourceUrl:
      "https://www.kinmen.gov.tw/News_Content2.aspx?n=98E3CA7358C89100&sms=BF7D6D478B935644&s=0B6D4B3AEF4A8E64",
    noticeUrl:
      "https://media.taiwan.net.tw/zh-tw/portal/travel/details/attraction_371020000a_001962",
  },
  {
    id: "dasyueshan",
    latitude: 24.256,
    longitude: 121.008,
    elevation: null,
    access: "limited",
    sourceUrl: "https://recreation.forest.gov.tw/Trail/RT?tr_id=049",
    noticeUrl: "https://recreation.forest.gov.tw/Forest/RA?typ_id=0300003",
  },
  {
    id: "fushoushan",
    latitude: 24.245,
    longitude: 121.246,
    elevation: null,
    access: "limited",
    sourceUrl: "https://www.cwa.gov.tw/V8/C/L/StarView/StarView.html?PID=F020",
    noticeUrl: "https://fushoushan.com.tw/Outer/QuestionAns",
  },
  {
    id: "xiaofengkou",
    latitude: 24.162,
    longitude: 121.288,
    elevation: 3002,
    access: "open",
    sourceUrl: "https://www.cwa.gov.tw/V8/C/L/StarView/StarView.html?PID=F002",
    noticeUrl: "https://168.thb.gov.tw/",
    alert: { until: "2027-03-01", limitsAccess: true },
  },
  {
    id: "yuanfeng",
    latitude: 24.118,
    longitude: 121.237,
    elevation: 2756,
    access: "open",
    sourceUrl: "https://www.cwa.gov.tw/V8/C/L/StarView/StarView.html?PID=F003",
    noticeUrl: "https://168.thb.gov.tw/",
    alert: { until: "2027-03-01", limitsAccess: true },
  },
  {
    id: "ogasawara",
    latitude: 23.506,
    longitude: 120.824,
    elevation: 2488,
    access: "open",
    sourceUrl: "https://www.ali-nsa.net/zh-tw/attractions/detail/167",
    noticeUrl: "https://recreation.forest.gov.tw/Forest/RA?typ_id=0500001",
  },
  {
    id: "tataka",
    latitude: 23.488,
    longitude: 120.892,
    elevation: 2610,
    access: "open",
    sourceUrl:
      "https://www.ysnp.gov.tw/Announcement/C001000?ID=5bc828a0-27cb-4402-b7b0-eb2c403f22da&PageType=1",
    noticeUrl: "https://www.ysnp.gov.tw/RecreationArea/1fbfec62-e8ce-4916-a902-a6c28c9dd33e?Tab=2",
  },
  {
    id: "qimei",
    latitude: 23.22,
    longitude: 119.447,
    elevation: null,
    access: "limited",
    sourceUrl:
      "https://www.penghu-nsa.gov.tw/ActivitiesDetailC001210.aspx?Cond=cd229566-b6fc-4892-889c-4cd84ba231a2",
    noticeUrl: "https://www.taiwan.net.tw/m1.aspx?sNo=0001125&id=A12-00278",
  },
  {
    id: "sanxiantai",
    latitude: 23.123,
    longitude: 121.407,
    elevation: null,
    access: "open",
    sourceUrl: "https://tour.taitung.gov.tw/zh-tw/attraction/details/333",
    noticeUrl: "https://tour.taitung.gov.tw/zh-tw/attraction/details/333",
    alert: { until: "2027-12-31", limitsAccess: false },
  },
  {
    id: "dapochi",
    latitude: 23.12,
    longitude: 121.225,
    elevation: null,
    access: "open",
    sourceUrl: "https://tour.taitung.gov.tw/zh-tw/experience/starry-taitung",
    noticeUrl: "https://tour.taitung.gov.tw/zh-tw/attraction/details/252",
  },
  {
    id: "nanying",
    latitude: 23.118,
    longitude: 120.392,
    elevation: null,
    access: "limited",
    sourceUrl: "https://taea.tn.edu.tw/faq/detail/4EF2CC23-2BC2-42EB-8329-C8A6D821BDC9",
    noticeUrl: "https://taea.tn.edu.tw/main",
  },
  {
    id: "fanchuanbi",
    latitude: 22.635,
    longitude: 121.507,
    elevation: 30,
    access: "open",
    sourceUrl: "https://tour.taitung.gov.tw/zh-tw/experience/starry-taitung",
    noticeUrl: "https://tour.taitung.gov.tw/zh-tw/attraction/details/366",
  },
  {
    id: "longpan",
    latitude: 21.927,
    longitude: 120.848,
    elevation: null,
    access: "open",
    sourceUrl: "https://www.cwa.gov.tw/V8/C/L/StarView/StarView.html?PID=F006",
    noticeUrl: "https://www.taiwan.net.tw/m1.aspx?sNo=0001016&id=A12-00502",
  },
] as const satisfies {
  id: string;
  latitude: number;
  longitude: number;
  // 公尺；官方頁面沒有寫的為 null
  elevation: number | null;
  access: "open" | "limited";
  sourceUrl: string;
  noticeUrl: string;
  alert?: { until: string; limitsAccess: boolean };
}[];

export type StargazingSpot = (typeof STARGAZING_SPOTS)[number];
export type StargazingSpotId = StargazingSpot["id"];
export type SpotAccess = StargazingSpot["access"];
/** 有期限公告的地點，文字在語系檔的 alerts */
export type AlertSpotId = Extract<StargazingSpot, { alert: unknown }>["id"];

export interface SpotStatus {
  access: SpotAccess;
  // 還在期限內的公告
  hasAlert: boolean;
}

/** 某一天（YYYY-MM-DD）的開放情形，算進還沒過期的公告 */
export function getSpotStatus(spot: StargazingSpot, date: string): SpotStatus {
  const alert = "alert" in spot && date <= spot.alert.until ? spot.alert : null;
  return {
    access: alert?.limitsAccess ? "limited" : spot.access,
    hasAlert: alert !== null,
  };
}

/** 最後一次查證開放與管制的日期 */
export const SPOTS_CHECKED_ON = "2026-12-30";
