import { useTranslation } from "react-i18next";

import { useElapsedMs } from "@/hooks/use-elapsed-ms";
import { useLocale } from "@/hooks/use-locale";
import {
  getNextDay,
  STREETS,
  type StreetSunset,
  VIEW_MINUTES,
} from "@/lib/astronomy/street-sunsets";
import { addDays } from "@/lib/calendar-date";
import { getDirectionKey } from "@/lib/direction";
import { formatFullDate, formatTime, getLocalDate } from "@/lib/format-time";
import { TAIWAN_TIME_ZONE } from "@/lib/sun-spots/spot-format";

import { SunsetDays } from "./sunset-days";

const MINUTE = 60_000;

/** 第一個畫面的答案：今天、明天或下一次懸日在哪條街、幾點；兩條街同一天時都列出 */
export function NextSunset({ upcoming, now }: { upcoming: StreetSunset[]; now: Date }) {
  const { t } = useTranslation(["street-sunsets", "common"]);
  const { locale } = useLocale();
  const current = now.getTime() + useElapsedMs(now, MINUTE);

  const candidates = upcoming.flatMap((event) => {
    const day = getNextDay(event, current);
    return day ? [{ ...event, ...day }] : [];
  });
  // 頁面開著好幾個月才會沒有，那時候不寫結論
  if (candidates.length === 0) return null;

  const date = candidates.map((event) => event.date).sort()[0];
  const events = candidates.filter((event) => event.date === date);
  const today = getLocalDate(new Date(current), TAIWAN_TIME_ZONE);
  const isSoon = date === today || date === addDays(today, 1);
  const places = events
    .map(({ street, time }) =>
      t(isSoon ? "answer.placeAt" : "answer.place", {
        name: t(`streets.${street}.name`),
        place: t(`streets.${street}.place`),
        time: formatTime(new Date(time), locale, TAIWAN_TIME_ZONE),
      }),
    )
    .join(t("answer.separator"));

  const getAnswer = () => {
    if (date === today) return t("answer.today", { places });
    if (date === addDays(today, 1)) return t("answer.tomorrow", { places });
    return t("answer.later", { date: formatFullDate(new Date(date), locale, "UTC"), places });
  };

  return (
    <div data-testid="next-sunset" aria-live="polite" className="max-w-prose space-y-4">
      <p className="text-2xl leading-snug font-bold text-pretty tabular-nums">{getAnswer()}</p>
      {events.map(({ street, days }) => {
        const { azimuth } = STREETS.find(({ id }) => id === street)!;
        return (
          <div key={street} className="space-y-3">
            {events.length > 1 && <h2 className="font-bold">{t(`streets.${street}.name`)}</h2>}
            <SunsetDays days={days} />
            <p className="leading-relaxed text-pretty">
              {t("answer.look", {
                section: t(`streets.${street}.section`),
                direction: t(`common:directions.${getDirectionKey(azimuth)}`),
              })}
            </p>
          </div>
        );
      })}
      <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("answer.tips", { minutes: VIEW_MINUTES })}
      </p>
    </div>
  );
}
