import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { parseCalendarYear } from "@/lib/astronomy/year-events";
import { getMoonSources } from "@/lib/moon-sources";

export function MoonYearSources({ year }: { year: number }) {
  const { t } = useTranslation("moon-year");
  const { locale } = useLocale();
  const sources = getMoonSources(locale);
  const getCityPath = useCityPath();
  const createLink = (path: string) => (
    <Link
      to={getCityPath(path)}
      className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
    />
  );
  const components = {
    engine: <SourceLink href={sources.engine} />,
    almanac: <SourceLink href={sources.almanac} />,
    hko: <SourceLink href={sources.hko} />,
    moon: createLink("/moon"),
    eclipses: createLink("/eclipses"),
    calendar: createLink(`/calendar/${year}`),
  };
  // 整年天象只有幾年
  const hasCalendar = parseCalendarYear(String(year)) !== null;

  return (
    <ContentSection title={t("sources.title")}>
      <div className="max-w-prose space-y-3 leading-relaxed text-pretty">
        {(["engine", "lunar", "links"] as const).map((key) => (
          <p key={key}>
            <Trans t={t} i18nKey={`sources.${key}`} components={components} />
          </p>
        ))}
        {hasCalendar && (
          <p>
            <Trans t={t} i18nKey="sources.calendar" values={{ year }} components={components} />
          </p>
        )}
      </div>
    </ContentSection>
  );
}
