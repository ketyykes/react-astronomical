import {
  Body,
  Illumination,
  Observer,
  SearchAltitude,
  SearchHourAngle,
  SearchRiseSet,
} from "astronomy-engine";

import {
  getHorizontalPosition,
  getLatestNoon,
  getNightStart,
  toMinute,
} from "@/lib/astronomy/tonight.server";
import type { City, CityId } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";
import { getCloudCover, getForecast, type WeatherForecast } from "@/lib/weather.server";

// 適合、看運氣、不適合；沒有足夠的雲量預報時為 unknown
export type StargazingRating = "good" | "mixed" | "poor" | "unknown";

export interface StargazingHour {
  // 整點
  time: Date;
  // 總雲量（%）
  cloud: number | null;
  // 該整點天色是否全暗
  isDark: boolean;
  isMoonUp: boolean;
}

/** 月亮在某段時間裡全程、部分時間，或都不在天上 */
export type MoonPresence = "all" | "part" | "none";

export interface StargazingWindow {
  start: Date;
  end: Date;
  // 平均總雲量（%）
  cloud: number;
}

export interface StargazingNight {
  // 入夜當天的當地日期，YYYY-MM-DD
  date: string;
  // 天黑的起訖；整晚不會全暗時，改為太陽最低的時刻前後各 2 小時
  dark: { start: Date; end: Date };
  hasDarkness: boolean;
  // 天黑時段已結束，但還沒日出；此時等級為 unknown
  isOver: boolean;
  // 日落到日出之間的整點
  hours: StargazingHour[];
  // 月亮被照亮的比例，0 至 1
  moonIllumination: number;
  rating: StargazingRating;
  // 雲量最少的時段；不適合或無法判斷時為 null
  window: StargazingWindow | null;
  // 還沒過去的天黑時段裡最低的雲量（%），不適合時不含太短的放晴；沒有預報時為 null
  minCloud: number | null;
  // 不適合時，第一個 70% 以上的整點
  cloudyFrom: Date | null;
  // 不適合時，不到 30 分鐘而沒有算進去的放晴（最後一段）所在的整點
  briefBreak: Date | null;
  // 只因為離天亮不到 2 小時而不列為適合
  isTooLate: boolean;
  // 天黑時段與建議時段裡月亮在不在天上；沒有建議時段時為 null
  darkMoon: MoonPresence;
  windowMoon: MoonPresence | null;
  // 建議時段內月亮在天上，且被照亮超過一半
  isMoonlit: boolean;
  // 逐時預報只涵蓋部分天黑時段時，預報結束的時刻；完整涵蓋或沒有預報時為 null
  forecastEnd: Date | null;
}

export interface Stargazing {
  // 來源更新預報的時刻；沒有可用的預報時為 null
  updatedAt: Date | null;
  // 今晚與接下來兩晚
  nights: StargazingNight[];
}

// 太陽低於此仰角（度）才算天黑
export const STARGAZING_SUN_ALTITUDE = -12;
export const CLEAR_CLOUD_COVER = 30;
export const CLOUDY_CLOUD_COVER = 70;
// 更短的放晴來不及使用，逐時預報也沒有這麼準
export const MIN_BREAK_MINUTES = 30;

const HOUR = 3_600_000;
const NIGHT_COUNT = 3;
const MIN_WINDOW = 2 * HOUR;
const MIN_BREAK = MIN_BREAK_MINUTES * 60_000;
// 大氣折射與月面半徑讓月亮在中心低於地平線時就已升起，與月出時刻的定義一致
const MOONRISE_ALTITUDE = -0.833;

// 只由日期與地點決定的部分
interface NightSky extends Pick<
  StargazingNight,
  "date" | "dark" | "hasDarkness" | "moonIllumination"
> {
  hours: Omit<StargazingHour, "cloud">[];
  // 各整點與天黑起訖時刻的月亮；只看整點會漏掉最後一小時內升起的月亮
  moonSamples: { time: Date; isMoonUp: boolean }[];
}

// 逐時雲量是整點當下的數值，以它代表接下來的一小時；頭尾只算天黑的部分
interface Slot {
  start: number;
  end: number;
  cloud: number;
}

function getDarkPeriod(nightStart: Date, observer: Observer) {
  const search = (direction: 1 | -1) =>
    toMinute(SearchAltitude(Body.Sun, observer, direction, nightStart, 1, STARGAZING_SUN_ALTITUDE));
  const start = search(-1);
  const end = search(1);
  if (start && end) {
    return { dark: { start, end }, hasDarkness: true };
  }

  // 太陽時角 12 時最低
  const lowest = toMinute(SearchHourAngle(Body.Sun, observer, 12, nightStart).time)!.getTime();
  return {
    dark: { start: new Date(lowest - MIN_WINDOW), end: new Date(lowest + MIN_WINDOW) },
    hasDarkness: false,
  };
}

