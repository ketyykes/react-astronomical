import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { getMoonSources } from "@/lib/moon-sources";

export function BirthdaySources() {
  const { t } = useTranslation("birthday");
  const { locale } = useLocale();

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="sources.sky"
            components={{ engine: <SourceLink href="https://github.com/cosinekitty/astronomy" /> }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.lunar"
            components={{ hko: <SourceLink href={getMoonSources(locale).hko} /> }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.periods"
            components={{
              nasa: <SourceLink href="https://nssdc.gsfc.nasa.gov/planetary/planetfact.html" />,
            }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.stars"
            components={{
              hyg: <SourceLink href="https://github.com/astronexus/HYG-Database" />,
              license: <SourceLink href="https://creativecommons.org/licenses/by-sa/4.0/" />,
            }}
          />
        </p>
      </div>
    </ContentSection>
  );
}
