import type { PlanetId } from "@/lib/astronomy/planets.server";

// 由水星到海王星，依離太陽的順序
export const PLANET_IDS: PlanetId[] = [
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
];
// 可以往後看幾天
export const LOOK_DAYS = 360;
// 各行星隔幾天算一次；內側的行星變得快
export const LOOK_STEPS: Record<PlanetId, number> = {
  mercury: 5,
  venus: 8,
  mars: 10,
  jupiter: 30,
  saturn: 30,
  uranus: 60,
  neptune: 60,
};

/** 某一刻從地球看過去的樣子，以天球的北方為上 */
export interface PlanetLook {
  // 赤道的視直徑（角秒）
  diameter: number;
  // 從行星看太陽的方向：往右、往上、朝向我們
  sun: [number, number, number];
  // 北極由上方順時針轉了幾度，以及朝我們傾斜幾度
  axisAngle: number;
  axisTilt: number;
}

/** 依序為視直徑、太陽方向的三個分量、北極的角度與傾斜，見 PlanetLook */
export type PackedLook = [number, number, number, number, number, number];
/** 各行星每隔 LOOK_STEPS 天的樣子；第一筆是第 0 天的前一次，最後一筆是最後一天的後一次 */
export type PlanetLooks = Record<PlanetId, PackedLook[]>;

/** 通過 from 與 to 的平滑曲線；before 與 after 是再前一次與再後一次 */
function interpolate(before: number, from: number, to: number, after: number, ratio: number) {
  const [start, end] = [(to - before) / 2, (after - from) / 2];
  const bend = 2 * (from - to) + start + end;
  return ((bend * ratio - bend - start + to - from) * ratio + start) * ratio + from;
}

/** 第幾天的樣子，由前後各兩次內插 */
export function getLook(looks: PlanetLooks, id: PlanetId, day: number): PlanetLook {
  const rows = looks[id];
  const position = Math.min(Math.max(day, 0), LOOK_DAYS) / LOOK_STEPS[id];
  const index = Math.min(Math.floor(position), rows.length - 4);
  const [before, from, to, after] = rows.slice(index, index + 4);
  const [diameter, x, y, z, axisAngle, axisTilt] = from.map((value, i) =>
    interpolate(before[i], value, to[i], after[i], position - index),
  );
  const length = Math.hypot(x, y, z);
  return { diameter, sun: [x / length, y / length, z / length], axisAngle, axisTilt };
}

/** 照亮的比例，0 到 1 */
export const getIllumination = ({ sun }: PlanetLook) => (1 + sun[2]) / 2;

// 每顆行星的位置有多寬（角秒）；土星的環最寬約 47，金星最大約 66
export const STILL_SIZE = 70;

/** 這一年裡看起來最大的是第幾天；變化不到一成五、背光，或就在開頭與結尾的不列 */
export function getPeaks(looks: PlanetLooks): Partial<Record<PlanetId, number>> {
  const peaks: Partial<Record<PlanetId, number>> = {};
  for (const id of PLANET_IDS) {
    const days = Array.from({ length: LOOK_DAYS + 1 }, (_, day) => day);
    const sizes = days.map((day) => getLook(looks, id, day).diameter);
    const largest = Math.max(...sizes);
    const day = sizes.indexOf(largest);
    const isNotable = largest > Math.min(...sizes) * 1.15;
    // 內側的行星最近時背光，幾乎看不到
    const isLit = getIllumination(getLook(looks, id, day)) > 0.5;
    if (isNotable && isLit && day > 5 && day < LOOK_DAYS - 5) peaks[id] = day;
  }
  return peaks;
}
