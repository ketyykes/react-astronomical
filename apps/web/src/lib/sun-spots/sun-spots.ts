/**
 * 台灣看日出或日落的地點。座標取自 OpenStreetMap 上的平台、步道或海灘；山區差幾十公尺，時刻就會差幾分鐘。
 * elevation 是公告的海拔（公尺），沒有寫的用高程資料；landmarks 是天際線上要標示的山，愈前面愈優先。
 * officialUrl 是管理單位或政府觀光網的頁面，封閉、管制與開放時間都以它為準，這裡不寫。
 * 新增或移動地點後，執行 scripts/generate-sun-horizons.ts 重新產生天際線
 */
export const SUN_SPOTS = [
  {
    id: "alishan",
    kind: "sunrise",
    latitude: 23.51036,
    longitude: 120.82366,
    officialUrl: "https://recreation.forest.gov.tw/Forest/RA?typ_id=0500001",
    elevation: 2451,
    landmarks: ["yushan", "yushan-south", "yushan-north", "jundashan", "mabolasishan"],
  },
  {
    id: "hehuanshan",
    kind: "sunrise",
    latitude: 24.14263,
    longitude: 121.27121,
    officialUrl: "https://www.taroko.gov.tw/ch/trailsAttractions/trail-list/68",
    elevation: 3417,
    landmarks: ["qilai-north"],
  },
  {
    id: "wuling",
    kind: "sunrise",
    latitude: 24.13708,
    longitude: 121.27583,
    officialUrl: "https://recreation.forest.gov.tw/Forest/RA?typ_id=0300004",
    elevation: 3275,
    landmarks: ["hehuan-east"],
  },
  {
    id: "yushan",
    kind: "sunrise",
    latitude: 23.46998,
    longitude: 120.95727,
    officialUrl: "https://www.ysnp.gov.tw/Trail/Status",
    elevation: 3952,
  },
  {
    id: "taipingshan",
    kind: "sunrise",
    latitude: 24.4928,
    longitude: 121.53601,
    officialUrl: "https://tps.forest.gov.tw/TPSWeb/wSite/ct?xItem=2995&ctNode=227&mp=1",
    elevation: 1890,
  },
  {
    id: "sun-moon-lake",
    kind: "sunrise",
    latitude: 23.86823,
    longitude: 120.91623,
    officialUrl: "https://www.sunmoonlake.gov.tw/zh-tw/Attractions/Attractions?a=20&id=147",
    landmarks: ["shuishedashan", "dajianshan", "ganzhuowanshan"],
  },
  {
    id: "erliao",
    kind: "sunrise",
    latitude: 22.9928,
    longitude: 120.40972,
    officialUrl: "https://www.siraya-nsa.gov.tw/zh-tw/attractions/detail/30",
    landmarks: ["beinanzhushan", "chuyunshan", "guanshan"],
  },
  {
    id: "datunshan",
    kind: "sunrise",
    latitude: 25.17471,
    longitude: 121.52266,
    officialUrl: "https://www.ymsnp.gov.tw/ch/trailopen/road-and-trail-opening-information",
    elevation: 1076,
    landmarks: ["qixingshan"],
  },
  {
    id: "sandiaojiao",
    kind: "sunrise",
    latitude: 25.00718,
    longitude: 122.00127,
    officialUrl:
      "https://www.motcmpb.gov.tw/Lighthouse/Detail/358b3a83-0aad-4b41-8258-394ac1fab10e?SiteId=1&NodeId=50091",
  },
  {
    id: "waiao",
    kind: "sunrise",
    latitude: 24.883,
    longitude: 121.8466,
    officialUrl: "https://www.necoast-nsa.gov.tw/Area-Content.aspx?a=160&l=1",
    landmarks: ["guishandao"],
  },
  {
    id: "qixingtan",
    kind: "sunrise",
    latitude: 24.02683,
    longitude: 121.63192,
    officialUrl: "https://hualien.travel/zh-tw/attraction/68/",
  },
  {
    id: "sanxiantai",
    kind: "sunrise",
    latitude: 23.12316,
    longitude: 121.4109,
    officialUrl: "https://tour.taitung.gov.tw/zh-tw/attraction/details/333",
  },
  {
    id: "taimali",
    kind: "sunrise",
    latitude: 22.61669,
    longitude: 121.01064,
    officialUrl: "https://tour.taitung.gov.tw/zh-tw/attraction/details/347",
    landmarks: ["ludao"],
  },
  {
    id: "longpan",
    kind: "sunrise",
    latitude: 21.92731,
    longitude: 120.84794,
    officialUrl: "https://www.taiwan.net.tw/m1.aspx?sNo=0001016&id=A12-00502",
    landmarks: ["lanyu"],
  },
  {
    id: "ludao",
    kind: "sunrise",
    latitude: 22.63691,
    longitude: 121.50407,
    officialUrl: "https://www.eastcoast-nsa.gov.tw/zh-tw/attractions/detail/95/",
  },
  {
    id: "lanyu",
    kind: "sunrise",
    latitude: 22.0555,
    longitude: 121.5637,
    officialUrl: "https://tour.taitung.gov.tw/zh-tw/attraction/details/391",
  },
  {
    id: "tamsui",
    kind: "sunset",
    latitude: 25.18304,
    longitude: 121.41079,
    officialUrl: "https://newtaipei.travel/zh-tw/attractions/detail/403143",
  },
  {
    id: "gaomei",
    kind: "sunset",
    latitude: 24.31194,
    longitude: 120.5499,
    officialUrl: "https://travel.taichung.gov.tw/zh-tw/attractions/intro/54",
  },
  {
    id: "eryanping",
    kind: "sunset",
    latitude: 23.42467,
    longitude: 120.65264,
    officialUrl: "https://www.taiwan.net.tw/m1.aspx?sNo=0001116&id=A12-00481",
  },
  {
    id: "anping",
    kind: "sunset",
    latitude: 22.99002,
    longitude: 120.14705,
    officialUrl: "https://www.twtainan.net/zh-tw/attractions/detail/810/",
  },
  {
    id: "sizihwan",
    kind: "sunset",
    latitude: 22.6235,
    longitude: 120.26238,
    officialUrl: "https://kcmb.kcg.gov.tw/cp.aspx?n=692BE7460B99BBC3",
  },
  {
    id: "guanshan",
    kind: "sunset",
    latitude: 21.96335,
    longitude: 120.71987,
    officialUrl: "https://www.i-pingtung.com/pingtung/view/%E9%97%9C%E5%B1%B1%E5%A4%95%E7%85%A7",
  },
  {
    id: "penghu",
    kind: "sunset",
    latitude: 23.56831,
    longitude: 119.56007,
    officialUrl:
      "https://www.penghu-nsa.gov.tw/TravelInformationSceneryDetailC001200.aspx?Cond=74749e11-6e95-4a26-864d-100860ddeb05&SortType=1&SearchAdvanced=False&Language=1028",
  },
] as const satisfies readonly {
  id: string;
  kind: SunSpotKind;
  latitude: number;
  longitude: number;
  officialUrl: string;
  elevation?: number;
  landmarks?: LandmarkId[];
}[];

