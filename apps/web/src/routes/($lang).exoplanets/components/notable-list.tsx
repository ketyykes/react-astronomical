import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { Exoplanet } from "@/lib/exoplanets/exoplanets";
import { NOTABLE_IDS } from "@/lib/exoplanets/notable";

import { formatValue, getDisplayName } from "../exoplanet-text";
import { useResearchDate } from "../use-research-date";
import { NotableText } from "./notable-text";
import { PlanetLink } from "./planet-link";

/** 有代表性的行星與原因 */
export function NotableList({ planets, selectedId }: { planets: Exoplanet[]; selectedId: string }) {
  const { t } = useTranslation("exoplanets");
  const { locale } = useLocale();

  return (
    <ContentSection
      title={t("notable.title")}
      note={t("notable.note", { date: useResearchDate() })}
    >
      <ul className="border-t border-foreground">
        {NOTABLE_IDS.map((id) => {
          const { name, distance } = planets.find((planet) => planet.id === id)!;
          return (
            <li key={id} className="border-b pb-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3>
                  <PlanetLink id={id} isSelected={id === selectedId}>
                    {getDisplayName(name, locale)}
                  </PlanetLink>
                </h3>{" "}
                <span className="text-sm text-muted-foreground tabular-nums">
                  {distance === null
                    ? t("noData")
                    : t("details.distanceValue", { value: formatValue(distance, locale) })}
                </span>
              </div>
              <p className="leading-relaxed text-pretty">
                <NotableText id={id} />
              </p>
            </li>
          );
        })}
      </ul>
    </ContentSection>
  );
}
