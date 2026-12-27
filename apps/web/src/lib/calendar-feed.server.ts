import i18next from "i18next";

import { localizePath, type Locale } from "@/i18n/config";
import { getVisibleLunarObscuration } from "@/lib/astronomy/eclipse-simulation.server";
import { getUpcomingEvents, type SkyEvent } from "@/lib/astronomy/upcoming-events.server";
import type { City } from "@/lib/cities";
import { getFullSeconds, getPercent } from "@/lib/eclipse-format";
import { formatTime } from "@/lib/format-time";
import resources from "@/locales";

const DAY = 86_400_000;
const MINUTE = 60_000;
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
    time: formatTime(toMinute(event.time), locale, city.timeZone),
  };

  if (event.type === "fullMoon") {
    return { summary: t("fullMoon"), description: t("calendar.description.fullMoon", values) };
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
  const { eclipse } = event;

  if (eclipse.type === "solar") {
    const view = eclipse.cities[city.id]!;
    let summary: string = eclipses(`solar.${view.kind}`);
    if (view.kind !== "total") {
      summary = t("calendar.eclipse", { kind: summary, percent: getPercent(view.obscuration) });
    }
    return { summary, description: t("calendar.description.solar", values) };
  }

  const view = eclipse.cities[city.id]!;
  let summary: string = eclipses(`lunar.${eclipse.kind}`);
  // 看得到全食時不需要遮蔽比例；全食時月亮在地平線下的，只能算月偏食
  if (eclipse.kind !== "total" || getFullSeconds(eclipse.contacts, view) === 0) {
    const kind = eclipse.kind === "total" ? eclipses("lunar.partial") : summary;
    const percent = getPercent(getVisibleLunarObscuration(eclipse, city.id));
    summary = t("calendar.eclipse", { kind, percent });
  }
  const isPeakVisible = Date.parse(eclipse.peak) === event.time.getTime();
  const key = isPeakVisible ? "lunar" : "lunarHidden";
  return { summary, description: t(`calendar.description.${key}`, values) };
}

function getEventLines(event: SkyEvent, city: City, locale: Locale, origin: string): string[] {
  const { summary, description } = getText(event, city, locale);
  const url = `${origin}${localizePath(event.path, locale)}?city=${city.id}`;
  // 同一場流星雨每年的代稱相同，需加上年份
  const id = event.type === "meteorShower" ? `${event.id}-${event.year}` : event.id;

  return [
    "BEGIN:VEVENT",
    `UID:${id}-${city.id}@skywell`,
    // 用事件自身的時間，讓相同內容產生相同輸出
    `DTSTAMP:${formatUtc(event.time)}`,
    `DTSTART:${formatUtc(event.begin)}`,
    `DTEND:${formatUtc(event.end)}`,
    `SUMMARY:${escapeText(summary)}`,
    `DESCRIPTION:${escapeText(`${description}\n${url}`)}`,
    `URL:${url}`,
    "END:VEVENT",
  ];
}

/** 自 from 起一年內、該城市天象的 iCalendar（RFC 5545）內容 */
export function buildCalendarFeed({
  from,
  city,
  locale,
  origin,
}: {
  from: Date;
  city: City;
  locale: Locale;
  origin: string;
}): string {
  const cityName = i18n.getFixedT(locale, "cities")(city.id);
  const name = i18n.getFixedT(locale, "events")("calendar.name", { city: cityName });
  const events = getUpcomingEvents(from, city, { until: new Date(from.getTime() + 365 * DAY) });

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Skywell//Sky Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(name)}`,
    `X-WR-TIMEZONE:${city.timeZone}`,
    "REFRESH-INTERVAL;VALUE=DURATION:P1D",
    "X-PUBLISHED-TTL:P1D",
    ...events.flatMap((event) => getEventLines(event, city, locale, origin)),
    "END:VCALENDAR",
  ];
  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}
