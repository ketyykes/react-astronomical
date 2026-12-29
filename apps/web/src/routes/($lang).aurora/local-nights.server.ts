import type { AuroraForecast } from "@/lib/aurora/aurora-forecast.server";
import { getDisplayKp } from "@/lib/aurora/display-kp";
import type { AuroraChance, AuroraNight, BestStretch } from "@/lib/aurora/nights.server";
import type { AuroraPlace } from "@/lib/aurora/places";
import { formatTime, getLocalDate, getWallClock } from "@/lib/format-time";

const HOUR = 3_600_000;
// 快天亮時，剩這麼短就看下一晚是不是更值得回答
const MIN_REMAINING_MS = 2 * HOUR;
// 由低到高，都看不到時不分高低
const CHANCES: AuroraChance[] = ["slim", "low", "fair", "good"];

/** 當地時間（HH:MM）的起訖，以及它們是不是在這一晚的隔天 */
export interface LocalPeriod {
  start: string;
  end: string;
  startsNextDay: boolean;
  endsNextDay: boolean;
}

type DarkNight = Exclude<AuroraNight, { darkness: "none" }>;

/** 每一晚都相同的條件；最好的一段換成當地時間 */
interface LocalConditions extends Pick<DarkNight, "chance" | "kp" | "cloud" | "moon"> {
  best: (LocalPeriod & Omit<BestStretch, "start" | "end">) | null;
}

export type LocalDarkNight =
  | ({ date: string; darkness: "night"; isInProgress: boolean } & LocalPeriod & LocalConditions)
  | ({ date: string; darkness: "allDay" } & LocalConditions);
export type LocalNight = LocalDarkNight | { date: string; darkness: "none" };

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
  probability: { time: string; overhead: number; poleward: number } | null;
  nights: LocalNight[];
  // 頁面開頭回答的那一晚，是 nights 的第幾個
  tonight: number;
}

/** 這一晚的機會與 Kp 是不是都比不上另一晚；一樣好時算比不上 */
function isNoBetter(night: DarkNight, other: DarkNight): boolean {
  const getRank = ({ chance, best }: DarkNight) =>
    CHANCES.indexOf(chance) * 10 + (best ? getDisplayKp(best.kp.max, best.kp.stormScale) : 0);
  return getRank(night) <= getRank(other);
}

/** 頁面開頭回答哪一晚：正在進行的夜晚快結束時，除非剩下的時段比較好，不然回答下一晚 */
function getTonightIndex([first, second]: AuroraNight[], now: Date): 0 | 1 {
  if (first.darkness !== "night" || second.darkness === "none" || first.start > now) {
    return 0;
  }
  const isAlmostOver = first.end.getTime() - now.getTime() < MIN_REMAINING_MS;
  return isAlmostOver && isNoBetter(first, second) ? 1 : 0;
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
    if (night.darkness === "none") {
      return night;
    }
    const { date, chance, best, kp, cloud, moon } = night;
    // 進行中的夜晚過了午夜，當地已經是隔天，剩下的時刻就不再說是隔天
    const today = isInProgress(night) ? getLocalDate(now, timeZone) : date;
    const toPeriod = ({ start, end }: { start: Date; end: Date }): LocalPeriod => ({
      start: format(start),
      end: format(end),
      startsNextDay: getLocalDate(start, timeZone) > today,
      endsNextDay: getLocalDate(end, timeZone) > today,
    });
    const conditions: LocalConditions = {
      chance,
      best: best && { ...best, ...toPeriod(best) },
      kp,
      cloud,
      moon,
    };
    if (night.darkness === "allDay") {
      return { date, darkness: "allDay", ...conditions };
    }
    return {
      date,
      darkness: "night",
      isInProgress: isInProgress(night),
      ...toPeriod(night),
      ...conditions,
    };
  };

  const [first] = nights;
  return {
    offset,
    offsetChange: getOffsetChange(),
    // 整天夠暗的日子由正午開始算，第一筆就是現在這一段
    isDarkNow: first.darkness === "allDay" || isInProgress(first),
    probability: map && { time: format(map.forecastAt), ...map.places[place.id] },
    nights: nights.map(toLocalNight),
    tonight: getTonightIndex(nights, now),
  };
}
