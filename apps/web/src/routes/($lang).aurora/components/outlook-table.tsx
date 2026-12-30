import { cn } from "@react-astronomical/ui/lib/utils";
import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { Outlook, OutlookDay } from "@/lib/aurora/outlook.server";
import { getDaysBetween, getFormatter } from "@/lib/format-time";

import { formatDay, formatShortDay } from "../aurora-format";
import { OFFICIAL_PAGES } from "./official-pages";

const DAY = 86_400_000;
// 1970-01-04 是週日
const FIRST_SUNDAY = 3 * DAY;
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];
// 最高的日子分成太多段時，句子只寫共有幾天
const MAX_RANGES = 4;

/** 27 天展望中今天以後的日子；outlook 為 null 代表暫時取不到 */
export function OutlookTable({ outlook }: { outlook: Outlook | null }) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();

  if (!outlook) {
    return (
      <ContentSection title={t("outlook.title")}>
        <p className="leading-relaxed text-pretty">
          <Trans
            t={t}
            i18nKey="outlook.missing"
            components={{ outlook: <SourceLink href={OFFICIAL_PAGES.outlook} /> }}
          />
        </p>
      </ContentSection>
    );
  }

  const { days, issuedAt } = outlook;
  const highest = Math.max(...days.map(({ maxKp }) => maxKp));
  const highestDays = days.filter(({ maxKp }) => maxKp === highest);
  const ranges = getRanges(highestDays).map(([start, end]) =>
    start === end
      ? formatDay(start, locale)
      : t("outlook.range", { start: formatDay(start, locale), end: formatDay(end, locale) }),
  );

  // 每列七天，第一列前面留空
  const firstWeekday = new Date(days[0].date).getUTCDay();
  const weeks: OutlookDay[][] = [days.slice(0, 7 - firstWeekday)];
  for (let start = 7 - firstWeekday; start < days.length; start += 7) {
    weeks.push(days.slice(start, start + 7));
  }
  const weekdayFormatter = getFormatter(locale, { timeZone: "UTC", weekday: "short" });

  return (
    <ContentSection title={t("outlook.title")} note={t("outlook.note")}>
      <p className="leading-relaxed text-pretty">
        {t(ranges.length > MAX_RANGES ? "outlook.answerMany" : "outlook.answer", {
          issued: formatDay(issuedAt.toISOString().slice(0, 10), locale),
          start: formatDay(days[0].date, locale),
          end: formatDay(days.at(-1)!.date, locale),
          kp: highest,
          days: new Intl.ListFormat(locale).format(ranges),
          count: highestDays.length,
        })}
      </p>
      <table
        aria-label={t("outlook.title")}
        className="mt-6 w-full table-fixed text-center tabular-nums"
      >
        <thead className="text-xs text-muted-foreground sm:text-sm">
          <tr className="border-b border-foreground">
            {WEEKDAYS.map((weekday) => (
              <th key={weekday} scope="col" className="pb-2 font-normal">
                {weekdayFormatter.format(FIRST_SUNDAY + weekday * DAY)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, index) => (
            <tr key={week[0].date} className="border-b">
              {index === 0 && firstWeekday > 0 && <td colSpan={firstWeekday} />}
              {week.map((day) => (
                <DayCell
                  key={day.date}
                  day={day}
                  hasMonth={day === days[0] || day.date.endsWith("-01")}
                  isHighest={day.maxKp === highest}
                />
              ))}
              {week.length < 7 && (index > 0 || firstWeekday + week.length < 7) && (
                <td colSpan={7 - week.length - (index === 0 ? firstWeekday : 0)} />
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <p data-md-skip className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
        <span aria-hidden className="size-4 bg-primary" />
        {t("outlook.highest")}
      </p>
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        <Trans
          t={t}
          i18nKey="outlook.rotation"
          components={{
            rotation: <SourceLink href="https://www.spaceweather.gov/phenomena/coronal-holes" />,
          }}
        />
      </p>
    </ContentSection>
  );
}

/** 把連續的日子合併成起訖 */
function getRanges(days: OutlookDay[]): [string, string][] {
  const ranges: [string, string][] = [];
  for (const { date } of days) {
    const last = ranges.at(-1);
    if (last && getDaysBetween(last[1], date) === 1) {
      last[1] = date;
    } else {
      ranges.push([date, date]);
    }
  }
  return ranges;
}

function DayCell({
  day: { date, maxKp },
  hasMonth,
  isHighest,
}: {
  day: OutlookDay;
  hasMonth: boolean;
  isHighest: boolean;
}) {
  const { locale } = useLocale();

  return (
    <td className="py-2">
      <time dateTime={date} className="block text-xs whitespace-nowrap text-muted-foreground">
        {hasMonth ? formatShortDay(new Date(date), locale, "UTC") : Number(date.slice(-2))}
      </time>{" "}
      <span
        className={cn(
          "mt-1 inline-block min-w-8 py-1 text-lg leading-none",
          isHighest && "bg-primary font-bold text-primary-foreground",
        )}
      >
        <span className="sr-only">Kp </span>
        {maxKp}
      </span>
    </td>
  );
}
