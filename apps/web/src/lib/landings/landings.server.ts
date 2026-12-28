// 月球與火星上所有軟著陸的任務；有新任務著陸時在這裡加一筆，並在兩個語系的
// moon-missions.server.ts 或 mars-missions.server.ts 補上說明，再更新 DATA_DATE

/** 著陸後的結果；tipped 是傾倒，silent 是著陸後幾乎立刻失聯 */
export type LandingOutcome = "completed" | "active" | "tipped" | "silent";

export type LandingAgency =
  | "ussr"
  | "nasa"
  | "cnsa"
  | "isro"
  | "jaxa"
  | "intuitive-machines"
  | "firefly"
  | "beagle";

export interface Landing<Id extends string = string> {
  id: Id;
  // 世界時的著陸日期
  date: string;
  agency: LandingAgency;
  // 北緯與東經為正，單位為度；月球經度以正面中央為 0
  latitude: number;
  longitude: number;
  outcome: LandingOutcome;
  isCrewed?: boolean;
  // 座標的來源
  source: string;
  // 說明現況的來源，仍在運作的一定要有
  statusSource?: string;
}

// 兩頁的說明都標示這個日期
export const DATA_DATE = "2026-12-28";

// NSSDCA 依月球勘測軌道衛星（LRO）的影像整理，只有月球 9 號與 13 號是當年公布的位置；兩份表格的座標系統相同
const APOLLO_TABLE = "https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_sites.html";
const LUNAR_TABLE = "https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_artifact_impacts.html";

// NASA《Beyond Earth》，太空探測任務的編年史
const BEYOND_EARTH = "https://www.nasa.gov/wp-content/uploads/2018/09/beyond-earth-tagged.pdf";

const moonLandings = [
  {
    // LRO 在這個座標找不到登陸艇，實際位置可能在 10 公里以外
    id: "luna-9",
    date: "1966-02-03",
    agency: "ussr",
    latitude: 7.13,
    longitude: -64.37,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "surveyor-1",
    date: "1966-06-02",
    agency: "nasa",
    latitude: -2.4745,
    longitude: -43.3398,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "luna-13",
    date: "1966-12-24",
    agency: "ussr",
    latitude: 18.87,
    longitude: -62.05,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "surveyor-3",
    date: "1967-04-20",
    agency: "nasa",
    latitude: -3.0162,
    longitude: -23.418,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "surveyor-5",
    date: "1967-09-11",
    agency: "nasa",
    latitude: 1.4551,
    longitude: 23.1943,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "surveyor-6",
    date: "1967-11-10",
    agency: "nasa",
    latitude: 0.4742,
    longitude: -1.4275,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "surveyor-7",
    date: "1968-01-10",
    agency: "nasa",
    latitude: -40.9812,
    longitude: -11.5127,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "apollo-11",
    date: "1969-07-20",
    agency: "nasa",
    latitude: 0.67416,
    longitude: 23.47314,
    outcome: "completed",
    isCrewed: true,
    source: APOLLO_TABLE,
  },
  {
    id: "apollo-12",
    date: "1969-11-19",
    agency: "nasa",
    latitude: -3.0128,
    longitude: -23.4219,
    outcome: "completed",
    isCrewed: true,
    source: APOLLO_TABLE,
  },
  {
    id: "luna-16",
    date: "1970-09-20",
    agency: "ussr",
    latitude: -0.5137,
    longitude: 56.3638,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "luna-17",
    date: "1970-11-17",
    agency: "ussr",
    latitude: 38.23764,
    longitude: -35.00163,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "apollo-14",
    date: "1971-02-05",
    agency: "nasa",
    latitude: -3.64589,
    longitude: -17.47194,
    outcome: "completed",
    isCrewed: true,
    source: APOLLO_TABLE,
  },
  {
    id: "apollo-15",
    date: "1971-07-30",
    agency: "nasa",
    latitude: 26.13239,
    longitude: 3.6333,
    outcome: "completed",
    isCrewed: true,
    source: APOLLO_TABLE,
  },
  {
    id: "luna-20",
    date: "1972-02-21",
    agency: "ussr",
    latitude: 3.7863,
    longitude: 56.6242,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "apollo-16",
    date: "1972-04-21",
    agency: "nasa",
    latitude: -8.9734,
    longitude: 15.5011,
    outcome: "completed",
    isCrewed: true,
    source: APOLLO_TABLE,
  },
  {
    id: "apollo-17",
    date: "1972-12-11",
    agency: "nasa",
    latitude: 20.1911,
    longitude: 30.7723,
    outcome: "completed",
    isCrewed: true,
    source: APOLLO_TABLE,
  },
  {
    id: "luna-21",
    date: "1973-01-15",
    agency: "ussr",
    latitude: 25.9994,
    longitude: 30.4076,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "luna-23",
    date: "1974-11-06",
    agency: "ussr",
    latitude: 12.6667,
    longitude: 62.1511,
    outcome: "tipped",
    source: LUNAR_TABLE,
  },
  {
    id: "luna-24",
    date: "1976-08-18",
    agency: "ussr",
    latitude: 12.7142,
    longitude: 62.2129,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "change-3",
    date: "2013-12-14",
    agency: "cnsa",
    latitude: 44.1214,
    longitude: -19.5117,
    outcome: "completed",
    source: LUNAR_TABLE,
    statusSource: "https://en.wikipedia.org/wiki/Chang%27e_3",
  },
  {
    id: "change-4",
    date: "2019-01-03",
    agency: "cnsa",
    latitude: -45.4561,
    longitude: 177.5885,
    outcome: "active",
    source: LUNAR_TABLE,
    // 2026 年 4 月 26 日的報導
    statusSource: "https://www.ithome.com/0/943/736.htm",
  },
  {
    id: "change-5",
    date: "2020-12-01",
    agency: "cnsa",
    latitude: 43.0576,
    longitude: -51.9161,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "chandrayaan-3",
    date: "2023-08-23",
    agency: "isro",
    latitude: -69.3741,
    longitude: 32.32,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "slim",
    date: "2024-01-19",
    agency: "jaxa",
    latitude: -13.316,
    longitude: 25.251,
    outcome: "tipped",
    source: LUNAR_TABLE,
  },
  {
    id: "odysseus",
    date: "2024-02-22",
    agency: "intuitive-machines",
    latitude: -80.13,
    longitude: 1.44,
    outcome: "tipped",
    source: LUNAR_TABLE,
  },
  {
    id: "change-6",
    date: "2024-06-01",
    agency: "cnsa",
    latitude: -41.6385,
    longitude: -153.9852,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    id: "blue-ghost-1",
    date: "2025-03-02",
    agency: "firefly",
    latitude: 18.562,
    longitude: 61.81,
    outcome: "completed",
    source: LUNAR_TABLE,
  },
  {
    // 維基百科寫的經度正負號相反，以 LROC 公布的為準
    id: "athena",
    date: "2025-03-06",
    agency: "intuitive-machines",
    latitude: -84.7906,
    longitude: 29.1957,
    outcome: "tipped",
    source: "https://lroc.im-ldi.com/images/1408",
  },
] as const satisfies Landing[];

