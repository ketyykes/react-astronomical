import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { getSunDay, type SunDay } from "@/lib/astronomy/sun-times";
import { addDays } from "@/lib/calendar-date";
import type { City } from "@/lib/cities";
import { formatTime } from "@/lib/format-time";

import {
  formatDifference,
  formatDirection,
  formatDuration,
  formatMoment,
  type SunText,
} from "../sun-format";

const MINUTE = 60_000;

/** 第一個畫面的答案：日出、日落、還有多久，以及白天長度與傍晚的光線。now 為 null 代表看的不是今天 */
export function SunAnswer({ day, city, now }: { day: SunDay; city: City; now: number | null }) {
  const { t } = useTranslation(["sun", "cities", "common"]);
  const { locale } = useLocale();
  const { timeZone } = city;
  const { date, morning, evening } = day;
  const context = { t, locale, timeZone };
  const events = [
    { key: "sunrise", time: morning.horizon, azimuth: day.sunriseAzimuth },
    { key: "sunset", time: evening.horizon, azimuth: day.sunsetAzimuth },
  ] as const;

  const difference = day.daylight - getSunDay(addDays(date, -1), city).daylight;
  const values = {
    golden: formatMoment(evening.golden!, date, context),
    blue: formatMoment(evening.blue!, date, context),
    civil: formatMoment(evening.civil!, date, context),
    dusk: formatMoment(evening.nautical!, date, context),
  };
  const eveningText =
    evening.astronomical === null
      ? t("answer.eveningWithoutDarkness", values)
      : t("answer.evening", { ...values, dark: formatMoment(evening.astronomical, date, context) });

  return (
    <div data-testid="sun-answer" className="space-y-4">
      {/* 換日期或城市時通知螢幕報讀器 */}
      <dl
        aria-live="polite"
        aria-atomic
        className="grid grid-cols-2 gap-4 tabular-nums max-[22.4rem]:grid-cols-1"
      >
        {events.map(({ key, time, azimuth }) => (
          <div key={key}>
            <dt className="text-lg">{t(`answer.${key}`)}</dt>
            <dd>
              <time
                dateTime={new Date(time).toISOString()}
                className="block text-5xl leading-tight font-bold max-[22.4rem]:text-4xl sm:text-6xl sm:leading-tight"
              >
                {formatTime(new Date(time), locale, timeZone)}
              </time>{" "}
              <span className="text-sm text-muted-foreground">
                {t("answer.direction", {
                  direction: formatDirection(azimuth, t),
                  azimuth: Math.round(azimuth),
                })}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      {now !== null && <Countdown day={day} city={city} now={now} />}
      <p className="max-w-prose text-lg leading-relaxed text-pretty tabular-nums">
        {getDaylightText(day.daylight, difference, t)}
        {locale === "en" && " "}
        {eveningText}
      </p>
    </div>
  );
}

function getDaylightText(daylight: number, difference: number, t: SunText): string {
  const length = formatDuration(daylight, t);
  if (Math.abs(difference) < 500) {
    return t("answer.daylight.same", { length });
  }
  return t(difference > 0 ? "answer.daylight.longer" : "answer.daylight.shorter", {
    length,
    difference: formatDifference(difference, t),
  });
}

/** 離日出或日落還有多久 */
function Countdown({ day, city, now }: { day: SunDay; city: City; now: number }) {
  const { t } = useTranslation(["sun", "cities", "common"]);
  const { locale } = useLocale();
  const sunrise = day.morning.horizon;
  const sunset = day.evening.horizon;
  // 不足一分鐘時寫 1 分鐘，不寫 0 分鐘
  const formatRemaining = (time: number) =>
    formatDuration(Math.ceil((time - now) / MINUTE) * MINUTE, t);

  function getText(): string {
    if (now < sunrise) {
      return t("answer.now.beforeSunrise", { duration: formatRemaining(sunrise) });
    }
    if (now < sunset) {
      return t("answer.now.daytime", { duration: formatRemaining(sunset) });
    }
    const tomorrow = getSunDay(addDays(day.date, 1), city).morning.horizon;
    return t("answer.now.afterSunset", {
      time: formatTime(new Date(tomorrow), locale, city.timeZone),
    });
  }

  return <p className="text-2xl leading-snug font-bold text-balance tabular-nums">{getText()}</p>;
}
