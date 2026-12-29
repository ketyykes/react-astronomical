import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { formatDate, formatTime } from "@/lib/format-time";

import { PAGE_TIME_ZONES } from "../aurora-format";
import { OFFICIAL_PAGES, SOURCE_PAGES } from "./official-pages";

const LINKS = Object.fromEntries(
  Object.entries({ ...OFFICIAL_PAGES, ...SOURCE_PAGES }).map(([tag, href]) => [
    tag,
    <SourceLink key={tag} href={href} />,
  ]),
);

export function AuroraSources({
  kpUpdatedAt,
  mapObservedAt,
  cloudsUpdatedAt,
}: {
  kpUpdatedAt?: Date;
  mapObservedAt?: Date;
  cloudsUpdatedAt: Date | null;
}) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  const timeZone = PAGE_TIME_ZONES[locale];
  const getMoment = (date: Date) => ({
    date: formatDate(date, locale, timeZone),
    time: formatTime(date, locale, timeZone),
  });

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        {(["noaa", "method", "clouds"] as const).map((key) => (
          <p key={key}>
            <Trans t={t} i18nKey={`sources.${key}`} components={LINKS} />
          </p>
        ))}
        {kpUpdatedAt && <p>{t("sources.updatedKp", getMoment(kpUpdatedAt))}</p>}
        {mapObservedAt && <p>{t("sources.updatedMap", getMoment(mapObservedAt))}</p>}
        {cloudsUpdatedAt && <p>{t("sources.updatedClouds", getMoment(cloudsUpdatedAt))}</p>}
        <p>
          <Trans
            t={t}
            i18nKey="sources.computed"
            components={{
              engine: <SourceLink href="https://github.com/cosinekitty/astronomy" />,
              naturalEarth: <SourceLink href="https://www.naturalearthdata.com/" />,
            }}
          />
        </p>
        <p>{t("sources.limits")}</p>
      </div>
    </ContentSection>
  );
}