// 登陸艇本身的位置，座標系統與火星貼圖相同（行星中心緯度、東經）
const marsLandings = [
  {
    // 登陸艇沒有確認的影像，只有當年公布的大略位置
    id: "mars-3",
    date: "1971-12-02",
    agency: "ussr",
    latitude: -45,
    longitude: -158,
    outcome: "silent",
    source: "https://www.uahirise.org/ESP_031036_1345",
  },
  {
    id: "viking-1",
    date: "1976-07-20",
    agency: "nasa",
    latitude: 22.27,
    longitude: -47.95,
    outcome: "completed",
    source: "https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1975-075C",
  },
  {
    id: "viking-2",
    date: "1976-09-03",
    agency: "nasa",
    latitude: 47.67,
    longitude: 134.28,
    outcome: "completed",
    source: "https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1975-083C",
  },
  {
    id: "pathfinder",
    date: "1997-07-04",
    agency: "nasa",
    latitude: 19.13,
    longitude: -33.22,
    outcome: "completed",
    source: `${BEYOND_EARTH}#page=216`,
  },
  {
    id: "beagle-2",
    date: "2003-12-25",
    agency: "beagle",
    latitude: 11.53,
    longitude: 90.43,
    outcome: "silent",
    source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5666264/",
  },
  {
    id: "spirit",
    date: "2004-01-04",
    agency: "nasa",
    latitude: -14.57,
    longitude: 175.48,
    outcome: "completed",
    source: "https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=2003-027A",
  },
  {
    id: "opportunity",
    date: "2004-01-25",
    agency: "nasa",
    latitude: -1.95,
    longitude: -5.53,
    outcome: "completed",
    source: "https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=2003-032A",
  },
  {
    id: "phoenix",
    date: "2008-05-25",
    agency: "nasa",
    latitude: 68.22,
    longitude: -125.75,
    outcome: "completed",
    source: "https://science.nasa.gov/mission/mars-phoenix/",
  },
  {
    id: "curiosity",
    date: "2012-08-06",
    agency: "nasa",
    latitude: -4.59,
    longitude: 137.44,
    outcome: "active",
    source: `${BEYOND_EARTH}#page=302`,
    statusSource:
      "https://www.nasa.gov/missions/mars-science-laboratory/curiosity-rover/nasas-curiosity-mars-rover-becomes-longest-operating-surface-mission/",
  },
  {
    id: "insight",
    date: "2018-11-26",
    agency: "nasa",
    latitude: 4.5,
    longitude: 135.62,
    outcome: "completed",
    source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7039939/",
  },
  {
    id: "perseverance",
    date: "2021-02-18",
    agency: "nasa",
    latitude: 18.44,
    longitude: 77.45,
    outcome: "active",
    // 毅力號行駛路線圖的資料，第一筆就是著陸地點
    source: "https://mars.nasa.gov/mmgis-maps/M20/Layers/json/M20_waypoints.json",
    statusSource:
      "https://www.nasa.gov/missions/mars-2020-perseverance/perseverance-rover/nasas-mars-rovers-close-out-year-of-records-new-science/",
  },
  {
    id: "zhurong",
    date: "2021-05-14",
    agency: "cnsa",
    latitude: 25.07,
    longitude: 109.93,
    outcome: "completed",
    source: "https://www.mdpi.com/2072-4292/13/17/3439",
  },
] as const satisfies Landing[];

export type MoonLandingId = (typeof moonLandings)[number]["id"];
export type MarsLandingId = (typeof marsLandings)[number]["id"];

export const MOON_LANDINGS: readonly Landing<MoonLandingId>[] = moonLandings;
export const MARS_LANDINGS: readonly Landing<MarsLandingId>[] = marsLandings;
