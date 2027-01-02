function hash(x: number, y: number, z: number): number {
  const value = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43_758.5453;
  return value - Math.floor(value);
}

const smooth = (part: number) => part * part * (3 - 2 * part);
const mix = (a: number, b: number, ratio: number) => a + (b - a) * ratio;

/** 平滑的雜訊，0 到 1；會呼叫幾十萬次，不建立陣列才夠快 */
export function noise(x: number, y: number, z: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const k = Math.floor(z);
  const u = smooth(x - i);
  const v = smooth(y - j);
  const plane = (depth: number) =>
    mix(
      mix(hash(i, j, depth), hash(i + 1, j, depth), u),
      mix(hash(i, j + 1, depth), hash(i + 1, j + 1, depth), u),
      v,
    );
  return mix(plane(k), plane(k + 1), smooth(z - k));
}

/** 疊合多層雜訊，愈細的起伏愈小；大約在 -0.5 到 0.5 之間 */
export function fractal(x: number, y: number, z: number, octaves: number): number {
  let sum = 0;
  let size = 0.5;
  let scale = 1;
  for (let octave = 0; octave < octaves; octave++) {
    sum += size * (noise(x * scale + octave * 9.7, y * scale, z * scale) - 0.5);
    size *= 0.5;
    scale *= 2.05;
  }
  return sum;
}
