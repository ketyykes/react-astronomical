import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatDate, formatTime, getFormatter } from "@/lib/format-time";
import { formatLunarDate } from "@/lib/lunar-format";

import type { MoonYearPage } from "../moon-year-page.server";

const LINK_CLASS =
  "underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";

interface MoonRow {
  moon: MoonYearPage["newMoons"][number];
  // 標在日期下方的特點
  tags: string[];
  distance?: string;
}

/** 一整年的滿月或新月：日期、農曆、特點、時刻，滿月另外有距離 */
export function MoonList({
  title,
  note,
  rows,
  hasDistance = false,
  city,
}: {
  title: string;
  note: string;
  rows: MoonRow[];
  hasDistance?: boolean;
  city: City;
}) {
  const { t } = useTranslation("moon-year");
  const { t: tLunar } = useTranslation("lunar");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const weekday = getFormatter(locale, { timeZone: "UTC", weekday: "short" });

  function getDetails({ moon, tags }: MoonRow): ReactNode[] {
    const details: ReactNode[] = [];
    if (locale === "zh-TW") {
      details.push(t("lunar", { lunar: formatLunarDate(tLunar, moon.lunar) }));
    }
    if (moon.festival) {
      details.push(<b key="festival">{tLunar(`festivals.${moon.festival}`)}</b>);
    }
    details.push(...tags.map((tag) => <b key={tag}>{tag}</b>));
    if (moon.eclipse) {
      details.push(
        <Link key="eclipse" to={getCityPath(moon.eclipse.path)} className={LINK_CLASS}>
          {moon.eclipse.text}
        </Link>,
      );
    }
    return details;
  }

  return (
    <ContentSection title={title} note={note}>
      {/* 字級放大到放不下時，只捲動表格；留邊讓焦點框不被裁掉 */}
      <div className="relative -m-1 overflow-x-auto p-1">
        <table aria-label={title} className="w-full text-left tabular-nums">
          <thead className="text-sm text-muted-foreground">
            <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-first:pl-3">
              <th scope="col">{t("full.date")}</th>
              <th scope="col" className={hasDistance ? undefined : "text-right"}>
                {t("full.time")}
              </th>
              {hasDistance && (
                <th scope="col" className="text-right">
                  {t("full.distance")}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const { date, time } = row.moon;
              return (
                <tr key={date} className="border-b *:py-3 *:align-top *:not-first:pl-3">
                  <th scope="row" className="font-normal">
                    <Link to={getCityPath(`/moon?date=${date}`)} className={LINK_CLASS}>
                      <time dateTime={date}>
                        {formatDate(new Date(date), locale, "UTC", "short")}
                      </time>
                    </Link>{" "}
                    <span className="text-sm text-muted-foreground">
                      {weekday.format(new Date(date))}
                    </span>
                    <ul className="mt-1 flex flex-wrap gap-x-3 text-sm leading-relaxed text-pretty">
                      {getDetails(row).map((detail, index) => (
                        <li key={index} className="first-letter:uppercase">
                          {detail}
                        </li>
                      ))}
                    </ul>
                  </th>
                  <td className={hasDistance ? undefined : "text-right"}>
                    <time dateTime={time.toISOString()}>
                      {formatTime(time, locale, city.timeZone)}
                    </time>
                  </td>
                  {hasDistance && <td className="text-right whitespace-nowrap">{row.distance}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </ContentSection>
  );
}
