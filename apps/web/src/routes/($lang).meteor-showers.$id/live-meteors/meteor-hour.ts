/** 一小時濃縮成幾秒 */
export const HOUR_SECONDS = 30;
/** 焦距；畫面範圍較短的一邊是 100 */
export const FOCAL = 80;

/** 一顆流星；位置以畫面中心為原點，往右與往下為正 */
export interface Meteor {
  from: [number, number];
  to: [number, number];
  // 第幾秒開始、飛幾秒
  start: number;
  duration: number;
  // 0 至 1
  brightness: number;
}

export interface MeteorHour {
  // 畫面中心的仰角（度）；方位和輻射點相同
  altitude: number;
  // 每顆星是長度為零的線段（`M x y h0`），依星等由亮到暗分組
  stars: string[];
  lines: string;
  // 地平線的高度
  horizon: number;
  radiant: { x: number; y: number };
  // 壓成一個字串，網頁才不會太大；用 unpackMeteors 展開
  meteors: string;
  // 畫面右方、上方與背後的方向（J2000 赤道座標），依序排成 9 個數字
  axes: number[];
}

export function packMeteors(meteors: Meteor[]): string {
  return meteors
    .map(({ from, to, start, duration, brightness }) =>
      [...from, ...to, start, duration, brightness].join(" "),
    )
    .join(",");
}

export function unpackMeteors(text: string): Meteor[] {
  return text.split(",").map((row) => {
    const [x1, y1, x2, y2, start, duration, brightness] = row.split(" ").map(Number);
    return { from: [x1, y1], to: [x2, y2], start, duration, brightness };
  });
}

/** 中間粗、兩端尖的長條，代表流星走過的路 */
export function getStreakPath({ from: [x1, y1], to: [x2, y2], brightness }: Meteor): string {
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const width = 0.1 + 0.2 * brightness;
  const [dx, dy] = [(x2 - x1) / length, (y2 - y1) / length];
  const middle = [x1 + (x2 - x1) * 0.7, y1 + (y2 - y1) * 0.7];
  const points = [
    [x1, y1],
    [middle[0] - dy * width, middle[1] + dx * width],
    [x2, y2],
    [middle[0] + dy * width, middle[1] - dx * width],
  ];
  return `M${points.map((point) => point.map((value) => Math.round(value * 100) / 100).join(" ")).join("L")}Z`;
}
