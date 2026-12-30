/**
 * 台灣的觀星地點，由北到南。每一個都有政府機關或天文館明寫適合觀星的頁面（sourceUrl），
 * officialUrl 是管理單位或政府觀光網的頁面，開放時間與管制都以它為準，這裡不寫。座標取自觀光署的景點資料與玉山國家公園的地圖
 */
export const STARGAZING_SPOTS = [
  {
    id: "qingtiangang",
    latitude: 25.167,
    longitude: 121.574,
    elevation: 770,
    sourceUrl: "https://www.cwa.gov.tw/V8/C/L/StarView/StarView.html?PID=F023",
    officialUrl: "https://www.ymsnp.gov.tw/ch/trailopen/road-and-trail-opening-information",
  },
  {
    id: "lalashan",
    latitude: 24.703,
    longitude: 121.423,
    elevation: null,
    sourceUrl: "https://travel.tycg.gov.tw/lalashan-dark-sky/",
    officialUrl: "https://recreation.forest.gov.tw/forest/RA?typ_id=0200005",
  },
  {
    id: "taipingshan",
    latitude: 24.498,
    longitude: 121.535,
    elevation: null,
    sourceUrl: "https://www.cwa.gov.tw/V8/C/L/StarView/StarView.html?PID=F001",
    officialUrl: "https://tps.forest.gov.tw/TPSWeb/wSite/ct?xItem=2995&ctNode=227&mp=1",
  },
  {
    id: "hill-134",
    latitude: 24.446,
    longitude: 118.4,
    elevation: null,
    sourceUrl:
      "https://www.kinmen.gov.tw/News_Content2.aspx?n=98E3CA7358C89100&sms=BF7D6D478B935644&s=0B6D4B3AEF4A8E64",
    officialUrl: "https://www.kinmen.gov.tw/News.aspx?n=1BC6B0D9638A6EE2&sms=A2C62D68901B977C",
  },
  {
    id: "dasyueshan",
    latitude: 24.256,
    longitude: 121.008,
    elevation: null,
    sourceUrl: "https://recreation.forest.gov.tw/Trail/RT?tr_id=049",
    officialUrl: "https://recreation.forest.gov.tw/Forest/RA?typ_id=0300003",
  },
  {
    id: "fushoushan",
    latitude: 24.245,
    longitude: 121.246,
    elevation: null,
    sourceUrl: "https://www.cwa.gov.tw/V8/C/L/StarView/StarView.html?PID=F020",
    officialUrl: "https://fushoushan.com.tw/Outer/QuestionAns",
  },
  {
    id: "xiaofengkou",
    latitude: 24.162,
    longitude: 121.288,
    elevation: 3002,
    sourceUrl: "https://www.cwa.gov.tw/V8/C/L/StarView/StarView.html?PID=F002",
    officialUrl: "https://www.taroko.gov.tw/ch/trailopen/road-and-trail-openings",
  },
  {
    id: "yuanfeng",
    latitude: 24.118,
    longitude: 121.237,
    elevation: 2756,
    sourceUrl: "https://www.cwa.gov.tw/V8/C/L/StarView/StarView.html?PID=F003",
    officialUrl: "https://recreation.forest.gov.tw/Forest/RA?typ_id=0300004",
  },
  {
    id: "ogasawara",
    latitude: 23.506,
    longitude: 120.824,
    elevation: 2488,
    sourceUrl: "https://www.ali-nsa.net/zh-tw/attractions/detail/167",
    officialUrl: "https://recreation.forest.gov.tw/Forest/RA?typ_id=0500001",
  },
  {
    id: "tataka",
    latitude: 23.488,
    longitude: 120.892,
    elevation: 2610,
    sourceUrl:
      "https://www.ysnp.gov.tw/Announcement/C001000?ID=5bc828a0-27cb-4402-b7b0-eb2c403f22da&PageType=1",
    officialUrl:
      "https://www.ysnp.gov.tw/RecreationArea/1fbfec62-e8ce-4916-a902-a6c28c9dd33e?Tab=2",
  },
  {
    id: "qimei",
    latitude: 23.22,
    longitude: 119.447,
    elevation: null,
    sourceUrl:
      "https://www.penghu-nsa.gov.tw/ActivitiesDetailC001210.aspx?Cond=cd229566-b6fc-4892-889c-4cd84ba231a2",
    officialUrl: "https://www.taiwan.net.tw/m1.aspx?sNo=0001125&id=A12-00278",
  },
  {
    id: "sanxiantai",
    latitude: 23.123,
    longitude: 121.407,
    elevation: null,
    sourceUrl: "https://tour.taitung.gov.tw/zh-tw/attraction/details/333",
    officialUrl: "https://tour.taitung.gov.tw/zh-tw/attraction/details/333",
  },
  {
    id: "dapochi",
    latitude: 23.12,
    longitude: 121.225,
    elevation: null,
    sourceUrl: "https://tour.taitung.gov.tw/zh-tw/experience/starry-taitung",
    officialUrl: "https://tour.taitung.gov.tw/zh-tw/attraction/details/252",
  },
  {
    id: "nanying",
    latitude: 23.118,
    longitude: 120.392,
    elevation: null,
    sourceUrl: "https://taea.tn.edu.tw/faq/detail/4EF2CC23-2BC2-42EB-8329-C8A6D821BDC9",
    officialUrl: "https://taea.tn.edu.tw/main",
  },
  {
    id: "fanchuanbi",
    latitude: 22.635,
    longitude: 121.507,
    elevation: 30,
    sourceUrl: "https://tour.taitung.gov.tw/zh-tw/experience/starry-taitung",
    officialUrl: "https://tour.taitung.gov.tw/zh-tw/attraction/details/366",
  },
  {
    id: "longpan",
    latitude: 21.927,
    longitude: 120.848,
    elevation: null,
    sourceUrl: "https://www.cwa.gov.tw/V8/C/L/StarView/StarView.html?PID=F006",
    officialUrl: "https://www.taiwan.net.tw/m1.aspx?sNo=0001016&id=A12-00502",
  },
] as const satisfies {
  id: string;
  latitude: number;
  longitude: number;
  // 公尺；官方頁面沒有寫的為 null
  elevation: number | null;
  sourceUrl: string;
  officialUrl: string;
}[];

export type StargazingSpot = (typeof STARGAZING_SPOTS)[number];
export type StargazingSpotId = StargazingSpot["id"];
