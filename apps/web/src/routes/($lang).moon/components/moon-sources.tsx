import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { MOON_SOURCES } from "@/lib/moon-sources";

export function MoonSources() {
  const { t } = useTranslation("moon");
  const getCityPath = useCityPath();
  const components = {
    engine: <SourceLink href={MOON_SOURCES.engine} />,
    almanac: <SourceLink href={MOON_SOURCES.almanac} />,
    hko: <SourceLink href={MOON_SOURCES.hko} />,
    stargazing: (
      <Link
        to={getCityPath("/stargazing")}
        className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
      />
    ),
  };

  return (
    <ContentSection title={t("sources.title")}>
      <div className="max-w-prose space-y-3 leading-relaxed text-pretty">
        {(["engine", "lunar", "limits"] as const).map((key) => (
          <p key={key}>
            <Trans t={t} i18nKey={`sources.${key}`} components={components} />
          </p>
        ))}
      </div>
    </ContentSection>
  );
}