export type SunSpotKind = "sunrise" | "sunset";
export type SunSpot = (typeof SUN_SPOTS)[number];
export type SunSpotId = SunSpot["id"];

/** 天際線上標示的山與島，座標是最高點，取自 Wikidata（CC0） */
export const LANDMARKS = {
  yushan: { latitude: 23.47, longitude: 120.9573 },
  "yushan-south": { latitude: 23.4467, longitude: 120.9583 },
  "yushan-north": { latitude: 23.4878, longitude: 120.9594 },
  jundashan: { latitude: 23.5772, longitude: 120.9625 },
  mabolasishan: { latitude: 23.5203, longitude: 121.0672 },
  "qilai-north": { latitude: 24.1178, longitude: 121.335 },
  "hehuan-east": { latitude: 24.1356, longitude: 121.2811 },
  shuishedashan: { latitude: 23.8422, longitude: 120.9678 },
  dajianshan: { latitude: 23.8583, longitude: 120.9947 },
  ganzhuowanshan: { latitude: 23.8763, longitude: 121.139 },
  beinanzhushan: { latitude: 23.0511, longitude: 120.8742 },
  chuyunshan: { latitude: 22.9753, longitude: 120.8294 },
  guanshan: { latitude: 23.2281, longitude: 120.912 },
  qixingshan: { latitude: 25.1708, longitude: 121.5533 },
  guishandao: { latitude: 24.8417, longitude: 121.9528 },
  ludao: { latitude: 22.6586, longitude: 121.4872 },
  lanyu: { latitude: 22.0573, longitude: 121.5343 },
} as const;

export type LandmarkId = keyof typeof LANDMARKS;

/** 天際線涵蓋的方位（度）：台灣的日出在 62 到 118 度、日落在 242 到 298 度，太陽爬過高山時還會再偏一些 */
export const HORIZON_START = { sunrise: 55, sunset: 225 };
export const HORIZON_STEP = 0.1;
export const HORIZON_COUNT = 801;
