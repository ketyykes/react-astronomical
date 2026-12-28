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
      startsNextDay: boolean;
      endsNextDay: boolean;
      isInProgress: boolean;
      kp: NightKp | null;
      moon: NightMoon;
    }
  | { date: string; darkness: "allDay"; kp: NightKp | null; moon: NightMoon }
  | { date: string; darkness: "none" };

/** 比台灣與世界時快（正）或慢（負）幾小時 */
export interface LocalOffset {
  fromTaipei: number;
  fromUtc: number;
}

export interface LocalNights {
  offset: LocalOffset;
  // 這三晚之間開始或結束夏令時間時，改變的當地日期與之後的時差
  offsetChange: (LocalOffset & { date: string }) | null;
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
  const getOffset = (date: Date): LocalOffset => {
    const time = date.getTime();
    const getHoursFrom = (zone: string) =>
      (getWallClock(time, timeZone) - getWallClock(time, zone)) / HOUR;
    return { fromTaipei: getHoursFrom("Asia/Taipei"), fromUtc: getHoursFrom("UTC") };
  };
  const offset = getOffset(now);

  const getOffsetChange = () => {
    const lastEnd = nights.flatMap((night) => (night.darkness === "night" ? night.end : [])).at(-1);
    if (!lastEnd || getOffset(lastEnd).fromUtc === offset.fromUtc) {
      return null;
    }
    // 時差只在整點改變，逐時往前找到最早的一個
    let time = Math.floor(lastEnd.getTime() / HOUR) * HOUR;
    while (getOffset(new Date(time - HOUR)).fromUtc !== offset.fromUtc) {
      time -= HOUR;
    }
    const date = new Date(time);
    return { ...getOffset(date), date: getLocalDate(date, timeZone) };
  };

  const isInProgress = (night: AuroraNight) => night.darkness === "night" && night.start <= now;
  const toLocalNight = (night: AuroraNight): LocalNight => {
    if (night.darkness !== "night") {
      return night;
    }
    return {
      ...night,
      start: format(night.start),
      end: format(night.end),
      startsNextDay: getLocalDate(night.start, timeZone) !== night.date,
      endsNextDay: getLocalDate(night.end, timeZone) !== night.date,
      isInProgress: isInProgress(night),
    };
  };

  return {
    offset,
    offsetChange: getOffsetChange(),
    // 整天夠暗的日子由正午開始算，第一筆就是現在這一段
    isDarkNow: nights[0].darkness === "allDay" || isInProgress(nights[0]),
    chance: map && { time: format(map.forecastAt), ...map.places[place.id] },
    nights: nights.map(toLocalNight),
  };
}
