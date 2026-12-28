// 墜入不自轉黑洞的計算，使用史瓦西度規的標準結果。全部採公制單位，畫面再自行換算。

// 太陽的 GM（m³/s²）取 IAU 2015 的標稱值，比分別用 G 與太陽質量精確
const SUN_GM = 1.3271244e20;
const LIGHT_SPEED = 299792458;
const BODY_HEIGHT = 1.7;
// 人體被扯斷時的頭腳加速度差（m/s²），約 100 倍地球重力，只是數量級。
// 把人視為均勻的棒子，腰部拉力 = 體重 × 加速度差 ÷ 8；約 9000 牛頓會扯斷 70 公斤的人，
// 見 https://daily.jstor.org/spaghettification-how-black-holes-stretch-objects-into-oblivion
const BREAKUP_TIDE = 1000;

export interface BlackHole {
  id: string;
  solarMasses: number;
  // 誤差範圍 [下限, 上限]；null 表示沒有
  massRange: readonly [number, number] | null;
  lightYears: number | null;
  lightYearsRange: readonly [number, number] | null;
  sources: readonly string[];
}

export const BLACK_HOLES = [
  // 典型的恆星質量黑洞，不是特定天體
  {
    id: "ten-solar-masses",
    solarMasses: 10,
    massRange: null,
    lightYears: null,
    lightYearsRange: null,
    sources: [],
  },
  // 首次偵測到的重力波，兩個黑洞合併後的產物：63.1 +3.4/−3.0 倍太陽質量，
  // 光度距離 440 +150/−170 百萬秒差距（90% 可信區間，GWTC-1）
  {
    id: "gw150914",
    solarMasses: 63.1,
    massRange: [60.1, 66.5],
    lightYears: 1.44e9,
    lightYearsRange: [0.88e9, 1.92e9],
    sources: ["https://gwosc.org/eventapi/html/GWTC-1-confident/GW150914/v3/"],
  },
  // GRAVITY 2022：(4.297 ± 0.012) × 10⁶ 倍太陽質量、8277 ± 9 秒差距；
  // 範圍另計入系統誤差約 4 萬倍太陽質量與 30 秒差距
  {
    id: "sagittarius-a",
    solarMasses: 4.297e6,
    massRange: [4.255e6, 4.339e6],
    lightYears: 26996,
    lightYearsRange: [26894, 27098],
    sources: ["https://www.aanda.org/articles/aa/full_html/2022/01/aa42465-21/aa42465-21.html"],
  },
  // 事件視界望遠鏡 2019：(6.5 ± 0.7) × 10⁹ 倍太陽質量、16.8 ± 0.8 百萬秒差距
  {
    id: "m87",
    solarMasses: 6.5e9,
    massRange: [5.8e9, 7.2e9],
    lightYears: 5.48e7,
    lightYearsRange: [5.22e7, 5.74e7],
    sources: ["https://iopscience.iop.org/article/10.3847/2041-8213/ab0ec7"],
  },
  // 由類星體的發射線寬度間接推估，誤差很大：NASA 採 660 億倍太陽質量，近年文獻約為 400 億到 700 億。
  // 距離是光行進的時間，NASA 只說超過 100 億年，因此沒有誤差範圍
  {
    id: "ton-618",
    solarMasses: 6.6e10,
    massRange: [4e10, 7e10],
    lightYears: 1e10,
    lightYearsRange: null,
    sources: [
      "https://science.nasa.gov/universe/black-holes/",
      "https://www.nasa.gov/universe/nasa-animation-sizes-up-the-universes-biggest-black-holes/",
      "https://arxiv.org/abs/2604.08953",
    ],
  },
] as const satisfies readonly BlackHole[];

export type BlackHoleId = (typeof BLACK_HOLES)[number]["id"];

export interface FallFacts {
  // 公尺
  horizonRadius: number;
  // 身高 1.7 公尺的人在視界處，頭腳的加速度差（m/s²）
  horizonTide: number;
  // 通過視界時身體是否仍完整
  isIntactAtHorizon: boolean;
  // 身體被扯斷處與中心的距離（公尺）；小於視界半徑時發生在視界內
  breakupRadius: number;
  // 通過視界後抵達中心的最長時間（秒），以墜落者自己的時鐘計
  maxTimeToCenter: number;
}

export function getFallFacts(solarMasses: number): FallFacts {
  const gm = SUN_GM * solarMasses;
  const horizonRadius = (2 * gm) / LIGHT_SPEED ** 2;
  const horizonTide = (2 * gm * BODY_HEIGHT) / horizonRadius ** 3;
  return {
    horizonRadius,
    horizonTide,
    isIntactAtHorizon: horizonTide < BREAKUP_TIDE,
    breakupRadius: Math.cbrt((2 * gm * BODY_HEIGHT) / BREAKUP_TIDE),
    maxTimeToCenter: (Math.PI * gm) / LIGHT_SPEED ** 3,
  };
}
