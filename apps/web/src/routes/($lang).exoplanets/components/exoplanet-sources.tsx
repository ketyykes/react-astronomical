import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { formatFullDate } from "@/lib/format-time";

// 資料庫要求使用的原文，不翻譯：https://exoplanetarchive.ipac.caltech.edu/docs/acknowledge.html
const ACKNOWLEDGEMENT =
  "This research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program.";

export function ExoplanetSources({ date }: { date: string }) {
  const { t } = useTranslation("exoplanets");
  const { locale } = useLocale();

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="sources.data"
            values={{ date: formatFullDate(new Date(date), locale, "UTC") }}
            components={{
              archive: <SourceLink href="https://exoplanetarchive.ipac.caltech.edu/" />,
              composite: <SourceLink href="https://doi.org/10.26133/NEA13" />,
              luhman: <SourceLink href="https://doi.org/10.1002/asna.20230158" />,
            }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.estimates"
            components={{
              calculation: (
                <SourceLink href="https://exoplanetarchive.ipac.caltech.edu/docs/pscp_calc.html" />
              ),
              nssdc: (
                <SourceLink href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/planet_table_ratio.html" />
              ),
            }}
          />
        </p>
        <p>{t("sources.acknowledgement")}</p>
        <blockquote
          lang="en"
          cite="https://exoplanetarchive.ipac.caltech.edu/docs/acknowledge.html"
          className="border-l pl-4 text-sm"
        >
          {ACKNOWLEDGEMENT}
        </blockquote>
      </div>
    </ContentSection>
  );
}
