import { AngleFromSun, Body } from "astronomy-engine";

import type { MarsOpposition, MarsStatus } from "@/lib/astronomy/mars.server";
import { getSinglePlanetNight } from "@/lib/astronomy/planets.server";
import { getNightStart } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

const DAY = 86_400_000;
// 與太陽的夾角小於這個角度時，火星會被曙暮光蓋過
const MIN_SUN_ANGLE = 30;
// 亮過 0 等的恆星只有 4 顆
const BRIGHT_MAGNITUDE = 0;
// 遠小於兩次衝的間隔（約 780 天），足以分辨是衝前還是衝後
const RISING_DAYS = 300;

/** rising 衝前愈來愈亮、fading 衝後愈來愈暗、fair 看得到但不特別亮、hidden 離太陽太近 */
export type MarsViewing = "rising" | "fading" | "fair" | "hidden";

export function getMarsViewing(
  now: Date,
  { magnitude }: MarsStatus,
  { time }: MarsOpposition,
): MarsViewing {
  if (AngleFromSun(Body.Mars, now) < MIN_SUN_ANGLE) {
    return "hidden";
  }
  if (magnitude > BRIGHT_MAGNITUDE) {
    return "fair";
  }
  return time.getTime() - now.getTime() < RISING_DAYS * DAY ? "rising" : "fading";
}

/** 今晚與火星衝那晚的觀看時段；衝離現在還很久時不列，為 null */
export function getMarsNights(now: Date, opposition: Date, city: City) {
  const isNear = opposition.getTime() - now.getTime() < RISING_DAYS * DAY;
  return {
    tonight: getMarsNight(now, city),
    opposition: isNear ? getMarsNight(opposition, city) : null,
  };
}

export type MarsNight = ReturnType<typeof getMarsNight>;

function getMarsNight(time: Date, city: City) {
  return {
    // 入夜當天的當地日期；火星衝在清晨時，屬於前一天晚上
    date: getLocalDate(getNightStart(time, city), city.timeZone),
    planet: getSinglePlanetNight("mars", time, city),
  };
}
