import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

const SOURCES = {
  dem: "https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM",
  railway: "https://afrts.forest.gov.tw/TI01_2.aspx",
  osm: "https://www.openstreetmap.org/copyright",
  wikidata: "https://www.wikidata.org/",
  met: "https://api.met.no/weatherapi/locationforecast/2.0/documentation",
};

/** 看日出日落的地點與專頁共用的資料來源 */
export function SunSpotSources() {
  const { t } = useTranslation("sun-spots");
  const links = Object.fromEntries(
    Object.entries(SOURCES).map(([tag, href]) => [tag, <SourceLink key={tag} href={href} />]),
  );

  return (
    <ContentSection title={t("sources.title")}>
      <div className="max-w-prose space-y-3 leading-relaxed text-pretty">
        {(["terrain", "places", "clouds", "limits"] as const).map((key) => (
          <p key={key}>
            <Trans t={t} i18nKey={`sources.${key}`} components={links} />
          </p>
        ))}
        <p className="text-sm text-muted-foreground">{t("sources.notice")}</p>
      </div>
    </ContentSection>
  );
}
