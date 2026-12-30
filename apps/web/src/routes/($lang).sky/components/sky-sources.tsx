import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";

export function SkySources() {
  const { t } = useTranslation("sky-chart");
  const getCityPath = useCityPath();
  const createLink = (path: string) => (
    <Link
      to={getCityPath(path)}
      className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
    />
  );
  const components = {
    celestial: <SourceLink href="https://github.com/ofrohn/d3-celestial" />,
    engine: <SourceLink href="https://github.com/cosinekitty/astronomy" />,
    hyg: <SourceLink href="https://github.com/astronexus/HYG-Database" />,
    license: <SourceLink href="https://creativecommons.org/licenses/by-sa/4.0/" />,
    extinction: <SourceLink href="https://www.icq.eps.harvard.edu/ICQExtinct.html" />,
    stargazing: createLink("/stargazing"),
    planets: createLink("/planets"),
  };

  return (
    <ContentSection title={t("sources.title")}>
      <div className="max-w-prose space-y-3 leading-relaxed text-pretty">
        {(["stars", "brightness", "limits"] as const).map((key) => (
          <p key={key}>
            <Trans t={t} i18nKey={`sources.${key}`} components={components} />
          </p>
        ))}
      </div>
    </ContentSection>
  );
}