function computeNightSky(nightStart: Date, city: City): NightSky {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const { dark, hasDarkness } = getDarkPeriod(nightStart, observer);
  const sunset = SearchRiseSet(Body.Sun, observer, -1, nightStart, 1)?.date ?? dark.start;
  const sunrise = SearchRiseSet(Body.Sun, observer, 1, nightStart, 1)?.date ?? dark.end;

  const isMoonUp = (time: Date) =>
    getHorizontalPosition(Body.Moon, time, observer).altitude > MOONRISE_ALTITUDE;

  const hours: NightSky["hours"] = [];
  for (let at = Math.ceil(sunset.getTime() / HOUR) * HOUR; at < sunrise.getTime(); at += HOUR) {
    const time = new Date(at);
    hours.push({
      time,
      isDark: hasDarkness && time >= dark.start && time < dark.end,
      isMoonUp: isMoonUp(time),
    });
  }

  const middle = new Date((dark.start.getTime() + dark.end.getTime()) / 2);
  return {
    date: getLocalDate(nightStart, city.timeZone),
    dark,
    hasDarkness,
    hours,
    moonSamples: [
      ...hours,
      ...[dark.start, dark.end].map((time) => ({ time, isMoonUp: isMoonUp(time) })),
    ],
    moonIllumination: Illumination(Body.Moon, middle).phase_fraction,
  };
}

const cache = new Map<CityId, { key: number; skies: NightSky[] }>();

// 今晚起的 count 晚；同一城市在同一晚的結果不變，保留算過的以節省 CPU 時間
function getNightSkies(now: Date, city: City, count: number): NightSky[] {
  let nightStart = getNightStart(now, city);
  const key = nightStart.getTime();
  const cached = cache.get(city.id);
  const skies = cached?.key === key ? cached.skies : [];

  for (let index = 0; index < count; index++) {
    skies[index] ??= computeNightSky(nightStart, city);
    // 相鄰正午相隔 23 至 25 小時
    nightStart = getLatestNoon(new Date(nightStart.getTime() + 25 * HOUR), city);
  }
  cache.set(city.id, { key, skies });
  return skies.slice(0, count);
}

// 依條件切成連續的區段；缺資料的整點也會切斷
function getRuns(slots: Slot[], matches: (slot: Slot) => boolean): Slot[][] {
  const runs: Slot[][] = [];
  let previousEnd: number | null = null;
  for (const slot of slots) {
    if (!matches(slot)) {
      previousEnd = null;
      continue;
    }
    if (slot.start === previousEnd) {
      runs[runs.length - 1].push(slot);
    } else {
      runs.push([slot]);
    }
    previousEnd = slot.end;
  }
  return runs;
}

function toWindow(slots: Slot[]): StargazingWindow {
  const start = slots[0].start;
  const end = slots[slots.length - 1].end;
  const total = slots.reduce((sum, slot) => sum + slot.cloud * (slot.end - slot.start), 0);
  return { start: new Date(start), end: new Date(end), cloud: total / (end - start) };
}

// 進行中的那一小時只算剩下的部分
function isLongEnough({ start, end }: { start: Date; end: Date }, now: Date, length = MIN_WINDOW) {
  return end.getTime() - Math.max(start.getTime(), now.getTime()) >= length;
}

/** 起訖時刻也算在內 */
function getMoonPresence(
  samples: NightSky["moonSamples"],
  { start, end }: { start: Date; end: Date },
): MoonPresence {
  const during = samples.filter(({ time }) => time >= start && time <= end);
  if (during.every(({ isMoonUp }) => isMoonUp)) return "all";
  return during.some(({ isMoonUp }) => isMoonUp) ? "part" : "none";
}

// 平均雲量最少的時段；相同時取較長的，再相同取較早的
function getClearestWindow(windows: StargazingWindow[]): StargazingWindow {
  const getLength = ({ start, end }: StargazingWindow) => end.getTime() - start.getTime();
  // 來源的雲量只到小數一位，差距更小時視為相同，避免浮點誤差影響選擇
  const [clearest] = [...windows].sort(
    (a, b) => Math.round((a.cloud - b.cloud) * 100) || getLength(b) - getLength(a),
  );
  return clearest;
}

const isCloudy = ({ cloud }: Slot) => cloud >= CLOUDY_CLOUD_COVER;

// 連續 2 小時以上少於 30% 為適合；沒有連續 30 分鐘以上低於 70% 為不適合；其他為看運氣
function rateSlots(slots: Slot[], isMostlyForecast: boolean, now: Date) {
  const clearWindows = getRuns(slots, ({ cloud }) => cloud < CLEAR_CLOUD_COVER)
    .map(toWindow)
    .filter((window) => isLongEnough(window, now));
  if (clearWindows.length > 0) {
    return { rating: "good", window: getClearestWindow(clearWindows) } as const;
  }
  // 其餘等級要看整晚；預報不到一半時不下結論
  if (!isMostlyForecast) {
    return { rating: "unknown", window: null } as const;
  }

  // 剩下的時段都低於 70% 時，再短也算
  const hasCloudyHour = slots.some(isCloudy);
  const candidates = getRuns(slots, (slot) => !isCloudy(slot))
    .filter((run) => !hasCloudyHour || isLongEnough(toWindow(run), now, MIN_BREAK))
    .flatMap((run) => getCandidates(run, now));
  if (candidates.length === 0) {
    return { rating: "poor", window: null } as const;
  }
  return { rating: "mixed", window: getClearestWindow(candidates) } as const;
}

