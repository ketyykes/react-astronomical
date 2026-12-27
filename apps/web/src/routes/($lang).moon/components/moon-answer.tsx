import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { MoonQuarterEvent, MoonState } from "@/lib/astronomy/moon.server";
import type { City } from "@/lib/cities";
import { formatFullDate } from "@/lib/eclipse-format";
import { formatDate, formatTime } from "@/lib/format-time";

import { getDaysBetween, getLocalDate } from "../local-date";

/** 開頭的答案：目前月相，以及下一次滿月與新月，每句都可單獨引用 */
export function MoonAnswer({
  now,
  today,
  moon,
  quarters,
  city,
}: {
  now: Date;
  today: string;
  moon: MoonState;
  quarters: MoonQuarterEvent[];
  city: City;
}) {
  const { t } = useTranslation(["moon", "sky", "cities"]);
  const { locale } = useLocale();
  // 朔弦望前後約半天都會取得這四個名稱，與精確時刻不一定同一天
  const isNearQuarter = ["new", "firstQuarter", "full", "lastQuarter"].includes(moon.phase);

  function getCountdown(time: Date): string {
    const days = getDaysBetween(today, getLocalDate(time, city.timeZone));
    if (days === 0) {
      return t("answer.today");
    }
    if (days === 1) {
      return t("answer.tomorrow");
    }
    return t("answer.days", { days });
  }

  // 依時間排列，先發生的在前
  const nextQuarters = quarters.slice(0, 4).filter(({ name }) => name === "full" || name === "new");

  return (
    <div className="space-y-4 text-lg leading-relaxed text-pretty">
      <p>
        {t(isNearQuarter ? "answer.near" : "answer.now", {
          city: t(`cities:${city.id}`),
          date: formatDate(now, locale, city.timeZone),
          time: formatTime(now, locale, city.timeZone),
          phase: t(`sky:moonPhases.${moon.phase}`),
          percent: Math.round(moon.illumination * 100),
        })}
      </p>
      {nextQuarters.map(({ name, time }) => (
        <p key={name}>
          {t("answer.next", {
            phase: t(`sky:moonPhases.${name}`),
            date: formatFullDate(time, locale, city.timeZone),
            time: formatTime(time, locale, city.timeZone),
            countdown: getCountdown(time),
          })}
        </p>
      ))}
    </div>
  );
}
