import { AngleFromSun, Body, SearchRelativeLongitude } from "astronomy-engine";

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

// 衝後這幾天內還是最好看的時候，不催人把握時間
const PEAK_DAYS = 30;

/**
 * rising 衝前愈來愈亮、peak 衝剛過、fading 衝後愈來愈暗、fair 看得到但不特別亮、
 * brief 離太陽很近，只有天剛黑或天亮前看得到、low 整晚都太低、hidden 離太陽太近
 */
export type MarsViewing = "rising" | "peak" | "fading" | "fair" | "brief" | "low" | "hidden";

/** 現在適不適合看；isVisibleTonight 是今晚在所選城市看不看得到，結論才不會和今晚的時段矛盾 */
export function getMarsViewing(
  now: Date,
  { magnitude }: MarsStatus,
  { time }: MarsOpposition,
  isVisibleTonight: boolean,
): MarsViewing {
  if (AngleFromSun(Body.Mars, now) < MIN_SUN_ANGLE) {
    return isVisibleTonight ? "brief" : "hidden";
  }
  if (!isVisibleTonight) {
    return "low";
  }
  if (magnitude > BRIGHT_MAGNITUDE) {
    return "fair";
  }
  if (time.getTime() - now.getTime() < RISING_DAYS * DAY) {
    return "rising";
  }
  const previous = SearchRelativeLongitude(
    Body.Mars,
    0,
    new Date(now.getTime() - PEAK_DAYS * DAY),
  ).date;
  return previous <= now ? "peak" : "fading";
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
