import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { formatDate, formatTime, getDaysBetween } from "@/lib/format-time";

import type { MoonYearPage } from "../moon-year-page.server";

/** 第一個畫面的答案：幾次滿月、哪一次最大、中秋的月亮哪一天最圓，以及超級月亮 */
export function MoonYearAnswer({ page }: { page: MoonYearPage }) {
  const { t } = useTranslation("moon-year");
  const { locale } = useLocale();
  const { year, city, fullMoons, largest, midAutumn } = page;
  const format = (date: string) => formatDate(new Date(date), locale, "UTC");
  const supers = fullMoons.filter(({ tags }) => tags.includes("super"));

  const { fullMoon } = midAutumn;
  const days = getDaysBetween(midAutumn.date, fullMoon.date);
  let key: "same" | "next" | "other" = "other";
  if (days === 0) key = "same";
  if (days === 1) key = "next";

  return (
    <div data-testid="moon-year-answer" className="space-y-4">
      <p className="text-2xl leading-snug font-bold text-balance">
        {t("summary.total", { year, number: fullMoons.length, date: format(largest.date) })}
      </p>
      <p className="text-lg leading-relaxed text-pretty">
        {t(`summary.midAutumn.${key}`, {
          festival: format(midAutumn.date),
          date: format(fullMoon.date),
          time: formatTime(fullMoon.time, locale, city.timeZone),
        })}
      </p>
      <p className="text-lg leading-relaxed text-pretty">
        {t("summary.super", {
          number: supers.length,
          dates: new Intl.ListFormat(locale).format(supers.map(({ date }) => format(date))),
        })}
      </p>
    </div>
  );
}
