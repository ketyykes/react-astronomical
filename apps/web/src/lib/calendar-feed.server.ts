import i18next from "i18next";

import { localizePath, type Locale } from "@/i18n/config";
import { getLocalEclipse } from "@/lib/astronomy/eclipse-simulation.server";
import { getUpcomingEvents, type SkyEvent } from "@/lib/astronomy/upcoming-events.server";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { getPercent } from "@/lib/eclipse-format";
import { formatNumber } from "@/lib/format-number";
import { formatDate, formatTime, toWholeMinute } from "@/lib/format-time";
import resources from "@/locales/all.server";

const DAY = 86_400_000;
const HOUR = 3_600_000;
const MINUTE = 60_000;
// 事件內容最後修訂的時間（DTSTAMP）；文案或演算法改變時更新
const FEED_REVISED = "20261230T000000Z";
// 滿月與衝在行事曆上最多佔開始看得到後的這段時間，不必占滿整夜
const WHOLE_NIGHT_EVENT_DURATION = 3 * HOUR;
// 流星雨每年的觀賞時段相隔 365 天多，多留幾天才不會在這次結束後、下次納入前出現缺口
const FEED_SPAN = 370 * DAY;
// RFC 5545 的行長上限（UTF-8 位元組，不含 CRLF）
const MAX_LINE_BYTES = 75;

const i18n = i18next.createInstance();
void i18n.init({ resources, interpolation: { escapeValue: false }, initAsync: false });

const encoder = new TextEncoder();

/** TEXT 型別屬性值的跳脫 */
export function escapeText(text: string): string {
  return text.replace(/[\\;,]/g, "\\$&").replaceAll("\n", "\\n");
}

/** 超過 75 位元組時折行，續行以一個空格開頭；以字元為單位切割，不會切斷多位元組字元 */
export function foldLine(line: string): string {
  let folded = "";
  let bytes = 0;

  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > MAX_LINE_BYTES) {
      folded += "\r\n ";
      bytes = 1;
    }
    folded += character;
    bytes += size;
  }
  return folded;
}

// 捨去秒數，與頁面顯示的時刻一致，也避免搜尋誤差讓同一事件每次輸出不同
function toMinute(date: Date): Date {
  return new Date(Math.floor(date.getTime() / MINUTE) * MINUTE);
}

// UTC 時刻，例如 20270103T180000Z
function formatUtc(date: Date): string {
  return toMinute(date)
    .toISOString()
    .replace(/[-:]|\.\d{3}/g, "");
}

function getText(event: SkyEvent, city: City, locale: Locale) {
  const t = i18n.getFixedT(locale, "events");
  const values = {
    city: i18n.getFixedT(locale, "cities")(city.id),
    date: formatDate(event.time, locale, city.timeZone),
    time: formatTime(toMinute(event.time), locale, city.timeZone),
  };

  if (event.type === "fullMoon") {
    return { summary: t(event.type), description: t(`calendar.description.${event.type}`, values) };
  }

  if (event.type === "moonApproach") {
    const sky = i18n.getFixedT(locale, "sky");
    const planet = sky(`planets.${event.planet}`);
    const key = event.side === null ? "moonHidesPlanet" : "moonApproach";
    return {
      summary: t("moonApproach", { planet }),
      description: t(`calendar.description.${key}`, {
        ...values,
        planet,
        side: event.side && sky(`moonSides.${event.side}`),
        separation: formatNumber(event.separation, locale, 1),
      }),
    };
  }

  if (event.type === "opposition" || event.type === "marsOpposition") {
    const planetId = event.type === "opposition" ? event.planet : "mars";
    const planet = i18n.getFixedT(locale, "sky")(`planets.${planetId}`);
    return {
      summary: t(event.type, { planet }),
      description: t(`calendar.description.${event.type}`, {
        ...values,
        planet,
        begin: formatTime(event.begin, locale, city.timeZone),
        end: formatTime(event.end, locale, city.timeZone),
      }),
    };
  }

  if (event.type === "conjunction") {
    const sky = i18n.getFixedT(locale, "sky");
    const [first, second] = event.planets;
    const key = event.isMorning ? "conjunctionMorning" : "conjunctionEvening";
    const direction = getDirectionKey(event.azimuth);
    return {
      summary: t("conjunction", {
        first: sky(`planets.${first}`),
        second: sky(`planets.${second}`),
      }),
      description: t(`calendar.description.${key}`, {
        ...values,
        viewTime: formatTime(event.bestTime, locale, city.timeZone),
        direction: i18n.getFixedT(locale, "common")(`directions.${direction}`),
        altitude: Math.round(event.altitude),
        separation: formatNumber(event.separation, locale, 1),
      }),
    };
  }

  if (event.type === "meteorShower") {
    const meteors = i18n.getFixedT(locale, "meteors");
    // 月光影響為 none 時，月亮可能仍在天上，因此只說最佳時段不受影響
    const moonKey = event.interference === "none" ? "outsideWindow" : event.interference;
    return {
      summary: t("calendar.meteorShower", { name: meteors(`names.${event.id}`) }),
      description: t("calendar.description.meteorShower", {
        rate: event.rate,
        moon: meteors(`moon.${moonKey}`),
      }),
    };
  }

  const eclipses = i18n.getFixedT(locale, "eclipses");
  const { type, kind, obscuration } = getLocalEclipse(event.eclipse, city.id);
  let summary = type === "solar" ? eclipses(`solar.${kind}`) : eclipses(`lunar.${kind}`);
  // 看得到全食時不需要遮蔽比例
  if (kind !== "total") {
    summary = t("calendar.eclipse", { kind: summary, percent: getPercent(obscuration) });
  }

  let key: "solar" | "lunar" | "lunarHidden" = type;
  if (type === "lunar" && toWholeMinute(event.eclipse.peak).getTime() !== event.time.getTime()) {
    key = "lunarHidden";
  }
  return {
    // 英文名稱平常用在句中，單獨當標題時首字要大寫
    summary: summary.charAt(0).toUpperCase() + summary.slice(1),
    description: t(`calendar.description.${key}`, values),
  };
}

