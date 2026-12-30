import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import { formatFullDate, getFormatter } from "@/lib/format-time";
import type { LandingMission } from "@/lib/landings/landing-page.server";

import { formatCoordinates, formatOutcome } from "./format-landing";
import { useSiteSearch } from "./landing-marker";

/** 依年代排列的所有任務，標記太擠時也能在這裡選到每一個 */
export function LandingList({
  title,
  missions,
  selectedId,
  dataDate,
}: {
  title: string;
  missions: LandingMission[];
  selectedId: string;
  dataDate: string;
}) {
  const { t } = useTranslation("landings");
  const { locale } = useLocale();
  const getSiteSearch = useSiteSearch();
  const dateFormatter = getFormatter(locale, {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <ContentSection
      title={title}
      note={t("list.note", { date: formatFullDate(new Date(dataDate), locale, "UTC") })}
    >
      <table aria-label={title} className="w-full text-left text-sm sm:text-base">
        <thead className="text-xs text-muted-foreground sm:text-sm">
          <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-2 sm:*:not-last:pr-3">
            <th scope="col">{t("list.date")}</th>
            <th scope="col">{t("list.mission")}</th>
            <th scope="col">{t("list.place")}</th>
            <th scope="col">{t("list.outcome")}</th>
          </tr>
        </thead>
        <tbody>
          {missions.map((mission) => {
            const { id, date, name, agency, place } = mission;
            return (
              <tr
                key={id}
                className="border-b *:align-baseline *:not-last:pr-2 sm:*:not-last:pr-3 [&>td]:py-3"
              >
                <td className="tabular-nums">
                  <time dateTime={date}>{dateFormatter.format(new Date(date))}</time>
                </td>
                <th scope="row" className="pb-3 font-normal">
                  {/* 加入瀏覽紀錄，按上一頁會回到清單原本的位置 */}
                  <Link
                    to={{ search: getSiteSearch(id) }}
                    state={{ isFromList: true }}
                    preventScrollReset
                    aria-current={id === selectedId ? "true" : undefined}
                    className="group block pt-3 pb-0.5 font-bold outline-ring focus-visible:outline-2"
                  >
                    <span className="underline decoration-input underline-offset-4 group-hover:decoration-current group-aria-current:decoration-primary group-aria-current:decoration-2">
                      {name}
                    </span>
                  </Link>{" "}
                  <span className="block text-xs text-muted-foreground sm:text-sm">
                    {t(`agencies.${agency}`)}
                  </span>
                </th>
                <td>
                  {place}{" "}
                  <span className="mt-0.5 block text-xs break-keep text-muted-foreground tabular-nums sm:text-sm">
                    {formatCoordinates(t, mission, locale)}
                  </span>
                </td>
                <td>{formatOutcome(t, mission)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </ContentSection>
  );
}
