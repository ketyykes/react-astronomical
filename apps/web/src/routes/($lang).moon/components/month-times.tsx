import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { MoonMonth } from "@/lib/astronomy/moon.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime, getFormatter } from "@/lib/format-time";

/** 月曆所在月份，每一天的月出、月落與照亮比例 */
export function MonthTimes({
  calendar,
  monthName,
  selected,
  city,
}: {
  calendar: MoonMonth;
  monthName: string;
  selected: string;
  city: City;
}) {
  const { t } = useTranslation(["moon", "cities"]);
  const { locale } = useLocale();
  const weekday = getFormatter(locale, { timeZone: "UTC", weekday: "short" });
  const title = t("times.title", { month: monthName });
  const format = (time: Date | null) =>
    time ? (
      formatTime(time, locale, city.timeZone)
    ) : (
      <span className="text-muted-foreground">{t("times.none")}</span>
    );

  return (
    <ContentSection title={title} note={t("times.note", { city: t(`cities:${city.id}`) })}>
      {/* 字級放大到放不下時，只捲動表格；留邊讓焦點框不被裁掉 */}
      <div className="relative -m-1 overflow-x-auto p-1">
        <table aria-label={title} className="w-full text-left tabular-nums max-[22.4rem]:text-sm">
          <thead className="text-sm text-muted-foreground">
            <tr className="border-b border-foreground">
              {(["date", "rise", "set", "illumination"] as const).map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="pb-2 font-normal not-first:pl-2 last:text-right sm:not-first:pl-3"
                >
                  {t(`times.${column}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {calendar.days.map(({ date, rise, set, illumination }) => (
              <tr
                key={date}
                aria-current={date === selected ? "date" : undefined}
                className="border-b aria-[current=date]:bg-secondary aria-[current=date]:font-bold"
              >
                <th scope="row" className="py-2 text-left [font-weight:inherit]">
                  <time dateTime={date} className="whitespace-nowrap">
                    {formatDate(new Date(date), locale, "UTC", "short")}
                  </time>{" "}
                  <span className="text-sm text-muted-foreground max-[23.4rem]:sr-only">
                    {weekday.format(new Date(date))}
                  </span>
                </th>
                <td className="py-2 pl-2 sm:pl-3">{format(rise)}</td>
                <td className="py-2 pl-2 sm:pl-3">{format(set)}</td>
                <td className="py-2 pl-2 text-right sm:pl-3">{Math.round(illumination * 100)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ContentSection>
  );
}
