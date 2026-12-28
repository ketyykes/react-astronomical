import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { Exoplanet } from "@/lib/exoplanets/exoplanets";

import { formatRadius, formatValue, getDisplayName } from "../exoplanet-text";
import { PlanetLink } from "./planet-link";

/** 比較距離、大小與星光的清單 */
export function PlanetTable({
  title,
  note,
  planets,
  selectedId,
}: {
  title: string;
  note: string;
  planets: Exoplanet[];
  selectedId: string;
}) {
  const { t } = useTranslation("exoplanets");
  const { locale } = useLocale();

  return (
    <ContentSection title={title} note={note}>
      <table
        aria-label={title}
        className="w-full table-fixed text-left text-sm tabular-nums sm:text-base"
      >
        <thead className="text-xs text-muted-foreground sm:text-sm">
          <tr className="border-b border-foreground *:pb-2 *:align-bottom *:font-normal *:not-first:text-right *:not-last:pr-2">
            <th scope="col" className="w-[34%]">
              {t("table.planet")}
            </th>
            <th scope="col">{t("table.distance")}</th>
            <th scope="col">{t("table.size")}</th>
            <th scope="col">{t("table.starlight")}</th>
          </tr>
        </thead>
        <tbody>
          {planets.map((planet) => (
            <tr
              key={planet.id}
              className="border-b *:align-baseline *:not-first:text-right *:not-last:pr-2"
            >
              <th scope="row" className="font-normal">
                <PlanetLink id={planet.id} isSelected={planet.id === selectedId}>
                  {getDisplayName(planet.name, locale)}
                </PlanetLink>
              </th>
              <td>{planet.distance === null ? "—" : formatValue(planet.distance, locale)}</td>
              <td>{formatRadius(t, planet, locale)}</td>
              <td>{planet.starlight === null ? "—" : formatValue(planet.starlight, locale)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ContentSection>
  );
}