// 區段裡任何 2 小時以上的連續時段；不到 2 小時的取整段
function getCandidates(run: Slot[], now: Date): StargazingWindow[] {
  const windows = run
    .flatMap((_, from) => run.slice(from).map((_, count) => run.slice(from, from + count + 1)))
    .map(toWindow)
    .filter((window) => isLongEnough(window, now));
  return windows.length > 0 ? windows : [toWindow(run)];
}

const toHour = (time: number) => Math.floor(time / HOUR) * HOUR;

/** 依雲量判斷天黑時段裡還沒過去的部分；hours 是涵蓋天黑時段的整點。極光頁也用同一套標準 */
export function rateDarkHours(
  hours: Pick<StargazingHour, "time" | "cloud">[],
  dark: StargazingNight["dark"],
  now: Date,
): Pick<
  StargazingNight,
  "rating" | "window" | "minCloud" | "cloudyFrom" | "briefBreak" | "isTooLate" | "forecastEnd"
> {
  // 天黑時段裡還沒過去的每個小時，頭尾只算天黑的部分。來源不提供過去的雲量，
  // 若把快取裡剩下的舊時段也算進去，結果會隨快取的時間而不同，也會推薦已經結束的時段
  const remaining = hours
    .map(({ time, cloud }) => ({
      start: Math.max(time.getTime(), dark.start.getTime()),
      end: Math.min(time.getTime() + HOUR, dark.end.getTime()),
      cloud,
    }))
    .filter(({ start, end }) => end > Math.max(start, now.getTime()));
  const slots = remaining.filter((slot): slot is Slot => slot.cloud !== null);
  const forecastEnd = slots.at(-1)?.end ?? null;

  const { rating, window } = rateSlots(
    slots,
    slots.length > 0 && slots.length * 2 >= remaining.length,
    now,
  );
  // 判斷為不適合時一定有 70% 以上的時段；其餘都是太短的放晴
  const isPoor = rating === "poor";
  const countedSlots = isPoor ? slots.filter(isCloudy) : slots;
  const briefBreak = isPoor ? slots.filter((slot) => !isCloudy(slot)).at(-1) : undefined;
  return {
    rating,
    window,
    minCloud: countedSlots.length > 0 ? Math.min(...countedSlots.map(({ cloud }) => cloud)) : null,
    cloudyFrom: isPoor ? new Date(toHour(countedSlots[0].start)) : null,
    briefBreak: briefBreak ? new Date(toHour(briefBreak.start)) : null,
    isTooLate:
      rating === "mixed" &&
      !isLongEnough(dark, now) &&
      slots.every(({ cloud }) => cloud < CLEAR_CLOUD_COVER),
    forecastEnd:
      forecastEnd !== null && forecastEnd < dark.end.getTime() ? new Date(forecastEnd) : null,
  };
}

function rateNight(sky: NightSky, now: Date, forecast: WeatherForecast | null): StargazingNight {
  const { moonSamples, ...rest } = sky;
  const { dark, moonIllumination } = rest;
  const hours = sky.hours.map((hour) => ({ ...hour, cloud: getCloudCover(forecast, hour.time) }));
  const rated = rateDarkHours(hours, dark, now);
  const windowMoon = rated.window && getMoonPresence(moonSamples, rated.window);
  return {
    ...rest,
    ...rated,
    isOver: dark.end <= now,
    hours,
    darkMoon: getMoonPresence(moonSamples, dark),
    windowMoon,
    isMoonlit: moonIllumination > 0.5 && windowMoon !== null && windowMoon !== "none",
  };
}

/** 只判斷今晚，首頁使用 */
export function getStargazingTonight(
  now: Date,
  city: City,
  forecast: WeatherForecast | null,
): StargazingNight {
  return rateNight(getNightSkies(now, city, 1)[0], now, forecast);
}

/** 今晚與接下來兩晚的天色、月光、雲量與判斷；沒有預報時仍有天色與月亮 */
export function getStargazing(now: Date, city: City, forecast: WeatherForecast | null): Stargazing {
  const nights = getNightSkies(now, city, NIGHT_COUNT).map((sky) => rateNight(sky, now, forecast));
  // 舊資料已無法判斷任何一晚時，視同沒有天氣資料
  const hasForecast = nights.some(({ rating }) => rating !== "unknown");
  return { updatedAt: hasForecast && forecast ? forecast.updatedAt : null, nights };
}

/** 取得預報並判斷；頁面與 API 共用 */
export async function loadStargazing(now: Date, city: City): Promise<Stargazing> {
  return getStargazing(now, city, await getForecast(city, now));
}
