// 生日星的精選清單，依距離排列。
// 資料取自 HYG 4.1 恆星目錄（https://github.com/astronexus/HYG-Database，距離主要來自依巴谷衛星視差），
// 授權為 CC BY-SA 4.0（https://creativecommons.org/licenses/by-sa/4.0/）；
// 經過挑選，並把秒差距換算為光年（1 秒差距 = 3.26156 光年）、赤經換算為度，本檔案的資料沿用相同授權。
//
// 挑選原則：視星等 4 以下、有通用中文名稱；多星系統只留最亮的一顆。
// 距離相差不到 0.1 光年時分不出遠近（小於測量誤差），也只留較亮的一顆，
// 例如織女星（25.04）與北落師門（25.13）留織女星。

interface CatalogStar {
  id: string;
  distanceLightYears: number;
  // J2000 赤道座標（度）
  rightAscension: number;
  declination: number;
  magnitude: number;
}

export const BIRTHDAY_STARS = [
  {
    id: "alpha-centauri",
    distanceLightYears: 4.32,
    rightAscension: 219.91,
    declination: -60.83,
    magnitude: -0.01,
  },
  {
    id: "sirius",
    distanceLightYears: 8.6,
    rightAscension: 101.29,
    declination: -16.72,
    magnitude: -1.44,
  },
  {
    id: "epsilon-eridani",
    distanceLightYears: 10.49,
    rightAscension: 53.23,
    declination: -9.46,
    magnitude: 3.72,
  },
  {
    id: "procyon",
    distanceLightYears: 11.46,
    rightAscension: 114.83,
    declination: 5.22,
    magnitude: 0.4,
  },
  {
    id: "tau-ceti",
    distanceLightYears: 11.91,
    rightAscension: 26.02,
    declination: -15.94,
    magnitude: 3.49,
  },
  {
    id: "altair",
    distanceLightYears: 16.73,
    rightAscension: 297.7,
    declination: 8.87,
    magnitude: 0.76,
  },
  {
    id: "eta-cassiopeiae",
    distanceLightYears: 19.42,
    rightAscension: 12.27,
    declination: 57.82,
    magnitude: 3.46,
  },
  {
    id: "delta-pavonis",
    distanceLightYears: 19.92,
    rightAscension: 302.18,
    declination: -66.18,
    magnitude: 3.55,
  },
  {
    id: "beta-hydri",
    distanceLightYears: 24.33,
    rightAscension: 6.42,
    declination: -77.25,
    magnitude: 2.82,
  },
  {
    id: "vega",
    distanceLightYears: 25.04,
    rightAscension: 279.23,
    declination: 38.78,
    magnitude: 0.03,
  },
  {
    id: "pi3-orionis",
    distanceLightYears: 26.32,
    rightAscension: 72.46,
    declination: 6.96,
    magnitude: 3.19,
  },
  {
    id: "mu-herculis",
    distanceLightYears: 27.11,
    rightAscension: 266.61,
    declination: 27.72,
    magnitude: 3.42,
  },
  {
    id: "delta-eridani",
    distanceLightYears: 29.49,
    rightAscension: 55.81,
    declination: -9.76,
    magnitude: 3.52,
  },
  {
    id: "pollux",
    distanceLightYears: 33.78,
    rightAscension: 116.33,
    declination: 28.03,
    magnitude: 1.16,
  },
  {
    id: "denebola",
    distanceLightYears: 35.88,
    rightAscension: 177.26,
    declination: 14.57,
    magnitude: 2.14,
  },
  {
    id: "arcturus",
    distanceLightYears: 36.72,
    rightAscension: 213.92,
    declination: 19.18,
    magnitude: -0.05,
  },
  {
    id: "porrima",
    distanceLightYears: 38.11,
    rightAscension: 190.42,
    declination: -1.45,
    magnitude: 2.74,
  },
  {
    id: "beta-trianguli-australis",
    distanceLightYears: 40.37,
    rightAscension: 238.79,
    declination: -63.43,
    magnitude: 2.83,
  },
  {
    id: "capella",
    distanceLightYears: 42.8,
    rightAscension: 79.17,
    declination: 46.0,
    magnitude: 0.08,
  },
  {
    id: "alshain",
    distanceLightYears: 44.68,
    rightAscension: 298.83,
    declination: 6.41,
    magnitude: 3.71,
  },
  {
    id: "rasalhague",
    distanceLightYears: 48.59,
    rightAscension: 263.73,
    declination: 12.56,
    magnitude: 2.08,
  },
  {
    id: "castor",
    distanceLightYears: 50.87,
    rightAscension: 113.65,
    declination: 31.89,
    magnitude: 1.58,
  },
  {
    id: "caph",
    distanceLightYears: 54.74,
    rightAscension: 2.29,
    declination: 59.15,
    magnitude: 2.28,
  },
  {
    id: "zosma",
    distanceLightYears: 58.43,
    rightAscension: 168.53,
    declination: 20.52,
    magnitude: 2.56,
  },
  {
    id: "epsilon-scorpii",
    distanceLightYears: 63.71,
    rightAscension: 252.54,
    declination: -34.29,
    magnitude: 2.29,
  },
  {
    id: "aldebaran",
    distanceLightYears: 66.64,
    rightAscension: 68.98,
    declination: 16.51,
    magnitude: 0.87,
  },
  {
    id: "epsilon-cygni",
    distanceLightYears: 72.71,
    rightAscension: 311.55,
    declination: 33.97,
    magnitude: 2.48,
  },
  {
    id: "alphecca",
    distanceLightYears: 75.05,
    rightAscension: 233.67,
    declination: 26.71,
    magnitude: 2.22,
  },
  {
    id: "kaus-borealis",
    distanceLightYears: 78.18,
    rightAscension: 276.99,
    declination: -25.42,
    magnitude: 2.82,
  },
  {
    id: "regulus",
    distanceLightYears: 79.3,
    rightAscension: 152.09,
    declination: 11.97,
    magnitude: 1.36,
  },
  {
    id: "alioth",
    distanceLightYears: 82.55,
    rightAscension: 193.51,
    declination: 55.96,
    magnitude: 1.76,
  },
  {
    id: "ankaa",
    distanceLightYears: 84.72,
    rightAscension: 6.57,
    declination: -42.31,
    magnitude: 2.4,
  },
  {
    id: "cursa",
    distanceLightYears: 89.36,
    rightAscension: 76.96,
    declination: -5.09,
    magnitude: 2.78,
  },
  {
    id: "theta-pegasi",
    distanceLightYears: 92.29,
    rightAscension: 332.55,
    declination: 6.2,
    magnitude: 3.52,
  },
  {
    id: "alpheratz",
    distanceLightYears: 97.01,
    rightAscension: 2.1,
    declination: 29.09,
    magnitude: 2.07,
  },
  {
    id: "ruchbah",
    distanceLightYears: 99.41,
    rightAscension: 21.45,
    declination: 60.24,
    magnitude: 2.66,
  },
  {
    id: "alnair",
    distanceLightYears: 101.01,
    rightAscension: 332.06,
    declination: -46.96,
    magnitude: 1.73,
  },
  {
    id: "alkaid",
    distanceLightYears: 103.94,
    rightAscension: 206.89,
    declination: 49.31,
    magnitude: 1.85,
  },
  {
    id: "algedi",
    distanceLightYears: 105.83,
    rightAscension: 304.51,
    declination: -12.54,
    magnitude: 3.58,
  },
  {
    id: "alhena",
    distanceLightYears: 109.3,
    rightAscension: 99.43,
    declination: 16.4,
    magnitude: 1.93,
  },
  {
    id: "cor-caroli",
    distanceLightYears: 114.8,
    rightAscension: 194.01,
    declination: 38.32,
    magnitude: 2.89,
  },
  {
    id: "tau-sagittarii",
    distanceLightYears: 121.61,
    rightAscension: 286.74,
    declination: -27.67,
    magnitude: 3.32,
  },
  {
    id: "dubhe",
    distanceLightYears: 122.89,
    rightAscension: 165.93,
    declination: 61.75,
    magnitude: 1.81,
  },
] as const satisfies CatalogStar[];

export type BirthdayStarId = (typeof BIRTHDAY_STARS)[number]["id"];

export interface BirthdayStar extends CatalogStar {
  id: BirthdayStarId;
}
