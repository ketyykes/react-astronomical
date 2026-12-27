// 主要流星雨參數。資料來源：IMO 2027 Meteor Shower Calendar Table 5
// （極大黃經與 ZHR 每年可能小幅調整）。zhrRange 依同一份年曆的各場說明，
// 天龍座在年曆中是「≈20–500+」，上限取 500，下限取平常年份的 5。

export type MeteorShowerId =
  | "quadrantids"
  | "lyrids"
  | "eta-aquariids"
  | "southern-delta-aquariids"
  | "alpha-capricornids"
  | "perseids"
  | "draconids"
  | "southern-taurids"
  | "orionids"
  | "northern-taurids"
  | "leonids"
  | "geminids"
  | "ursids";

export interface MeteorShower {
  id: MeteorShowerId;
  iauCode: string;
  // 太陽黃經（J2000，度）
  peakSolarLongitude: number;
  // 活動起訖（月-日），象限儀座會跨年
  activeFrom: string;
  activeTo: string;
  // 理想條件下每小時天頂流星數
  zhr: number;
  zhrRange?: [number, number];
  // 活動曲線在極大前後的衰減係數 B。IMO 表 5 沒有這個值，採用 Stellarium 的整理；
  // 來源缺值的摩羯座 α、天龍座、南金牛座與北金牛座取 0.2
  riseRate: number;
  fallRate: number;
  populationIndex: number;
  // 進入大氣的速度（km/s）
  speed: number;
  // 輻射點 J2000 座標（度）
  radiant: { ra: number; dec: number };
  parentBody: string;
}

export const METEOR_SHOWERS: readonly MeteorShower[] = [
  {
    id: "quadrantids",
    iauCode: "QUA",
    peakSolarLongitude: 283.15,
    activeFrom: "12-28",
    activeTo: "01-12",
    zhr: 80,
    zhrRange: [60, 200],
    riseRate: 1.8,
    fallRate: 1.8,
    populationIndex: 2.1,
    speed: 41,
    radiant: { ra: 230, dec: 49 },
    parentBody: "2003 EH1",
  },
  {
    id: "lyrids",
    iauCode: "LYR",
    peakSolarLongitude: 32.32,
    activeFrom: "04-14",
    activeTo: "04-30",
    zhr: 18,
    riseRate: 0.22,
    fallRate: 0.22,
    populationIndex: 2.1,
    speed: 49,
    radiant: { ra: 271, dec: 34 },
    parentBody: "C/1861 G1 (Thatcher)",
  },
  {
    id: "eta-aquariids",
    iauCode: "ETA",
    peakSolarLongitude: 45.5,
    activeFrom: "04-19",
    activeTo: "05-28",
    zhr: 50,
    zhrRange: [40, 80],
    riseRate: 0.08,
    fallRate: 0.08,
    populationIndex: 2.4,
    speed: 66,
    radiant: { ra: 338, dec: -1 },
    parentBody: "1P/Halley",
  },
  {
    id: "southern-delta-aquariids",
    iauCode: "SDA",
    peakSolarLongitude: 128,
    activeFrom: "07-12",
    activeTo: "08-23",
    zhr: 25,
    riseRate: 0.091,
    fallRate: 0.091,
    populationIndex: 2.5,
    speed: 41,
    radiant: { ra: 340, dec: -16 },
    parentBody: "96P/Machholz",
  },
  {
    id: "alpha-capricornids",
    iauCode: "CAP",
    peakSolarLongitude: 128,
    activeFrom: "07-03",
    activeTo: "08-15",
    zhr: 5,
    riseRate: 0.2,
    fallRate: 0.2,
    populationIndex: 2.5,
    speed: 23,
    radiant: { ra: 307, dec: -10 },
    parentBody: "169P/NEAT",
  },
  {
    id: "perseids",
    iauCode: "PER",
    peakSolarLongitude: 140,
    activeFrom: "07-17",
    activeTo: "08-24",
    zhr: 110,
    riseRate: 0.2,
    fallRate: 0.2,
    populationIndex: 2.2,
    speed: 59,
    radiant: { ra: 48, dec: 58 },
    parentBody: "109P/Swift-Tuttle",
  },
  {
    id: "draconids",
    iauCode: "DRA",
    peakSolarLongitude: 195.4,
    activeFrom: "10-06",
    activeTo: "10-10",
    zhr: 5,
    zhrRange: [5, 500],
    riseRate: 0.2,
    fallRate: 0.2,
    populationIndex: 2.6,
    speed: 20,
    radiant: { ra: 263, dec: 56 },
    parentBody: "21P/Giacobini-Zinner",
  },
  {
    id: "orionids",
    iauCode: "ORI",
    peakSolarLongitude: 208,
    activeFrom: "10-02",
    activeTo: "11-07",
    zhr: 20,
    riseRate: 0.12,
    fallRate: 0.12,
    populationIndex: 2.5,
    speed: 66,
    radiant: { ra: 95, dec: 16 },
    parentBody: "1P/Halley",
  },
  {
    id: "southern-taurids",
    iauCode: "STA",
    peakSolarLongitude: 223,
    activeFrom: "09-20",
    activeTo: "11-20",
    zhr: 7,
    zhrRange: [5, 10],
    riseRate: 0.2,
    fallRate: 0.2,
    populationIndex: 2.3,
    speed: 27,
    radiant: { ra: 52, dec: 15 },
    parentBody: "2P/Encke",
  },
  {
    id: "northern-taurids",
    iauCode: "NTA",
    peakSolarLongitude: 230,
    activeFrom: "10-20",
    activeTo: "12-10",
    zhr: 5,
    riseRate: 0.2,
    fallRate: 0.2,
    populationIndex: 2.3,
    speed: 29,
    radiant: { ra: 58, dec: 22 },
    parentBody: "2P/Encke",
  },
  {
    id: "leonids",
    iauCode: "LEO",
    peakSolarLongitude: 235.27,
    activeFrom: "11-06",
    activeTo: "11-30",
    zhr: 15,
    riseRate: 0.39,
    fallRate: 0.39,
    populationIndex: 2.5,
    speed: 71,
    radiant: { ra: 152, dec: 22 },
    parentBody: "55P/Tempel-Tuttle",
  },
  {
    id: "geminids",
    iauCode: "GEM",
    peakSolarLongitude: 262.2,
    activeFrom: "12-04",
    activeTo: "12-20",
    zhr: 150,
    riseRate: 0.39,
    fallRate: 0.72,
    populationIndex: 2.6,
    speed: 35,
    radiant: { ra: 112, dec: 33 },
    parentBody: "3200 Phaethon",
  },
  {
    id: "ursids",
    iauCode: "URS",
    peakSolarLongitude: 270.7,
    activeFrom: "12-17",
    activeTo: "12-26",
    zhr: 10,
    zhrRange: [10, 50],
    riseRate: 0.61,
    fallRate: 0.61,
    populationIndex: 2.8,
    speed: 33,
    radiant: { ra: 217, dec: 76 },
    parentBody: "8P/Tuttle",
  },
];
