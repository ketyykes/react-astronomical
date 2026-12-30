// 某個時刻朝哪邊看得到什麼；瀏覽器拖曳時間時使用，不可匯入天文函式庫
import type { ConstellationId, NamedStarId } from "@/lib/astronomy/sky-chart.server";
import {
  getBodyPosition,
  getMoonLight,
  getStarPosition,
  PLANETS,
  type SkyFrame,
  type StarData,
} from "@/lib/astronomy/sky-frame";
import type { SkyDirection } from "@/lib/astronomy/sky-geometry";
import type { NakedEyePlanet } from "@/lib/astronomy/tonight.server";

/**
 * 天色：day 太陽在地平線上；bright 日落後還太亮；
 * dusk 夠暗，看得到行星與亮星；dark 天黑；night 全黑。門檻是太陽低於 6、12、18 度
 */
export type SkyLight = "day" | "bright" | "dusk" | "dark" | "night";

export type SkyItem = SkyDirection &
  (
    | { kind: "planet"; id: NakedEyePlanet }
    | { kind: "moon"; id: "moon" }
    | { kind: "star"; id: NamedStarId }
    | { kind: "constellation"; id: ConstellationId }
  );

export const SKY_SIDES = ["overhead", "e", "s", "w", "n"] as const;
export type SkySide = (typeof SKY_SIDES)[number];

export interface SkyView {
  light: SkyLight;
  // 天色夠暗時在天上的行星，由高到低
  planets: NakedEyePlanet[];
  // 在地平線上、但低得不容易看到的行星
  lowPlanets: NakedEyePlanet[];
  // 月面上緣在不在地平線上
  isMoonUp: boolean;
  moonIllumination: number;
  // 每個方位看得到的東西：行星、月亮、亮星、星座，各自由高到低。天色不夠暗時是空的
  sides: Record<SkySide, SkyItem[]>;
}

// 太陽上緣碰到平坦的地平線時，中心的仰角（度），含大氣折射
const HORIZON = -0.833;
// 比這個仰角（度）低的容易被擋住，也被較厚的大氣減弱
const MIN_ALTITUDE = 10;
// 星座取整個星座的中央，太低時大半還在地平線下
const MIN_CONSTELLATION_ALTITUDE = 20;
const OVERHEAD_ALTITUDE = 65;
const MINUTE = 60_000;

export function getSkyLight(frame: SkyFrame, time: number): SkyLight {
  const { altitude } = getBodyPosition(frame, "sun", time);
  if (altitude >= HORIZON) return "day";
  if (altitude >= -6) return "bright";
  if (altitude >= -12) return "dusk";
  return altitude >= -18 ? "dark" : "night";
}

export const isDarkEnough = (light: SkyLight) => light !== "day" && light !== "bright";

export function getSide({ altitude, azimuth }: SkyDirection): SkySide {
  if (altitude >= OVERHEAD_ALTITUDE) return "overhead";
  return (["n", "e", "s", "w"] as const)[Math.round(azimuth / 90) % 4];
}

/** 高到容易看見 */
export const isHighEnough = ({ kind, altitude }: SkyItem) =>
  altitude >= (kind === "constellation" ? MIN_CONSTELLATION_ALTITUDE : MIN_ALTITUDE);

/** 天空中所有可能列出的東西，包含在地平線下的；同類由高到低 */
export function getSkyItems(data: StarData, frame: SkyFrame, time: number): SkyItem[] {
  const planets = PLANETS.map((id): SkyItem => ({
    kind: "planet",
    id,
    ...getBodyPosition(frame, id, time),
  }));
  const moon: SkyItem = { kind: "moon", id: "moon", ...getBodyPosition(frame, "moon", time) };
  const stars = data.namedStars.map(([id, ra, dec]): SkyItem => ({
    kind: "star",
    id: id as NamedStarId,
    ...getStarPosition(frame, ra, dec, time),
  }));
  const constellations = data.constellationLabels.map(([id, ra, dec]): SkyItem => ({
    kind: "constellation",
    id: id as ConstellationId,
    ...getStarPosition(frame, ra, dec, time),
  }));
  return [planets, [moon], stars, constellations].flatMap((items) =>
    items.sort((a, b) => b.altitude - a.altitude),
  );
}

/** 月面上緣在不在地平線上 */
export const isMoonUp = (frame: SkyFrame, time: number) =>
  getBodyPosition(frame, "moon", time).altitude >= HORIZON;

export function getSkyView(data: StarData, frame: SkyFrame, time: number): SkyView {
  const light = getSkyLight(frame, time);
  const allItems = isDarkEnough(light) ? getSkyItems(data, frame, time) : [];
  const items = allItems.filter(isHighEnough);
  const getPlanets = (list: SkyItem[]) =>
    list.flatMap((item) => (item.kind === "planet" ? item.id : []));
  const sides = Object.fromEntries(
    SKY_SIDES.map((side) => [side, items.filter((item) => getSide(item) === side)]),
  ) as SkyView["sides"];

  return {
    light,
    planets: getPlanets(items),
    lowPlanets: getPlanets(allItems.filter((item) => item.altitude >= 0 && !isHighEnough(item))),
    isMoonUp: isMoonUp(frame, time),
    moonIllumination: getMoonLight(frame, time).illumination,
    sides,
  };
}

/** 這一天裡，time 之後天色第一次夠暗的時刻（毫秒，進位到分）；沒有時為 null */
export function findDarkness(frame: SkyFrame, time: number): number | null {
  for (let from = Math.ceil(time / MINUTE) * MINUTE; from <= frame.end; from += 5 * MINUTE) {
    if (!isDarkEnough(getSkyLight(frame, from))) continue;
    // 5 分鐘內的第一分鐘
    let first = from;
    while (first - MINUTE >= time && isDarkEnough(getSkyLight(frame, first - MINUTE))) {
      first -= MINUTE;
    }
    return first;
  }
  return null;
}
