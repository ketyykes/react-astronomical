import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import { getFormatter } from "@/lib/format-time";
import { formatSpotTime } from "@/lib/sun-spots/spot-format";

import type { SpotDetails } from "../spot-details.server";

/** 一整年的時刻，每個月三天 */
export function YearTable({ details: { id, kind, year } }: { details: SpotDetails }) {
  const { t } = useTranslation("sun-spots");
  const { locale } = useLocale();
  const title = t(`spot.year.${kind}`, { name: t(`spots.${id}.name`), year: year.year });
  const formatMonth = (month: number) =>
    getFormatter(locale, { timeZone: "UTC", month: "short" }).format(Date.UTC(year.year, month));

  return (
    <ContentSection title={title} note={t("spot.year.note")}>
      <table aria-label={title} className="w-full text-left tabular-nums">
        <thead className="text-sm text-muted-foreground">
          <tr className="border-b border-foreground">
            <th scope="col" className="pb-2 font-normal">
              {t("spot.year.month")}
            </th>
            {year.days.map((day) => (
              <th key={day} scope="col" className="pb-2 pl-3 text-right font-normal">
                {t("spot.year.day", { day })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {year.months.map((times, month) => (
            <tr key={times[0]} className="border-b">
              <th scope="row" className="py-2 text-left font-normal">
                {formatMonth(month)}
              </th>
              {times.map((time) => (
                <td key={time} className="py-2 pl-3 text-right">
                  {formatSpotTime(time, locale)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </ContentSection>
  );
}
