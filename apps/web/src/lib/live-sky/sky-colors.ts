type Color = [number, number, number];

// 線性光的 RGB：太陽低於地平線 16 度以上（全黑）與 6 度時，天頂與地平線的天色
const NIGHT = { zenith: [0.004, 0.008, 0.022], horizon: [0.014, 0.025, 0.052] } satisfies Colors;
const DUSK = { zenith: [0.014, 0.042, 0.125], horizon: [0.045, 0.1, 0.22] } satisfies Colors;

interface Colors {
  zenith: Color;
  horizon: Color;
}

/** 太陽在 altitude 度時的天色（線性光）與夜的程度（0 是黃昏、1 是全黑）；顏色是示意，不是量測值 */
export function getSkyColors(altitude: number): Colors & { night: number } {
  const ratio = Math.max(0, Math.min(1, (-6 - altitude) / 10));
  const night = ratio * ratio * (3 - 2 * ratio);
  const mix = (from: Color, to: Color) =>
    from.map((value, index) => value + (to[index] - value) * night) as Color;
  return {
    night,
    zenith: mix(DUSK.zenith, NIGHT.zenith),
    horizon: mix(DUSK.horizon, NIGHT.horizon),
  };
}

const toCss = (color: Color) =>
  `rgb(${color.map((value) => Math.round(255 * value ** (1 / 2.2))).join(" ")})`;

/** 靜態畫面的天色，與即時繪製的相近 */
export function getSkyGradient(altitude: number): string {
  const { zenith, horizon } = getSkyColors(altitude);
  const middle = zenith.map((value, index) => (value * 2 + horizon[index]) / 3) as Color;
  return `radial-gradient(closest-side, ${toCss(zenith)}, ${toCss(middle)} 62%, ${toCss(horizon)})`;
}
