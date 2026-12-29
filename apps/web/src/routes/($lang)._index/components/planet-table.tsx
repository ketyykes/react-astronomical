import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { PlanetStateText } from "@/components/planet-state-text";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { PlanetTonight } from "@/lib/astronomy/tonight-outlook.server";
import type { NakedEyePlanet } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime } from "@/lib/format-time";

import { formatMagnitude } from "./format-magnitude";

/** 今晚在天上的行星；天色夠暗時標出每一顆目前的狀態，其他時候列出時段 */
export function PlanetTable({ planets, city }: { planets: PlanetTonight[]; city: City }) {
  const { t } = useTranslation(["home", "sky"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();

  return (
    <ContentSection title={t("planets.title")} note={t("planets.note")}>
      {planets.length === 0 ? (
        <p>{t("planets.empty")}</p>
      ) : (
        // 字級放大到放不下時，只有表格可以左右捲動
        <div className="relative overflow-x-auto">
          <table className="w-full text-left tabular-nums">
            <thead className="text-xs text-muted-foreground sm:text-sm">
              <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-1 sm:*:not-last:pr-2">
                <th scope="col">{t("planets.name")}</th>
                <th scope="col">{t("planets.bestTime")}</th>
                <th scope="col">{t("planets.direction")}</th>
                <th scope="col" className="text-right">
                  {t("planets.altitude")}
                </th>
                <th scope="col" className="text-right">
                  {t("planets.magnitude")}
                </th>
              </tr>
            </thead>
            <tbody>
              {planets.map((planet) => (
                <tr
                  key={planet.id}
                  className="border-b *:py-3 *:align-baseline *:not-last:pr-1 sm:*:not-last:pr-2"
                >
                  <th scope="row" className="font-bold">
                    <span className="whitespace-nowrap">
                      <span className="mr-1.5 inline-block size-2 rounded-full bg-planet" />
                      {t(`sky:planets.${planet.id as NakedEyePlanet}`)}
                    </span>{" "}
                    {/* 字級放大而放不下時，「現在在天上」才可以換行 */}
                    <span className="block text-sm font-normal text-muted-foreground">
                      {planet.current ? (
                        <PlanetStateText planet={planet} city={city} />
                      ) : (
                        <>
                          {formatTime(planet.start, locale, city.timeZone)}–<wbr />
                          {formatTime(planet.end, locale, city.timeZone)}
                        </>
                      )}
                    </span>
                  </th>
                  <td>
                    <time dateTime={planet.bestTime.toISOString()}>
                      {formatTime(planet.bestTime, locale, city.timeZone)}{" "}
                      <span className="block text-xs whitespace-nowrap text-muted-foreground sm:inline">
                        {formatDate(planet.bestTime, locale, city.timeZone, "short")}
                      </span>
                    </time>
                  </td>
                  <td>
                    {t(`sky:directions.${getDirectionKey(planet.azimuth)}`)}{" "}
                    <span className="text-muted-foreground">
                      {Math.round(planet.azimuth) % 360}°
                    </span>
                  </td>
                  <td className="text-right">{Math.round(planet.altitude)}°</td>
                  <td className="text-right">{formatMagnitude(planet.magnitude)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-x-6">
        {(["/planets", "/solar-system"] as const).map((path) => (
          <Link
            key={path}
            to={getCityPath(path)}
            className="inline-flex min-h-11 items-center underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
          >
            {t(path === "/planets" ? "planets.guide" : "planets.map")}
          </Link>
        ))}
      </div>
    </ContentSection>
  );
}
