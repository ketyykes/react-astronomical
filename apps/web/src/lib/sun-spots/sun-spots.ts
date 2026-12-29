/**
 * 台灣看日出或日落的地點。座標取自 OpenStreetMap 上的平台、步道或海灘；山區差幾十公尺，時刻就會差幾分鐘。
 * elevation 是公告的海拔（公尺），沒有寫的用高程資料；landmarks 是天際線上要標示的山，愈前面愈優先。
 * 新增或移動地點後，執行 scripts/generate-sun-horizons.ts 重新產生天際線
 */
export const SUN_SPOTS = [
  {
    id: "alishan",
    kind: "sunrise",
    latitude: 23.51036,
    longitude: 120.82366,
    elevation: 2451,
    landmarks: ["yushan", "yushan-south", "yushan-north", "jundashan", "mabolasishan"],
  },
  {
    id: "hehuanshan",
    kind: "sunrise",
    latitude: 24.14263,
    longitude: 121.27121,
    elevation: 3417,
    landmarks: ["qilai-north"],
  },
  {
    id: "wuling",
    kind: "sunrise",
    latitude: 24.13745,
    longitude: 121.27564,
    elevation: 3275,
    landmarks: ["hehuan-east"],
  },
  {
    id: "yushan",
    kind: "sunrise",
    latitude: 23.46998,
    longitude: 120.95727,
    elevation: 3952,
  },
  {
    id: "taipingshan",
    kind: "sunrise",
    latitude: 24.4928,
    longitude: 121.53601,
    elevation: 1890,
  },
  {
    id: "sun-moon-lake",
    kind: "sunrise",
    latitude: 23.86823,
    longitude: 120.91623,
    landmarks: ["shuishedashan", "dajianshan", "ganzhuowanshan"],
  },
  {
    id: "erliao",
    kind: "sunrise",
    latitude: 22.9928,
    longitude: 120.40972,
    landmarks: ["beinanzhushan", "chuyunshan", "guanshan"],
  },
  {
    id: "datunshan",
    kind: "sunrise",
    latitude: 25.17471,
    longitude: 121.52266,
    elevation: 1076,
    landmarks: ["qixingshan"],
  },
  { id: "sandiaojiao", kind: "sunrise", latitude: 25.00718, longitude: 122.00127 },
  {
    id: "waiao",
    kind: "sunrise",
    latitude: 24.88364,
    longitude: 121.84554,
    landmarks: ["guishandao"],
  },
  { id: "qixingtan", kind: "sunrise", latitude: 24.02683, longitude: 121.63192 },
  { id: "sanxiantai", kind: "sunrise", latitude: 23.12316, longitude: 121.4109 },
  {
    id: "taimali",
    kind: "sunrise",
    latitude: 22.61669,
    longitude: 121.01064,
    landmarks: ["ludao"],
  },
  {
    id: "longpan",
    kind: "sunrise",
    latitude: 21.92731,
    longitude: 120.84794,
    landmarks: ["lanyu"],
  },
  { id: "ludao", kind: "sunrise", latitude: 22.63691, longitude: 121.50407 },
  { id: "lanyu", kind: "sunrise", latitude: 22.0555, longitude: 121.5655 },
  { id: "tamsui", kind: "sunset", latitude: 25.18304, longitude: 121.41079 },
  { id: "gaomei", kind: "sunset", latitude: 24.31194, longitude: 120.5499 },
  { id: "eryanping", kind: "sunset", latitude: 23.42467, longitude: 120.65264 },
  { id: "anping", kind: "sunset", latitude: 22.99002, longitude: 120.14705 },
  { id: "sizihwan", kind: "sunset", latitude: 22.6235, longitude: 120.26238 },
  { id: "guanshan", kind: "sunset", latitude: 21.96335, longitude: 120.71987 },
  { id: "penghu", kind: "sunset", latitude: 23.56831, longitude: 119.56007 },
] as const satisfies readonly {
  id: string;
  kind: SunSpotKind;
  latitude: number;
  longitude: number;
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
