import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { getMoonSources } from "@/lib/moon-sources";

export function MoonSources() {
  const { t } = useTranslation("moon");
  const { locale } = useLocale();
  const sources = getMoonSources(locale);
  const getCityPath = useCityPath();
  const components = {
    engine: <SourceLink href={sources.engine} />,
    almanac: <SourceLink href={sources.almanac} />,
    hko: <SourceLink href={sources.hko} />,
    kit: <SourceLink href="https://svs.gsfc.nasa.gov/4720" />,
    stargazing: (
      <Link
        to={getCityPath("/stargazing")}
        className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
      />
    ),
  };

  return (
    <ContentSection title={t("sources.title")}>
      <div className="max-w-prose space-y-3 leading-relaxed text-pretty">
        {(["engine", "lunar", "surface", "limits"] as const).map((key) => (
          <p key={key}>
            <Trans t={t} i18nKey={`sources.${key}`} components={components} />
          </p>
        ))}
      </div>
    </ContentSection>
  );
}
