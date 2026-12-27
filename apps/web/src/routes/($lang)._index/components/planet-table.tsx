import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { VisiblePlanet } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

const DIRECTIONS = ["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const;

// 四捨五入後的 -0 改為 0，負號使用減號字元才會與數字等寬
function formatMagnitude(magnitude: number): string {
  const rounded = Math.round(magnitude * 10) / 10 || 0;
  return rounded.toFixed(1).replace("-", "\u2212");
}

export function PlanetTable({ planets, city }: { planets: VisiblePlanet[]; city: City }) {
  const { t } = useTranslation(["home", "sky"]);
  const { locale } = useLocale();

  return (
    <ContentSection title={t("planets.title")} note={t("planets.note")}>
      {planets.length === 0 ? (
        <p>{t("planets.empty")}</p>
      ) : (
        <table className="w-full text-left tabular-nums">
          <thead className="text-xs text-muted-foreground sm:text-sm">
            <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-2">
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
            {planets.map(({ id, bestTime, azimuth, altitude, magnitude }) => (
              <tr key={id} className="border-b *:py-3 *:align-baseline *:not-last:pr-2">
                <th scope="row" className="font-bold">
                  <span className="mr-2 inline-block size-2 rounded-full bg-planet" />
                  {t(`sky:planets.${id}`)}
                </th>
                <td>
                  <time dateTime={bestTime.toISOString()}>
                    {formatTime(bestTime, locale, city.timeZone)}{" "}
                    <span className="block text-xs text-muted-foreground sm:inline">
                      {formatDate(bestTime, locale, city.timeZone, "short")}
                    </span>
                  </time>
                </td>
                <td>
                  {t(`sky:directions.${DIRECTIONS[Math.round(azimuth / 45) % 8]}`)}{" "}
                  <span className="text-muted-foreground">{Math.round(azimuth) % 360}°</span>
                </td>
                <td className="text-right">{Math.round(altitude)}°</td>
                <td className="text-right">{formatMagnitude(magnitude)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </ContentSection>
  );
}
