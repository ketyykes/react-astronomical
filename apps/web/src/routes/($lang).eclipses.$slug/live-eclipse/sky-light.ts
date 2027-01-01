type Rgb = [number, number, number];
type Lab = [number, number, number];

// 設計系統的顏色：白晝與暗色主題的天空，與 globals.css 相同
const DAYLIGHT = fromLch(0.53, 0.115, 248);
const NIGHT = fromLch(0.13, 0.04, 265);

// 每多穿過一層大氣，紅、綠、藍光變暗的程度（自然對數）；晴朗的海平面
const EXTINCTION: Rgb = [0.11, 0.17, 0.3];

function fromLch(lightness: number, chroma: number, hue: number): Lab {
  const angle = (hue * Math.PI) / 180;
  return [lightness, chroma * Math.cos(angle), chroma * Math.sin(angle)];
}

/** OKLab 換成線性的 sRGB */
function toLinear([lightness, a, b]: Lab): Rgb {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((value) => Math.max(0, value)) as Rgb;
}

/** 白晝與夜空之間的顏色（線性）；darkness 是 0 到 1，混色方式和靜態畫面的 color-mix 相同 */
export function getSkyColor(darkness: number): Rgb {
  return toLinear(DAYLIGHT.map((value, index) => value + (NIGHT[index] - value) * darkness) as Lab);
}

/** 天體的光穿過大氣後的顏色：越靠近地平線越紅。只保留顏色與一部分變暗的程度，低空時才看得見 */
export function getExtinctionColor(altitude: number): Rgb {
  const degrees = Math.max(altitude, 0);
  // Kasten 與 Young 的公式：天頂是 1，地平線約 38
  const airMass =
    1 / (Math.sin((degrees * Math.PI) / 180) + 0.50572 * (degrees + 6.07995) ** -1.6364);
  const light = EXTINCTION.map((value) => Math.exp(-value * (airMass - 1) * 0.45)) as Rgb;
  const dimming = light[0] ** 0.35;
  return light.map((value) => (value / light[0]) * dimming) as Rgb;
}
