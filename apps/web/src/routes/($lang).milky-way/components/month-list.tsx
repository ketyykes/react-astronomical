import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { getBestNights, type MilkyWayNight } from "@/lib/astronomy/milky-way";
import { addDays } from "@/lib/calendar-date";
import type { City } from "@/lib/cities";
import { formatMonth } from "@/lib/format-time";

import {
  formatDuration,
  formatNightDate,
  formatNightWindows,
  type MilkyWayText,
} from "../milky-way-format";

/** 每個月可以看最久的幾晚，沒有時說明原因 */
export function MonthList({ nights, city }: { nights: MilkyWayNight[]; city: City }) {
  const { t } = useTranslation(["milky-way", "sky", "cities", "common"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const context = { t, locale, timeZone: city.timeZone };

  return (
    <ContentSection
      title={t("months.title")}
      note={t("months.note", { city: t(`cities:${city.id}`) })}
    >
      <ol className="divide-y border-y tabular-nums">
        {getBestNights(nights).map(({ month, nights: best, reason }) => (
          <li
            key={month}
            data-testid="month-best"
            className="grid gap-x-4 gap-y-1 py-3 sm:grid-cols-[8rem_1fr] print:break-inside-avoid"
          >
            <span className="text-muted-foreground">
              {formatMonth(new Date(`${month}-01`), locale, "UTC", "short")}
            </span>{" "}
            {reason ? (
              <span className="text-muted-foreground">
                {t("months.none", { reason: t(`reasons.${reason}`) })}
              </span>
            ) : (
              <span className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <span className="font-bold">{formatDates(best, t, locale)}</span>{" "}
                <Longest nights={best} context={context} />
              </span>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-6">
        <Link
          to={getCityPath("/meteor-showers")}
          className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("months.meteors")}
        </Link>
      </p>
    </ContentSection>
  );
}

function Longest({
  nights,
  context,
}: {
  nights: MilkyWayNight[];
  context: Parameters<typeof formatNightWindows>[1];
}) {
  const { t } = context;
  const longest = nights.reduce((best, night) => (night.minutes > best.minutes ? night : best));
  return (
    <span>
      {formatNightWindows(longest, context)}{" "}
      <span className="block text-sm text-muted-foreground sm:text-right">
        {t("months.duration", { duration: formatDuration(longest.minutes, t) })}
      </span>
    </span>
  );
}

/** 連續的日期合併，例如「7月1日到 7月3日」 */
function formatDates(
  nights: MilkyWayNight[],
  t: MilkyWayText,
  locale: Parameters<typeof formatNightDate>[1],
): string {
  const ranges: { from: string; to: string }[] = [];
  for (const { date } of nights) {
    const last = ranges.at(-1);
    if (last && addDays(last.to, 1) === date) {
      last.to = date;
    } else {
      ranges.push({ from: date, to: date });
    }
  }
  return ranges
    .map(({ from, to }) => {
      const start = formatNightDate(from, locale, "short");
      return from === to
        ? start
        : t("months.range", { from: start, to: formatNightDate(to, locale, "short") });
    })
    .join(t("months.separator"));
}
