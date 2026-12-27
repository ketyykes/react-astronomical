// 主要流星雨參數。資料來源：IMO Working List of Visual Meteor Showers，經由 Stellarium 整理。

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
  activeFrom: number;
  activeTo: number;
  // 理想條件下每小時天頂流星數
  zhr: number;
  zhrRange?: [number, number];
  // 活動曲線在極大前後的衰減係數 B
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
    activeFrom: 275,
    activeTo: 292,
    zhr: 110,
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
    activeFrom: 23,
    activeTo: 40,
    zhr: 18,
    zhrRange: [0, 90],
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
    activeFrom: 28,
    activeTo: 66,
    zhr: 50,
    zhrRange: [40, 85],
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
    peakSolarLongitude: 127,
    activeFrom: 109,
    activeTo: 150,
    zhr: 25,
    riseRate: 0.091,
    fallRate: 0.091,
    populationIndex: 3.2,
    speed: 41,
    radiant: { ra: 340, dec: -16 },
    parentBody: "96P/Machholz",
  },
  {
    id: "alpha-capricornids",
    iauCode: "CAP",
    peakSolarLongitude: 127,
    activeFrom: 101,
    activeTo: 142,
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
    activeFrom: 114,
    activeTo: 151,
    zhr: 100,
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
    activeFrom: 192,
    activeTo: 197,
    zhr: 10,
    zhrRange: [20, 700],
    riseRate: 0.2,
    fallRate: 0.2,
    populationIndex: 2.6,
    speed: 20,
    radiant: { ra: 262, dec: 54 },
    parentBody: "21P/Giacobini-Zinner",
  },
  {
    id: "southern-taurids",
    iauCode: "STA",
    peakSolarLongitude: 197,
    activeFrom: 166,
    activeTo: 238,
    zhr: 5,
    zhrRange: [5, 10],
    riseRate: 0.2,
    fallRate: 0.2,
    populationIndex: 2.3,
    speed: 27,
    radiant: { ra: 52, dec: 15 },
    parentBody: "2P/Encke",
  },
  {
    id: "orionids",
    iauCode: "ORI",
    peakSolarLongitude: 208,
    activeFrom: 188,
    activeTo: 225,
    zhr: 20,
    riseRate: 0.12,
    fallRate: 0.12,
    populationIndex: 2.5,
    speed: 66,
    radiant: { ra: 95, dec: 16 },
    parentBody: "1P/Halley",
  },
  {
    id: "northern-taurids",
    iauCode: "NTA",
    peakSolarLongitude: 230,
    activeFrom: 206,
    activeTo: 258,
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
    activeFrom: 223,
    activeTo: 248,
    zhr: 10,
    zhrRange: [5, 20],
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
    activeFrom: 251,
    activeTo: 268,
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
    activeFrom: 264,
    activeTo: 274,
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
