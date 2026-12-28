import type { AuroraForecast } from "@/lib/aurora/aurora-forecast.server";
import type { AuroraNight, NightKp, NightMoon } from "@/lib/aurora/nights.server";
import type { AuroraPlace } from "@/lib/aurora/places";
import { formatTime, getLocalDate, getWallClock } from "@/lib/format-time";

const HOUR = 3_600_000;

export type LocalNight =
  | {
      date: string;
      darkness: "night";
      start: string;
      end: string;
      endsNextDay: boolean;
      isInProgress: boolean;
      kp: NightKp | null;
      moon: NightMoon;
    }
  | { date: string; darkness: "allDay"; kp: NightKp | null; moon: NightMoon }
  | { date: string; darkness: "none" };

export interface LocalNights {
  // 比台灣快（正）或慢（負）幾小時
  hoursFromTaipei: number;
  hoursFromUtc: number;
  // 現在天色是否夠暗
  isDarkNow: boolean;
  // 模型的機率與對應的當地時刻；取不到時為 null
  chance: { time: string; overhead: number; poleward: number } | null;
  nights: LocalNight[];
}

/**
 * 把各地點的時刻換成當地時間的文字（HH:MM）。
 *
 * 在伺服器換算而不是在瀏覽器：加拿大西部 2026 年才改成全年固定的時間，
 * 時區資料較舊的瀏覽器會差一小時，也會和伺服器輸出的內容不一致
 */
export function getLocalNights(
  { nights, map }: Pick<AuroraForecast, "nights" | "map">,
  place: AuroraPlace,
  now: Date,
): LocalNights {
  const { timeZone } = place;
  const format = (date: Date) => formatTime(date, "en", timeZone);
  const getHoursFrom = (zone: string) =>
    (getWallClock(now.getTime(), timeZone) - getWallClock(now.getTime(), zone)) / HOUR;

  const isInProgress = (night: AuroraNight) => night.darkness === "night" && night.start <= now;
  const toLocalNight = (night: AuroraNight): LocalNight => {
    if (night.darkness !== "night") {
      return night;
    }
    return {
      ...night,
      start: format(night.start),
      end: format(night.end),
      endsNextDay: getLocalDate(night.end, timeZone) !== night.date,
      isInProgress: isInProgress(night),
    };
  };

  return {
    hoursFromTaipei: getHoursFrom("Asia/Taipei"),
    hoursFromUtc: getHoursFrom("UTC"),
    // 整天夠暗的日子由正午開始算，第一筆就是現在這一段
    isDarkNow: nights[0].darkness === "allDay" || isInProgress(nights[0]),
    chance: map && { time: format(map.forecastAt), ...map.places[place.id] },
    nights: nights.map(toLocalNight),
  };
}
