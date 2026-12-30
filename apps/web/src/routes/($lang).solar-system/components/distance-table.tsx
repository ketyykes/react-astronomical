import { memo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { PlanetId } from "@/lib/astronomy/planets.server";
import { getPlanetPositions } from "@/lib/astronomy/solar-system";
import { getPlanetPath } from "@/lib/planet-path";

import { formatLightTime, getDistanceValues } from "../format-solar-system";
import { getNoon } from "../solar-system-date";

/** 七顆行星在 day 那天與地球、太陽的距離；播放時每個影格都會重畫頁面，日期不變就不必重算 */
export const DistanceTable = memo(function DistanceTable({ day }: { day: number }) {
  const { t } = useTranslation("solar-system");
  const { locale, toLocalizedPath } = useLocale();
  const planets = getPlanetPositions(getNoon(day)).filter(({ id }) => id !== "earth");

  return (
    <ContentSection title={t("table.title")} note={t("table.note")}>
      {/* 固定欄寬，日期改變時各欄不會左右移動 */}
      <table aria-label={t("table.title")} className="w-full table-fixed text-left tabular-nums">
        <thead className="text-xs text-muted-foreground sm:text-sm">
          <tr className="border-b border-foreground *:pb-2 *:align-bottom *:font-normal *:break-keep *:not-first:text-right *:not-last:pr-2">
            <th scope="col" className="w-[20%]">
              {t("table.planet")}
            </th>
            <th scope="col">
              {t("table.earthDistance")} <span className="block">{t("table.unit")}</span>
            </th>
            <th scope="col" className="w-[30%]">
              {t("table.lightTime")}
            </th>
            <th scope="col">
              {t("table.sunDistance")} <span className="block">{t("table.unit")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {planets.map(({ id, earthDistanceAu, lightTimeSeconds, sunDistanceAu }) => (
            <tr
              key={id}
              className="border-b text-sm *:py-3 *:not-first:text-right *:not-last:pr-2 sm:text-base"
            >
              <th scope="row" className="font-bold">
                <Link
                  to={toLocalizedPath(getPlanetPath(id as PlanetId))}
                  className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                >
                  {t(`names.${id}`)}
                </Link>
              </th>
              <td>{t("table.distanceValue", getDistanceValues(earthDistanceAu, locale))}</td>
              <td className="whitespace-nowrap">{formatLightTime(t, lightTimeSeconds)}</td>
              <td>{t("table.distanceValue", getDistanceValues(sunDistanceAu, locale))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ContentSection>
  );
});
