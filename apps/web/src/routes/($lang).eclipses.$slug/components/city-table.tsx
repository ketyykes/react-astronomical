import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import type { CityId } from "@/lib/cities";
import { getPercent } from "@/lib/eclipse-format";

import type { CityVisibility, EclipseSummary } from "../eclipse-details.server";
import { LocalTime } from "./local-time";

export function CityTable({
  type,
  cities,
  currentId,
}: {
  type: EclipseSummary["type"];
  cities: CityVisibility[];
  currentId: CityId;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);

  return (
    <ContentSection
      title={t("detail.cities.title")}
      note={t(type === "solar" ? "detail.cities.noteSolar" : "detail.cities.noteLunar")}
    >
      <table aria-label={t("detail.cities.title")} className="w-full text-left tabular-nums">
        <thead className="text-xs text-muted-foreground sm:text-sm">
          <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-3">
            <th scope="col">{t("detail.cities.city")}</th>
            <th scope="col">{t("detail.cities.visibility")}</th>
            <th scope="col">{t("detail.cities.bestTime")}</th>
          </tr>
        </thead>
        <tbody>
          {cities.map(({ id, timeZone, visibility, obscuration, time }) => (
            <tr
              key={id}
              className={cn(
                "border-b *:align-baseline *:not-last:pr-3",
                !time && "text-muted-foreground",
                id === currentId && "font-bold",
              )}
            >
              <th
                scope="row"
                className={cn("whitespace-nowrap", id !== currentId && "font-normal")}
              >
                <Link
                  to={{ search: `?city=${id}` }}
                  aria-current={id === currentId ? "true" : undefined}
                  className="block py-3 underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                >
                  {t(`cities:${id}`)}
                </Link>
              </th>
              <td className="py-3">
                {t(`list.visibility.${visibility}`, { percent: getPercent(obscuration) })}
              </td>
              <td className="py-3">{time && <LocalTime time={time} timeZone={timeZone} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ContentSection>
  );
}