function getEventLines(event: SkyEvent, city: City, locale: Locale, origin: string): string[] {
  const { summary, description } = getText(event, city, locale);
  const separator = event.path.includes("?") ? "&" : "?";
  const url = `${origin}${localizePath(event.path, locale)}${separator}city=${city.id}`;
  // 同一場流星雨每年的代稱相同，需加上年份
  const id = event.type === "meteorShower" ? `${event.id}-${event.year}` : event.id;

  let end = event.end;
  if (event.type === "fullMoon" || event.type === "marsOpposition" || event.type === "opposition") {
    end = new Date(
      Math.min(event.begin.getTime() + WHOLE_NIGHT_EVENT_DURATION, event.end.getTime()),
    );
  }

  return [
    "BEGIN:VEVENT",
    `UID:${id}-${city.id}@skywell`,
    `DTSTAMP:${FEED_REVISED}`,
    `DTSTART:${formatUtc(event.begin)}`,
    `DTEND:${formatUtc(end)}`,
    `SUMMARY:${escapeText(summary)}`,
    `DESCRIPTION:${escapeText(`${description}\n${url}`)}`,
    `URL:${url}`,
    "END:VEVENT",
  ];
}

interface FeedOptions {
  city: City;
  locale: Locale;
  // 事件內的網址要用訂閱時的網域
  origin: string;
}

/** 自 from 起一年多（FEED_SPAN）內、該城市天象的 iCalendar（RFC 5545）內容 */
export function buildCalendarFeed({
  from,
  city,
  locale,
  origin,
}: FeedOptions & { from: Date }): string {
  const cityName = i18n.getFixedT(locale, "cities")(city.id);
  const name = i18n.getFixedT(locale, "events")("calendar.name", { city: cityName });
  const events = getUpcomingEvents(from, city, { until: new Date(from.getTime() + FEED_SPAN) });

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Skywell//Sky Events//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${escapeText(name)}`,
    `X-WR-TIMEZONE:${city.timeZone}`,
    "REFRESH-INTERVAL;VALUE=DURATION:P1D",
    "X-PUBLISHED-TTL:P1D",
    ...events.flatMap((event) => getEventLines(event, city, locale, origin)),
    "END:VCALENDAR",
  ];
  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}

// 算一整年的天象約需 20 毫秒，同一天（世界時）內重用。只留當天的，數量不超過城市 × 語系 × 網域
const feeds = new Map<string, string>();
let feedsDate = "";

/** 當天的行事曆內容；同一天內相同條件的請求結果相同 */
export function getCalendarFeed({ now, ...options }: FeedOptions & { now: Date }): string {
  const date = now.toISOString().slice(0, 10);
  if (date !== feedsDate) {
    feeds.clear();
    feedsDate = date;
  }

  const key = [options.city.id, options.locale, options.origin].join(" ");
  let feed = feeds.get(key);
  if (feed === undefined) {
    feed = buildCalendarFeed({ from: new Date(date), ...options });
    feeds.set(key, feed);
  }
  return feed;
}
